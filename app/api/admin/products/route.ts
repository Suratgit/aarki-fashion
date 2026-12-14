import { revalidatePath, revalidateTag } from 'next/cache'
import { NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { requireAdminApi, slugifyValue } from '@/lib/admin'
import { NO_STORE_HEADERS } from '@/lib/supabase/db-helpers'

type ProductPayload = {
  id?: number
  categoryId?: number
  sku?: string
  name?: string
  slug?: string
  description?: string | null
  material?: string | null
  finish?: string | null
  stoneType?: string | null
  color?: string | null
  dimensions?: string | null
  weightGrams?: number | null
  packageContents?: string | null
  careInstructions?: string | null
  sellingPrice?: number
  mrp?: number | null
  stockQuantity?: number
  isFeatured?: boolean
  isActive?: boolean
  isNewArrival?: boolean
  imageUrls?: string[]
}

function normalizeImageUrls(urls: unknown): string[] {
  if (!Array.isArray(urls)) return []
  const seen = new Set<string>()
  const clean: string[] = []
  for (const raw of urls) {
    if (typeof raw !== 'string') continue
    const trimmed = raw.trim()
    if (!trimmed) continue
    if (!/^https:\/\/[^\s]+$/.test(trimmed)) continue
    if (seen.has(trimmed)) continue
    seen.add(trimmed)
    clean.push(trimmed)
  }
  return clean
}

function buildProductRow(body: ProductPayload) {
  const name = (body.name ?? '').trim()
  const sku = (body.sku ?? '').trim()
  const slug = slugifyValue(body.slug?.trim() || name)
  const categoryId = Number(body.categoryId)
  const sellingPrice = Number(body.sellingPrice)
  const mrp =
    body.mrp !== undefined && body.mrp !== null && String(body.mrp) !== ''
      ? Number(body.mrp)
      : null
  const stockQuantity = Math.max(0, Math.floor(Number(body.stockQuantity ?? 0)))
  const weightGrams =
    body.weightGrams !== undefined &&
    body.weightGrams !== null &&
    String(body.weightGrams) !== ''
      ? Number(body.weightGrams)
      : null

  if (!name) return { error: 'Product name is required.' } as const
  if (!sku) return { error: 'SKU is required.' } as const
  if (!slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
    return { error: 'Slug must use lowercase letters, numbers, and hyphens.' } as const
  }
  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    return { error: 'Please select a valid category.' } as const
  }
  if (!Number.isFinite(sellingPrice) || sellingPrice <= 0) {
    return { error: 'Selling price must be greater than 0.' } as const
  }
  if (mrp !== null && (!Number.isFinite(mrp) || mrp < sellingPrice)) {
    return { error: 'MRP must be greater than or equal to selling price.' } as const
  }
  if (weightGrams !== null && (!Number.isFinite(weightGrams) || weightGrams <= 0)) {
    return { error: 'Weight (grams) must be positive.' } as const
  }

  return {
    row: {
      category_id: categoryId,
      sku,
      name,
      slug,
      description: body.description?.trim() || null,
      material: body.material?.trim() || null,
      finish: body.finish?.trim() || null,
      stone_type: body.stoneType?.trim() || null,
      color: body.color?.trim() || null,
      dimensions: body.dimensions?.trim() || null,
      weight_grams: weightGrams,
      package_contents: body.packageContents?.trim() || null,
      care_instructions: body.careInstructions?.trim() || null,
      selling_price: sellingPrice,
      mrp,
      stock_quantity: stockQuantity,
      is_featured: Boolean(body.isFeatured),
      is_active: body.isActive !== undefined ? Boolean(body.isActive) : true,
      new_arrival_at: body.isNewArrival ? new Date().toISOString() : null,
    },
  } as const
}

async function syncProductImages(
  supabase: SupabaseClient,
  productId: number,
  productName: string,
  urls: string[]
): Promise<string | null> {
  const { error: delError } = await supabase
    .from('product_images')
    .delete()
    .eq('product_id', productId)
  if (delError) return delError.message

  if (urls.length === 0) return null

  const rows = urls.map((url, index) => ({
    product_id: productId,
    image_url: url,
    alt_text: index === 0 ? productName : `${productName} view ${index + 1}`,
    sort_order: index * 10,
    is_primary: index === 0,
  }))

  const { error: insError } = await supabase.from('product_images').insert(rows)
  return insError ? insError.message : null
}

function revalidateCatalog() {
  revalidateTag('catalog', 'max')
  revalidatePath('/')
  revalidatePath('/collections/[slug]', 'page')
  revalidatePath('/collections/[slug]/products/[productSlug]', 'page')
}

export async function POST(request: Request) {
  const auth = await requireAdminApi()
  if (!auth.ok) return auth.response

  let body: ProductPayload
  try {
    body = (await request.json()) as ProductPayload
  } catch {
    return NextResponse.json(
      { error: 'Invalid request payload.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const built = buildProductRow(body)
  if ('error' in built) {
    return NextResponse.json(
      { error: built.error },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const { data, error } = await auth.supabase
    .from('products')
    .insert(built.row)
    .select('id')
    .single()

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message ?? 'Failed to create product.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const imageUrls = normalizeImageUrls(body.imageUrls)
  if (imageUrls.length > 0) {
    const imgErr = await syncProductImages(
      auth.supabase,
      Number(data.id),
      built.row.name,
      imageUrls
    )
    if (imgErr) {
      return NextResponse.json(
        { error: `Product created, but image save failed: ${imgErr}` },
        { status: 400, headers: NO_STORE_HEADERS }
      )
    }
  }

  revalidateCatalog()
  return NextResponse.json(
    { ok: true, id: Number(data.id) },
    { status: 201, headers: NO_STORE_HEADERS }
  )
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi()
  if (!auth.ok) return auth.response

  let body: ProductPayload
  try {
    body = (await request.json()) as ProductPayload
  } catch {
    return NextResponse.json(
      { error: 'Invalid request payload.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const id = Number(body.id)
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json(
      { error: 'Valid product id is required.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  // Quick stock/active/featured/price patch without needing full payload
  const isPartialQuickEdit =
    body.name === undefined &&
    body.sku === undefined &&
    body.categoryId === undefined

  if (isPartialQuickEdit) {
    const patch: Record<string, unknown> = {}
    if (body.isActive !== undefined) patch.is_active = Boolean(body.isActive)
    if (body.isFeatured !== undefined) patch.is_featured = Boolean(body.isFeatured)
    if (body.stockQuantity !== undefined) {
      patch.stock_quantity = Math.max(0, Math.floor(Number(body.stockQuantity)))
    }
    if (body.sellingPrice !== undefined) {
      const price = Number(body.sellingPrice)
      if (!Number.isFinite(price) || price <= 0) {
        return NextResponse.json(
          { error: 'Selling price must be greater than 0.' },
          { status: 400, headers: NO_STORE_HEADERS }
        )
      }
      patch.selling_price = price
    }

    const { error } = await auth.supabase
      .from('products')
      .update(patch)
      .eq('id', id)

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400, headers: NO_STORE_HEADERS }
      )
    }

    revalidateCatalog()
    return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS })
  }

  const built = buildProductRow(body)
  if ('error' in built) {
    return NextResponse.json(
      { error: built.error },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const { error } = await auth.supabase
    .from('products')
    .update(built.row)
    .eq('id', id)

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  if (body.imageUrls !== undefined) {
    const imgErr = await syncProductImages(
      auth.supabase,
      id,
      built.row.name,
      normalizeImageUrls(body.imageUrls)
    )
    if (imgErr) {
      return NextResponse.json(
        { error: `Product updated, but image save failed: ${imgErr}` },
        { status: 400, headers: NO_STORE_HEADERS }
      )
    }
  }

  revalidateCatalog()
  return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS })
}

export async function DELETE(request: Request) {
  const auth = await requireAdminApi()
  if (!auth.ok) return auth.response

  const { searchParams } = new URL(request.url)
  const id = Number(searchParams.get('id'))
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json(
      { error: 'Valid product id is required.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const { error } = await auth.supabase.from('products').delete().eq('id', id)
  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  revalidateCatalog()
  return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS })
}
