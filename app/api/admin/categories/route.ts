import { revalidatePath, revalidateTag } from 'next/cache'
import { NextResponse } from 'next/server'
import { requireAdminApi, slugifyValue } from '@/lib/admin'
import { NO_STORE_HEADERS } from '@/lib/supabase/db-helpers'

type CategoryPayload = {
  id?: number
  name?: string
  slug?: string
  imageUrl?: string | null
  sortOrder?: number
  isActive?: boolean
}

export async function POST(request: Request) {
  const auth = await requireAdminApi()
  if (!auth.ok) return auth.response

  let body: CategoryPayload
  try {
    body = (await request.json()) as CategoryPayload
  } catch {
    return NextResponse.json(
      { error: 'Invalid request payload.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const name = (body.name ?? '').trim()
  const slug = slugifyValue(body.slug?.trim() || name)
  if (!name || !slug) {
    return NextResponse.json(
      { error: 'Category name and valid slug are required.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const { data, error } = await auth.supabase
    .from('categories')
    .insert({
      name,
      slug,
      image_url: body.imageUrl?.trim() || null,
      sort_order: Math.max(0, Math.floor(Number(body.sortOrder ?? 0))),
      is_active: body.isActive !== undefined ? Boolean(body.isActive) : true,
    })
    .select('id')
    .single()

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message ?? 'Failed to create category.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  revalidateTag('catalog', 'max')
  revalidatePath('/')
  revalidatePath('/collections/[slug]', 'page')
  return NextResponse.json(
    { ok: true, id: Number(data.id) },
    { status: 201, headers: NO_STORE_HEADERS }
  )
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi()
  if (!auth.ok) return auth.response

  let body: CategoryPayload
  try {
    body = (await request.json()) as CategoryPayload
  } catch {
    return NextResponse.json(
      { error: 'Invalid request payload.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const id = Number(body.id)
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json(
      { error: 'Valid category id is required.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const patch: Record<string, unknown> = {}
  if (body.name !== undefined) {
    const name = body.name.trim()
    if (!name) {
      return NextResponse.json(
        { error: 'Category name cannot be empty.' },
        { status: 400, headers: NO_STORE_HEADERS }
      )
    }
    patch.name = name
  }
  if (body.slug !== undefined) {
    const slug = slugifyValue(body.slug)
    if (!slug) {
      return NextResponse.json(
        { error: 'Invalid category slug.' },
        { status: 400, headers: NO_STORE_HEADERS }
      )
    }
    patch.slug = slug
  }
  if (body.imageUrl !== undefined) patch.image_url = body.imageUrl?.trim() || null
  if (body.sortOrder !== undefined) {
    patch.sort_order = Math.max(0, Math.floor(Number(body.sortOrder)))
  }
  if (body.isActive !== undefined) patch.is_active = Boolean(body.isActive)

  const { error } = await auth.supabase
    .from('categories')
    .update(patch)
    .eq('id', id)

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  revalidateTag('catalog', 'max')
  revalidatePath('/')
  revalidatePath('/collections/[slug]', 'page')
  return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS })
}

export async function DELETE(request: Request) {
  const auth = await requireAdminApi()
  if (!auth.ok) return auth.response

  const { searchParams } = new URL(request.url)
  const id = Number(searchParams.get('id'))
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json(
      { error: 'Valid category id is required.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const { error } = await auth.supabase.from('categories').delete().eq('id', id)
  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  revalidateTag('catalog', 'max')
  revalidatePath('/')
  revalidatePath('/collections/[slug]', 'page')
  return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS })
}
