import { NextResponse } from 'next/server'
import {
  filterAndRankProducts,
  filterMatchingCategories,
  type SearchProductHit,
} from '@/app/data/search'
import { getActiveCategories } from '@/lib/categories'
import { getActiveProducts } from '@/lib/products'
import { NO_STORE_HEADERS } from '@/lib/supabase/db-helpers'

function toSearchHit(
  product: Awaited<ReturnType<typeof getActiveProducts>>[number]
): SearchProductHit {
  return {
    id: product.id,
    slug: product.slug,
    categorySlug: product.categorySlug,
    categoryName: product.categoryName,
    sku: product.sku,
    name: product.name,
    finish: product.finish,
    price: product.price,
    mrp: product.mrp,
    imageUrl: product.images[0]?.imageUrl ?? null,
    swatch: product.swatch,
    stockQuantity: product.stockQuantity,
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const query = (searchParams.get('q') ?? '').trim()
  const rawLimit = Number(searchParams.get('limit') ?? 8)
  const limit = Number.isFinite(rawLimit)
    ? Math.min(20, Math.max(1, Math.floor(rawLimit)))
    : 8

  try {
    const categories = await getActiveCategories()
    const products = await getActiveProducts(categories)

    const matchedProducts = query
      ? filterAndRankProducts(products, query)
      : products.filter((p) => p.isFeatured || p.stockQuantity > 0)

    const matchedCategories = filterMatchingCategories(categories, query)

    return NextResponse.json(
      {
        query,
        totalMatches: matchedProducts.length,
        products: matchedProducts.slice(0, limit).map(toSearchHit),
        categories: matchedCategories,
      },
      { headers: NO_STORE_HEADERS }
    )
  } catch {
    return NextResponse.json(
      { error: 'Unable to search jewellery catalog right now.' },
      { status: 500, headers: NO_STORE_HEADERS }
    )
  }
}
