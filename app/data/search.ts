import type { CategoryItem, ProductItem } from './storefront'

export const POPULAR_SEARCH_TERMS = [
  'Antique Gold',
  'Jhumka',
  'Necklace',
  'Kundan',
  'Bangles',
  'Zircon',
  '92.5 Silver',
] as const

export type SearchProductHit = {
  id: string
  slug: string
  categorySlug: string
  categoryName: string
  sku: string
  name: string
  finish: string
  price: number
  mrp: number | null
  imageUrl: string | null
  swatch: string
  stockQuantity: number
}

export type SearchCategoryHit = {
  slug: string
  name: string
  imageUrl: string | null
}

/**
 * Matches products across all meaningful tokens (name, SKU, category, finish,
 * material, stone, color, collection, description) and ranks exact/prefix hits first.
 */
export function filterAndRankProducts(
  products: ProductItem[],
  rawQuery: string
): ProductItem[] {
  const normalized = rawQuery.trim().toLowerCase()
  if (!normalized) return products

  const tokens = normalized.split(/\s+/).filter(Boolean)
  const scored: Array<{ product: ProductItem; score: number }> = []

  for (const product of products) {
    const nameLower = product.name.toLowerCase()
    const skuLower = product.sku.toLowerCase()
    const catLower = product.categoryName.toLowerCase()
    const haystack = [
      nameLower,
      skuLower,
      catLower,
      product.collection.toLowerCase(),
      product.finish.toLowerCase(),
      (product.material ?? '').toLowerCase(),
      (product.stoneType ?? '').toLowerCase(),
      (product.color ?? '').toLowerCase(),
      (product.description ?? '').toLowerCase(),
    ].join(' ')

    const matchesAll = tokens.every((token) => haystack.includes(token))
    if (!matchesAll) continue

    let score = 1
    if (skuLower === normalized) score += 100
    else if (nameLower === normalized) score += 90
    else if (nameLower.startsWith(normalized)) score += 60
    else if (nameLower.includes(normalized)) score += 35
    if (catLower.includes(normalized)) score += 20
    if (product.isFeatured) score += 5
    if (product.stockQuantity > 0) score += 3

    scored.push({ product, score })
  }

  scored.sort((a, b) => b.score - a.score)
  return scored.map((entry) => entry.product)
}

export function filterMatchingCategories(
  categories: CategoryItem[],
  rawQuery: string
): SearchCategoryHit[] {
  const normalized = rawQuery.trim().toLowerCase()
  if (!normalized) {
    return categories.slice(0, 6).map((c) => ({
      slug: c.slug,
      name: c.name,
      imageUrl: c.imageUrl,
    }))
  }

  return categories
    .filter(
      (cat) =>
        cat.name.toLowerCase().includes(normalized) ||
        cat.slug.toLowerCase().includes(normalized)
    )
    .slice(0, 4)
    .map((c) => ({
      slug: c.slug,
      name: c.name,
      imageUrl: c.imageUrl,
    }))
}
