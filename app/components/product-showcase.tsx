'use client'

import Link from 'next/link'
import {
  BESTSELLER_PRODUCTS,
  type CategoryItem,
  type CollectionStyle,
  type ProductItem,
} from '@/app/data/storefront'
import { ProductCardGrid } from './product-card-grid'

type ProductShowcaseProps = {
  products?: ProductItem[]
  categories?: CategoryItem[]
  selectedCategorySlug: string
  onSelectCategory: (slug: string) => void
  selectedCollection: 'All' | CollectionStyle
  onSelectCollection: (col: 'All' | CollectionStyle) => void
  wishlistedIds: string[]
  onToggleWishlist: (id: string) => void
  bagQuantities: Record<string, number>
  onAddToBag: (id: string) => void
  isLoading?: boolean
}

/** Homepage trending & bestsellers showcase backed by `ProductCardGrid`. */
export function ProductShowcase({
  products = BESTSELLER_PRODUCTS,
  categories = [],
  selectedCategorySlug,
  onSelectCategory,
  selectedCollection,
  onSelectCollection,
  wishlistedIds,
  onToggleWishlist,
  bagQuantities,
  onAddToBag,
  isLoading = false,
}: ProductShowcaseProps) {
  const activeProducts =
    isLoading || products.length > 0 ? products : BESTSELLER_PRODUCTS

  const categoryTabs = categories.filter((cat) =>
    activeProducts.some((p) => p.categorySlug === cat.slug)
  )

  const filteredProducts = activeProducts.filter((product) => {
    const matchesCategory =
      selectedCategorySlug === 'all' ||
      product.categorySlug === selectedCategorySlug
    const matchesCollection =
      selectedCollection === 'All' ||
      product.collection === selectedCollection
    return matchesCategory && matchesCollection
  })

  const viewAllHref =
    selectedCategorySlug === 'all'
      ? '/collections/all?sort_by=created-descending'
      : `/collections/${selectedCategorySlug}?sort_by=created-descending`

  return (
    <section
      id="bestsellers"
      className="border-t border-[#E8DFD3] bg-white py-14"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-8 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-[11px] font-semibold tracking-[0.22em] text-[#8B1E2B] uppercase">
                Aarki Catalog
              </span>
              <h2 className="mt-1.5 font-serif text-3xl font-semibold tracking-tight text-[#1C1917] sm:text-4xl">
                Trending &amp; Bestsellers
              </h2>
            </div>

            <div className="flex items-center gap-3">
              {selectedCollection !== 'All' && (
                <button
                  type="button"
                  onClick={() => onSelectCollection('All')}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#8B1E2B]/30 bg-[#FDF3F4] px-3.5 py-1.5 text-xs font-semibold text-[#8B1E2B] transition hover:bg-[#8B1E2B] hover:text-white"
                >
                  <span>Style: {selectedCollection}</span>
                  <span aria-hidden="true">×</span>
                </button>
              )}

              <Link
                href={viewAllHref}
                className="text-xs font-semibold tracking-[0.14em] text-[#8B1E2B] uppercase underline-offset-4 hover:underline"
              >
                Filter &amp; Sort All →
              </Link>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Filter products by category"
            className="flex flex-wrap gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategorySlug === 'all'}
              onClick={() => onSelectCategory('all')}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold tracking-[0.08em] uppercase transition ${
                selectedCategorySlug === 'all'
                  ? 'bg-[#8B1E2B] text-white'
                  : 'border border-[#E8DFD3] bg-[#FAF7F2] text-[#44403C] hover:border-[#8B1E2B] hover:text-[#8B1E2B]'
              }`}
            >
              All ({activeProducts.length})
            </button>

            {categoryTabs.map((cat) => {
              const active = selectedCategorySlug === cat.slug
              return (
                <button
                  key={cat.slug}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectCategory(cat.slug)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold tracking-[0.08em] uppercase transition ${
                    active
                      ? 'bg-[#8B1E2B] text-white'
                      : 'border border-[#E8DFD3] bg-[#FAF7F2] text-[#44403C] hover:border-[#8B1E2B] hover:text-[#8B1E2B]'
                  }`}
                >
                  {cat.name}
                </button>
              )
            })}
          </div>
        </div>

        <ProductCardGrid
          products={filteredProducts}
          isLoading={isLoading}
          skeletonCount={4}
          wishlistedIds={wishlistedIds}
          onToggleWishlist={onToggleWishlist}
          bagQuantities={bagQuantities}
          onAddToBag={onAddToBag}
          onResetFilters={() => {
            onSelectCategory('all')
            onSelectCollection('All')
          }}
        />
      </div>
    </section>
  )
}
