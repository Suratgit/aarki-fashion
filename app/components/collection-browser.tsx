'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { filterAndRankProducts } from '@/app/data/search'
import type { CategoryItem, ProductItem } from '@/app/data/storefront'
import { useBag } from './bag-provider'
import { ProductCardGrid } from './product-card-grid'
import { StorefrontFooter } from './storefront-footer'
import { StorefrontHeader } from './storefront-header'
import { useWishlist } from './wishlist-provider'

export type SortOption =
  | 'created-descending'
  | 'featured'
  | 'price-ascending'
  | 'price-descending'
  | 'title-ascending'

const SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
  { value: 'created-descending', label: 'Date, new to old' },
  { value: 'featured', label: 'Featured' },
  { value: 'price-ascending', label: 'Price, low to high' },
  { value: 'price-descending', label: 'Price, high to low' },
  { value: 'title-ascending', label: 'Alphabetically, A–Z' },
]

type PriceBucket = 'all' | 'under-500' | '500-999' | '1000-plus'

const PRICE_BUCKETS: Array<{ value: PriceBucket; label: string }> = [
  { value: 'all', label: 'All Prices' },
  { value: 'under-500', label: 'Under ₹500' },
  { value: '500-999', label: '₹500 – ₹999' },
  { value: '1000-plus', label: '₹1,000 & Above' },
]

const MOBILE_CITIES = ['Surat', 'Bengaluru', 'Mumbai', 'Hyderabad', 'Chennai']

type CollectionBrowserProps = {
  slug: string
  categoryName: string
  categories: CategoryItem[]
  products: ProductItem[]
  initialSort: SortOption
  initialQuery?: string
  isLoading?: boolean
}

function uniqueSortedValues(
  items: ProductItem[],
  getter: (item: ProductItem) => string | null | undefined
): string[] {
  const values = new Set<string>()
  for (const item of items) {
    const val = getter(item)?.trim()
    if (val) values.add(val)
  }
  return Array.from(values).sort((a, b) => a.localeCompare(b))
}

function toggleListValue(list: string[], value: string): string[] {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value]
}

/** Kushal's-style collection catalog page with desktop sidebar & mobile bottom Sort/Filter sheets. */
export function CollectionBrowser({
  slug,
  categoryName,
  categories,
  products,
  initialSort,
  initialQuery = '',
  isLoading = false,
}: CollectionBrowserProps) {
  const router = useRouter()

  const [sortBy, setSortBy] = useState<SortOption>(initialSort)
  const [inStockOnly, setInStockOnly] = useState(false)
  const [priceBucket, setPriceBucket] = useState<PriceBucket>('all')
  const [selectedFinishes, setSelectedFinishes] = useState<string[]>([])
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>([])
  const [selectedColors, setSelectedColors] = useState<string[]>([])
  const [selectedStones, setSelectedStones] = useState<string[]>([])
  const [searchOpen, setSearchOpen] = useState(Boolean(initialQuery))
  const [searchQuery, setSearchQuery] = useState(initialQuery)
  const [mobileSheet, setMobileSheet] = useState<'sort' | 'filter' | null>(null)
  const [cityIndex, setCityIndex] = useState(0)
  const { wishlistedIds, wishlistCount, toggleWishlist, openWishlist } =
    useWishlist()
  const { bagQuantities, totalBagCount, addItem, openBag } = useBag()

  const finishOptions = useMemo(
    () => uniqueSortedValues(products, (p) => p.finish),
    [products]
  )
  const materialOptions = useMemo(
    () => uniqueSortedValues(products, (p) => p.material),
    [products]
  )
  const colorOptions = useMemo(
    () => uniqueSortedValues(products, (p) => p.color),
    [products]
  )
  const stoneOptions = useMemo(
    () => uniqueSortedValues(products, (p) => p.stoneType),
    [products]
  )

  const handleSortChange = (nextSort: SortOption) => {
    setSortBy(nextSort)
    setMobileSheet(null)
    const cleanQuery = searchQuery.trim()
    const targetUrl = cleanQuery
      ? `/collections/${slug}?q=${encodeURIComponent(cleanQuery)}&sort_by=${nextSort}`
      : `/collections/${slug}?sort_by=${nextSort}`
    router.replace(targetUrl, { scroll: false })
  }

  const resetAllFilters = () => {
    setInStockOnly(false)
    setPriceBucket('all')
    setSelectedFinishes([])
    setSelectedMaterials([])
    setSelectedColors([])
    setSelectedStones([])
    setSearchQuery('')
  }

  const activeFilterCount =
    (inStockOnly ? 1 : 0) +
    (priceBucket !== 'all' ? 1 : 0) +
    selectedFinishes.length +
    selectedMaterials.length +
    selectedColors.length +
    selectedStones.length +
    (searchQuery.trim() ? 1 : 0)

  const filteredAndSortedProducts = useMemo(() => {
    const queryMatched = filterAndRankProducts(products, searchQuery)
    const filtered = queryMatched.filter((product) => {
      if (inStockOnly && product.stockQuantity <= 0) return false

      if (priceBucket === 'under-500' && product.price >= 500) return false
      if (
        priceBucket === '500-999' &&
        (product.price < 500 || product.price > 999)
      ) {
        return false
      }
      if (priceBucket === '1000-plus' && product.price < 1000) return false

      if (
        selectedFinishes.length > 0 &&
        !selectedFinishes.includes(product.finish)
      ) {
        return false
      }
      if (
        selectedMaterials.length > 0 &&
        (!product.material || !selectedMaterials.includes(product.material))
      ) {
        return false
      }
      if (
        selectedColors.length > 0 &&
        (!product.color || !selectedColors.includes(product.color))
      ) {
        return false
      }
      if (
        selectedStones.length > 0 &&
        (!product.stoneType || !selectedStones.includes(product.stoneType))
      ) {
        return false
      }
      return true
    })

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'created-descending': {
          const diff = Date.parse(b.createdAt) - Date.parse(a.createdAt)
          if (!Number.isNaN(diff) && diff !== 0) return diff
          return Number(b.id) - Number(a.id)
        }
        case 'price-ascending':
          return a.price - b.price
        case 'price-descending':
          return b.price - a.price
        case 'title-ascending':
          return a.name.localeCompare(b.name)
        case 'featured':
        default: {
          if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1
          return Number(a.id) - Number(b.id)
        }
      }
    })
  }, [
    products,
    searchQuery,
    inStockOnly,
    priceBucket,
    selectedFinishes,
    selectedMaterials,
    selectedColors,
    selectedStones,
    sortBy,
  ])

  const renderFilterPanel = (scope: 'desktop' | 'mobile') => (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-[#E8DFD3] pb-3">
        <h2 className="text-xs font-semibold tracking-[0.16em] text-[#1C1917] uppercase">
          Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
        </h2>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="text-xs font-medium text-[#8B1E2B] hover:underline"
          >
            Clear All
          </button>
        )}
      </div>

      {/* Availability */}
      <div className="space-y-2.5 border-b border-[#EFEAE2] pb-5">
        <p className="text-xs font-semibold tracking-[0.12em] text-[#44403C] uppercase">
          Availability
        </p>
        <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#292524]">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="h-4 w-4 rounded border-[#D6CCBF] accent-[#8B1E2B]"
          />
          <span>In stock only</span>
        </label>
      </div>

      {/* Price */}
      <div className="space-y-2.5 border-b border-[#EFEAE2] pb-5">
        <p className="text-xs font-semibold tracking-[0.12em] text-[#44403C] uppercase">
          Price
        </p>
        <div className="space-y-2">
          {PRICE_BUCKETS.map((bucket) => (
            <label
              key={bucket.value}
              className="flex cursor-pointer items-center gap-2.5 text-xs text-[#292524]"
            >
              <input
                type="radio"
                name={`price-bucket-${scope}`}
                checked={priceBucket === bucket.value}
                onChange={() => setPriceBucket(bucket.value)}
                className="h-4 w-4 accent-[#8B1E2B]"
              />
              <span>{bucket.label}</span>
            </label>
          ))}
        </div>
      </div>

      {finishOptions.length > 0 && (
        <FilterGroup
          title="Finish"
          options={finishOptions}
          selected={selectedFinishes}
          onToggle={(val) =>
            setSelectedFinishes((prev) => toggleListValue(prev, val))
          }
        />
      )}

      {colorOptions.length > 0 && (
        <FilterGroup
          title="Color"
          options={colorOptions}
          selected={selectedColors}
          onToggle={(val) =>
            setSelectedColors((prev) => toggleListValue(prev, val))
          }
        />
      )}

      {materialOptions.length > 0 && (
        <FilterGroup
          title="Material"
          options={materialOptions}
          selected={selectedMaterials}
          onToggle={(val) =>
            setSelectedMaterials((prev) => toggleListValue(prev, val))
          }
        />
      )}

      {stoneOptions.length > 0 && (
        <FilterGroup
          title="Stone Type"
          options={stoneOptions}
          selected={selectedStones}
          onToggle={(val) =>
            setSelectedStones((prev) => toggleListValue(prev, val))
          }
        />
      )}
    </div>
  )

  return (
    <div className="flex min-h-full flex-1 flex-col bg-white text-[#1C1917] lg:bg-[#FAF7F2]">
      {/* Full desktop header */}
      <div className="hidden lg:block">
        <StorefrontHeader
          wishlistCount={wishlistCount}
          bagCount={totalBagCount}
          activeRoute="home"
        />
      </div>

      {/* Compact Kushal's-style mobile header */}
      <div className="sticky top-0 z-30 bg-white lg:hidden">
        <div className="flex items-center justify-between border-b border-[#C81E42]/40 px-3.5 py-1.5 text-[11px] text-[#292524]">
          <Link href="/#boutiques" className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#D96B82]" />
            <span className="font-medium">100 Stores Nearby</span>
          </Link>

          <button
            type="button"
            onClick={() =>
              setCityIndex((prev) => (prev + 1) % MOBILE_CITIES.length)
            }
            className="inline-flex items-center gap-1 text-[#57534E]"
          >
            <span>Shipping to</span>
            <span className="font-medium text-[#1C1917] underline decoration-dashed underline-offset-4">
              {MOBILE_CITIES[cityIndex]}
            </span>
          </button>
        </div>

        <div className="flex items-center justify-between border-b border-[#EFEAE2] px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              aria-label="Back to home"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#1C1917] active:bg-[#FAF7F2]"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"
                />
              </svg>
            </Link>
            <h1 className="truncate text-base font-semibold text-[#1C1917]">
              {categoryName}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 text-[#292524]">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Search collection"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full active:bg-[#FAF7F2]"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.7}
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                />
              </svg>
            </button>

            <button
              type="button"
              onClick={openWishlist}
              aria-label={`Open wishlist (${wishlistCount} items)`}
              className="relative inline-flex h-8 w-8 items-center justify-center rounded-full"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.7}
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
                />
              </svg>
              {wishlistCount > 0 && (
                <span className="absolute top-0 right-0 flex h-4 w-4 items-center justify-center rounded-full bg-[#C81E42] text-[9px] font-semibold text-white">
                  {wishlistCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={openBag}
              aria-label={`Open shopping bag (${totalBagCount} items)`}
              className="relative inline-flex h-8 w-8 items-center justify-center rounded-full"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.7}
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z"
                />
              </svg>
              {totalBagCount > 0 && (
                <span className="absolute top-0 right-0 flex h-4 w-4 items-center justify-center rounded-full bg-[#C81E42] text-[9px] font-semibold text-white">
                  {totalBagCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="border-b border-[#EFEAE2] px-3.5 py-2">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search in ${categoryName}...`}
              autoFocus
              className="w-full rounded-lg border border-[#DDD3C5] bg-[#FAF9F7] px-3 py-2 text-xs text-[#1C1917] focus:border-[#C81E42] focus:outline-none"
            />
          </div>
        )}
      </div>

      <main className="flex-1 pb-16 lg:pb-0">
        {/* Desktop Collection Banner */}
        <div className="hidden border-b border-[#E8DFD3] bg-white lg:block">
          <div className="mx-auto max-w-7xl px-6 py-8">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-xs text-[#78716C]"
            >
              <Link href="/" className="hover:text-[#8B1E2B]">
                Home
              </Link>
              <span aria-hidden="true">/</span>
              <Link
                href="/collections/all?sort_by=created-descending"
                className="hover:text-[#8B1E2B]"
              >
                Collections
              </Link>
              <span aria-hidden="true">/</span>
              <span className="font-medium text-[#1C1917]">{categoryName}</span>
            </nav>

            <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-serif text-4xl font-semibold tracking-tight text-[#1C1917]">
                  {searchQuery.trim()
                    ? `Search: "${searchQuery.trim()}"`
                    : categoryName}
                </h2>
                <p className="mt-1 text-sm text-[#57534E]">
                  {searchQuery.trim() ? (
                    <>
                      Showing jewellery matching your search across Aarki
                      Fashion.{' '}
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="font-semibold text-[#8B1E2B] underline-offset-4 hover:underline"
                      >
                        Clear search
                      </button>
                    </>
                  ) : (
                    'Handcrafted designs curated for festive, bridal, and everyday styling.'
                  )}
                </p>
              </div>
              <span className="rounded-full border border-[#E8DFD3] bg-[#FAF7F2] px-3.5 py-1 text-xs font-medium text-[#44403C]">
                {isLoading
                  ? 'Loading...'
                  : `${filteredAndSortedProducts.length} ${
                      filteredAndSortedProducts.length === 1
                        ? 'product'
                        : 'products'
                    }`}
              </span>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              <Link
                href={`/collections/all?sort_by=${sortBy}`}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  slug === 'all'
                    ? 'bg-[#8B1E2B] text-white'
                    : 'border border-[#E8DFD3] bg-[#FAF7F2] text-[#44403C] hover:border-[#8B1E2B] hover:text-[#8B1E2B]'
                }`}
              >
                All Jewellery
              </Link>
              {categories.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/collections/${cat.slug}?sort_by=${sortBy}`}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    slug === cat.slug
                      ? 'bg-[#8B1E2B] text-white'
                      : 'border border-[#E8DFD3] bg-[#FAF7F2] text-[#44403C] hover:border-[#8B1E2B] hover:text-[#8B1E2B]'
                  }`}
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Product Grid & Desktop Sidebar */}
        <div className="mx-auto max-w-7xl px-3 py-3 sm:px-6 lg:py-8">
          <div className="mb-6 hidden items-center justify-between gap-3 rounded-xl border border-[#E8DFD3] bg-white px-4 py-3 lg:flex">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#57534E]">
                {isLoading ? (
                  <span>Loading collection...</span>
                ) : (
                  <>
                    Showing{' '}
                    <span className="font-semibold text-[#1C1917]">
                      {filteredAndSortedProducts.length}
                    </span>{' '}
                    of{' '}
                    <span className="font-semibold text-[#1C1917]">
                      {products.length}
                    </span>{' '}
                    pieces
                  </>
                )}
              </p>

              {searchQuery.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('')
                    router.replace(`/collections/${slug}?sort_by=${sortBy}`, {
                      scroll: false,
                    })
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#8B1E2B]/30 bg-[#FDF3F4] px-3 py-1 text-xs font-semibold text-[#8B1E2B] hover:bg-[#8B1E2B] hover:text-white"
                >
                  <span>Search: &ldquo;{searchQuery.trim()}&rdquo;</span>
                  <span aria-hidden="true">×</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <label
                htmlFor="sort-by"
                className="text-xs font-medium text-[#57534E]"
              >
                Sort by:
              </label>
              <select
                id="sort-by"
                value={sortBy}
                onChange={(e) => handleSortChange(e.target.value as SortOption)}
                className="rounded-lg border border-[#DDD3C5] bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#1C1917] focus:border-[#8B1E2B] focus:outline-none"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
            <aside className="hidden h-fit rounded-2xl border border-[#E8DFD3] bg-white p-5 lg:block">
              {renderFilterPanel('desktop')}
            </aside>

            <div>
              <ProductCardGrid
                products={filteredAndSortedProducts}
                isLoading={isLoading}
                skeletonCount={6}
                wishlistedIds={wishlistedIds}
                onToggleWishlist={(id) => {
                  const target = products.find((item) => item.id === id)
                  if (target) {
                    toggleWishlist(target)
                  }
                }}
                bagQuantities={bagQuantities}
                onAddToBag={(id) => {
                  const target = products.find((item) => item.id === id)
                  if (target) {
                    addItem(target, 1)
                  }
                }}
                columnsClassName="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3"
                emptyTitle={`No ${categoryName.toLowerCase()} match these filters`}
                emptyDescription="Try clearing one or more filters to see all available pieces in this collection."
                onResetFilters={
                  activeFilterCount > 0 ? resetAllFilters : undefined
                }
              />
            </div>
          </div>
        </div>
      </main>

      {/* Kushal's-style fixed bottom SORT BY | FILTER bar on mobile */}
      <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 border-t border-[#E6DFD5] bg-[#FAF7F2]/95 backdrop-blur-md lg:hidden">
        <button
          type="button"
          onClick={() => setMobileSheet('sort')}
          className="flex touch-manipulation items-center justify-center gap-2 border-r border-[#E6DFD5] py-3.5 text-xs font-semibold tracking-[0.14em] text-[#1C1917] uppercase active:bg-[#F1EAE0]"
        >
          <span aria-hidden="true">⇅</span>
          <span>Sort By</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileSheet('filter')}
          className="flex touch-manipulation items-center justify-center gap-2 py-3.5 text-xs font-semibold tracking-[0.14em] text-[#1C1917] uppercase active:bg-[#F1EAE0]"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="h-3.5 w-3.5"
          >
            <path d="M3 5.25A.75.75 0 0 1 3.75 4.5h16.5a.75.75 0 0 1 .56 1.25L14.25 13v5.25a.75.75 0 0 1-.41.67l-3 1.5A.75.75 0 0 1 9.75 19.75V13L3.19 5.75A.75.75 0 0 1 3 5.25Z" />
          </svg>
          <span>
            Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </span>
        </button>
      </div>

      {/* Mobile Sort / Filter Bottom Sheet */}
      {mobileSheet && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={mobileSheet === 'sort' ? 'Sort products' : 'Filter products'}
          className="fixed inset-0 z-50 flex items-end bg-black/50 lg:hidden"
          onClick={() => setMobileSheet(null)}
        >
          <div
            className="max-h-[82vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-[#EFEAE2] pb-3">
              <p className="text-xs font-semibold tracking-[0.16em] text-[#1C1917] uppercase">
                {mobileSheet === 'sort' ? 'Sort By' : 'Filters'}
              </p>
              <button
                type="button"
                aria-label="Close panel"
                onClick={() => setMobileSheet(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E8DFD3] text-[#57534E]"
              >
                ×
              </button>
            </div>

            {mobileSheet === 'sort' ? (
              <div className="space-y-1">
                {SORT_OPTIONS.map((opt) => {
                  const selected = sortBy === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSortChange(opt.value)}
                      className={`flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-left text-sm transition ${
                        selected
                          ? 'bg-[#FDF3F4] font-semibold text-[#8B1E2B]'
                          : 'text-[#292524] hover:bg-[#FAF7F2]'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {selected && <span aria-hidden="true">✓</span>}
                    </button>
                  )
                })}
              </div>
            ) : (
              <div>
                {renderFilterPanel('mobile')}
                <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[#EFEAE2] pt-4">
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="rounded-lg border border-[#D6CCBF] bg-white py-2.5 text-xs font-semibold tracking-[0.12em] text-[#1C1917] uppercase"
                  >
                    Clear All
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileSheet(null)}
                    className="rounded-lg bg-[#8B1E2B] py-2.5 text-xs font-semibold tracking-[0.12em] text-white uppercase"
                  >
                    Show {filteredAndSortedProducts.length} Items
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="hidden lg:block">
        <StorefrontFooter />
      </div>
    </div>
  )
}

function FilterGroup({
  title,
  options,
  selected,
  onToggle,
}: {
  title: string
  options: string[]
  selected: string[]
  onToggle: (value: string) => void
}) {
  return (
    <div className="space-y-2.5 border-b border-[#EFEAE2] pb-5 last:border-b-0 last:pb-0">
      <p className="text-xs font-semibold tracking-[0.12em] text-[#44403C] uppercase">
        {title}
      </p>
      <div className="space-y-2">
        {options.map((option) => (
          <label
            key={option}
            className="flex cursor-pointer items-center gap-2.5 text-xs text-[#292524]"
          >
            <input
              type="checkbox"
              checked={selected.includes(option)}
              onChange={() => onToggle(option)}
              className="h-4 w-4 rounded border-[#D6CCBF] accent-[#8B1E2B]"
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
    </div>
  )
}
