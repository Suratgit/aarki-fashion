import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import {
  BESTSELLER_PRODUCTS,
  resolveCollectionStyle,
  resolveColorSwatch,
  type CategoryItem,
  type ProductImage,
  type ProductItem,
} from '@/app/data/storefront'
import { query } from './db'
import { getSupabaseConfig } from './supabase/config'
import { createSupabasePublicClient } from './supabase/public'

type ProductRow = {
  id: string | number
  category_id: string | number
  sku: string
  name: string
  slug: string
  description: string | null
  material: string | null
  finish: string | null
  stone_type: string | null
  color: string | null
  dimensions: string | null
  weight_grams: string | number | null
  package_contents: string | null
  care_instructions: string | null
  selling_price: string | number
  mrp: string | number | null
  stock_quantity: number
  is_featured: boolean
  created_at: string
  new_arrival_at: string | null
}

type ProductImageRow = {
  id: string | number
  product_id: string | number
  image_url: string
  alt_text: string | null
  sort_order: number
  is_primary: boolean
}

function groupProductImages(
  rows: ProductImageRow[]
): Map<string, ProductImage[]> {
  const map = new Map<string, ProductImage[]>()
  for (const row of rows) {
    const key = String(row.product_id)
    const list = map.get(key) ?? []
    list.push({
      id: String(row.id),
      imageUrl: row.image_url,
      altText: row.alt_text,
      sortOrder: row.sort_order ?? 0,
      isPrimary: Boolean(row.is_primary),
    })
    map.set(key, list)
  }
  return map
}

function mapProductRow(
  row: ProductRow,
  categoryMap: Map<string, CategoryItem>,
  imageMap: Map<string, ProductImage[]>
): ProductItem {
  const id = String(row.id)
  const category = categoryMap.get(String(row.category_id))
  const finish = row.finish?.trim() || row.material?.trim() || 'Artisan Finish'
  const isNewArrival = Boolean(row.new_arrival_at)

  let badge: string | undefined
  if (row.stock_quantity === 0) {
    badge = 'Out of Stock'
  } else if (row.is_featured) {
    badge = 'Featured'
  } else if (isNewArrival) {
    badge = 'New Arrival'
  }

  return {
    id,
    categoryId: String(row.category_id),
    categorySlug: category?.slug ?? 'jewellery',
    categoryName: category?.name ?? 'Jewellery',
    sku: row.sku,
    name: row.name,
    slug: row.slug,
    description: row.description,
    material: row.material,
    finish,
    stoneType: row.stone_type,
    color: row.color,
    dimensions: row.dimensions,
    weightGrams:
      row.weight_grams !== null && row.weight_grams !== undefined
        ? Number(row.weight_grams)
        : null,
    packageContents: row.package_contents,
    careInstructions: row.care_instructions,
    price: Number(row.selling_price),
    mrp: row.mrp !== null && row.mrp !== undefined ? Number(row.mrp) : null,
    stockQuantity: row.stock_quantity,
    isFeatured: row.is_featured,
    isNewArrival,
    createdAt: row.created_at,
    collection: resolveCollectionStyle(
      `${row.name} ${row.finish ?? ''} ${row.stone_type ?? ''}`
    ),
    badge,
    swatch: resolveColorSwatch(row.color, row.finish),
    images: imageMap.get(id) ?? [],
  }
}

const PRODUCT_SELECT_COLUMNS =
  'id, category_id, sku, name, slug, description, material, finish, stone_type, color, dimensions, weight_grams, package_contents, care_instructions, selling_price, mrp, stock_quantity, is_featured, created_at, new_arrival_at'

const IMAGE_SELECT_COLUMNS =
  'id, product_id, image_url, alt_text, sort_order, is_primary'

/**
 * Loads active products from `public.products` and their gallery images from `public.product_images`,
 * enriched with category labels from `categories`.
 */
export async function getActiveProducts(
  categories: CategoryItem[]
): Promise<ProductItem[]> {
  'use cache'
  cacheLife('minutes')
  cacheTag('catalog')
  const categoryMap = new Map(categories.map((cat) => [cat.id, cat]))

  const databaseUrl = process.env.DATABASE_URL?.trim()
  if (databaseUrl && !databaseUrl.includes('YOUR_DB_PASSWORD')) {
    try {
      const [productsResult, imagesResult] = await Promise.all([
        query<ProductRow>(
          `SELECT ${PRODUCT_SELECT_COLUMNS}
           FROM public.products
           WHERE is_active = TRUE
           ORDER BY is_featured DESC, id ASC`
        ),
        query<ProductImageRow>(
          `SELECT ${IMAGE_SELECT_COLUMNS}
           FROM public.product_images
           ORDER BY is_primary DESC, sort_order ASC, id ASC`
        ).catch(() => ({ rows: [] as ProductImageRow[] })),
      ])

      if (productsResult.rows.length > 0) {
        const imageMap = groupProductImages(imagesResult.rows)
        return productsResult.rows.map((row) =>
          mapProductRow(row, categoryMap, imageMap)
        )
      }
    } catch {
      // Fall through to Supabase REST or static fallback.
    }
  }

  if (getSupabaseConfig()) {
    try {
      const supabase = createSupabasePublicClient()
      const [productsRes, imagesRes] = await Promise.all([
        supabase
          .from('products')
          .select(PRODUCT_SELECT_COLUMNS)
          .eq('is_active', true)
          .order('is_featured', { ascending: false })
          .order('id', { ascending: true }),
        supabase
          .from('product_images')
          .select(IMAGE_SELECT_COLUMNS)
          .order('is_primary', { ascending: false })
          .order('sort_order', { ascending: true })
          .order('id', { ascending: true }),
      ])

      if (!productsRes.error && productsRes.data && productsRes.data.length > 0) {
        const imageMap =
          !imagesRes.error && imagesRes.data
            ? groupProductImages(imagesRes.data as ProductImageRow[])
            : new Map<string, ProductImage[]>()

        return (productsRes.data as ProductRow[]).map((row) =>
          mapProductRow(row, categoryMap, imageMap)
        )
      }
    } catch {
      // Fall back cleanly to static products.
    }
  }

  return BESTSELLER_PRODUCTS
}
