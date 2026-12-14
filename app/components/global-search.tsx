'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import {
  POPULAR_SEARCH_TERMS,
  type SearchCategoryHit,
  type SearchProductHit,
} from '@/app/data/search'

type SearchResponse = {
  query: string
  totalMatches: number
  products: SearchProductHit[]
  categories: SearchCategoryHit[]
}

function useLiveSearch(isOpen: boolean, query: string) {
  const [results, setResults] = useState<SearchResponse | null>(null)
  const [isSearching, setIsSearching] = useState(false)

  useEffect(() => {
    if (!isOpen) return undefined

    const controller = new AbortController()
    const cleanQuery = query.trim()
    const delayMs = cleanQuery ? 160 : 0

    const timer = window.setTimeout(async () => {
      setIsSearching(true)
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(cleanQuery)}&limit=6`,
          { cache: 'no-store', signal: controller.signal }
        )
        if (res.ok) {
          const payload = (await res.json()) as SearchResponse
          setResults(payload)
        }
      } catch (err) {
        if ((err as { name?: string }).name !== 'AbortError') {
          // Keep previous results cleanly on transient error.
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false)
        }
      }
    }, delayMs)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [isOpen, query])

  return { results, isSearching }
}

function SearchIcon({ className = 'h-4.5 w-4.5' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      className={className}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
      />
    </svg>
  )
}

function SearchResultsPanel({
  listboxId,
  query,
  results,
  isSearching,
  highlightedIndex,
  onSelectTerm,
  onNavigate,
  onViewAll,
}: {
  listboxId?: string
  query: string
  results: SearchResponse | null
  isSearching: boolean
  highlightedIndex: number
  onSelectTerm: (term: string) => void
  onNavigate: () => void
  onViewAll: () => void
}) {
  const cleanQuery = query.trim()
  const products = results?.products ?? []
  const categories = results?.categories ?? []
  const totalMatches = results?.totalMatches ?? 0

  return (
    <div className="overflow-hidden bg-white">
      {isSearching && (
        <div className="h-0.5 w-full overflow-hidden bg-[#EFEAE2]">
          <div
            className="aarki-progress-shimmer h-full w-2/5"
            style={{
              background:
                'linear-gradient(90deg, transparent, #C59B4F, #8B1E2B, transparent)',
            }}
          />
        </div>
      )}

      <div className="max-h-[68vh] space-y-4 overflow-y-auto p-4">
        {/* Popular search pills when empty */}
        {!cleanQuery && (
          <div>
            <p className="mb-2 text-[10px] font-semibold tracking-[0.16em] text-[#78716C] uppercase">
              Popular Jewellery Searches
            </p>
            <div className="flex flex-wrap gap-1.5">
              {POPULAR_SEARCH_TERMS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => onSelectTerm(term)}
                  className="rounded-full border border-[#E8DFD3] bg-[#FAF7F2] px-3 py-1 text-[11px] font-medium text-[#44403C] transition hover:border-[#8B1E2B] hover:bg-[#FDF3F4] hover:text-[#8B1E2B]"
                >
                  ✦ {term}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Matching Categories */}
        {categories.length > 0 && (
          <div>
            <p className="mb-2 text-[10px] font-semibold tracking-[0.16em] text-[#78716C] uppercase">
              {cleanQuery ? 'Matching Collections' : 'Shop by Category'}
            </p>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/collections/${cat.slug}?sort_by=created-descending`}
                  onClick={onNavigate}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8DFD3] bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-medium text-[#1C1917] transition hover:border-[#8B1E2B] hover:text-[#8B1E2B]"
                >
                  <span>{cat.name}</span>
                  <span aria-hidden="true" className="text-[#8B1E2B]">
                    →
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Matching Products */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[10px] font-semibold tracking-[0.16em] text-[#78716C] uppercase">
              {cleanQuery ? 'Matching Pieces' : 'Trending & Featured'}
            </p>
            {cleanQuery && totalMatches > 0 && (
              <span className="text-[11px] text-[#78716C]">
                {totalMatches} {totalMatches === 1 ? 'result' : 'results'}
              </span>
            )}
          </div>

          {!results && isSearching ? (
            <p className="py-6 text-center text-xs text-[#78716C]">
              Searching Aarki Fashion catalog...
            </p>
          ) : products.length === 0 ? (
            <div className="rounded-xl border border-[#EFEAE2] bg-[#FAF7F2] px-4 py-6 text-center">
              <p className="text-xs font-medium text-[#1C1917]">
                No jewellery found matching &ldquo;{cleanQuery}&rdquo;
              </p>
              <p className="mt-1 text-[11px] text-[#78716C]">
                Try searching for Jhumkas, Necklace, Kundan, Kemp, Silver, or a
                SKU.
              </p>
            </div>
          ) : (
            <ul id={listboxId} role="listbox" className="divide-y divide-[#F4EFE7]">
              {products.map((product, idx) => {
                const isActive = idx === highlightedIndex
                const href = `/collections/${product.categorySlug}/products/${product.slug}`
                const outOfStock = product.stockQuantity === 0

                return (
                  <li key={product.id} role="option" aria-selected={isActive}>
                    <Link
                      href={href}
                      onClick={onNavigate}
                      className={`flex items-center gap-3 rounded-xl px-2.5 py-2 transition ${
                        isActive
                          ? 'bg-[#FDF3F4] ring-1 ring-[#8B1E2B]/30'
                          : 'hover:bg-[#FAF7F2]'
                      }`}
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E8DFD3] bg-[#FAF7F2] p-1">
                        {product.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <span
                            className="h-5 w-5 rounded-full ring-2 ring-[#E8DFD3]"
                            style={{ backgroundColor: product.swatch }}
                          />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate font-serif text-sm font-semibold text-[#1C1917]">
                          {product.name}
                        </p>
                        <p className="truncate text-[11px] text-[#78716C]">
                          {product.categoryName} · {product.finish} ·{' '}
                          {product.sku}
                        </p>
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="text-xs font-bold text-[#8B1E2B]">
                          ₹{product.price.toLocaleString('en-IN')}
                        </p>
                        {product.mrp && product.mrp > product.price && (
                          <p className="text-[10px] text-[#A8A29E] line-through">
                            ₹{product.mrp.toLocaleString('en-IN')}
                          </p>
                        )}
                        {outOfStock && (
                          <p className="text-[10px] font-medium text-[#78716C]">
                            Sold out
                          </p>
                        )}
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>

      {/* View All Results Footer */}
      {cleanQuery && totalMatches > 0 && (
        <div className="border-t border-[#EFEAE2] bg-[#FAF7F2] px-4 py-2.5">
          <button
            type="button"
            onClick={onViewAll}
            className="flex w-full items-center justify-between text-xs font-semibold text-[#8B1E2B] hover:underline"
          >
            <span>
              View all {totalMatches} results for &ldquo;{cleanQuery}&rdquo;
            </span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      )}
    </div>
  )
}

/** Desktop live global search bar with instant product/category dropdown. */
export function DesktopGlobalSearch() {
  const router = useRouter()
  const containerRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(-1)
  const { results, isSearching } = useLiveSearch(isOpen, query)

  useEffect(() => {
    if (!isOpen) return
    const handleOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [isOpen])

  const submitSearch = useCallback(
    (term?: string) => {
      const clean = (term ?? query).trim()
      setIsOpen(false)
      setHighlightedIndex(-1)
      router.push(
        clean
          ? `/collections/all?q=${encodeURIComponent(clean)}&sort_by=created-descending`
          : '/collections/all?sort_by=created-descending'
      )
    },
    [query, router]
  )

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const products = results?.products ?? []
    if (highlightedIndex >= 0 && highlightedIndex < products.length) {
      const picked = products[highlightedIndex]
      setIsOpen(false)
      router.push(`/collections/${picked.categorySlug}/products/${picked.slug}`)
      return
    }
    submitSearch()
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const count = results?.products.length ?? 0
    if (e.key === 'Escape') {
      setIsOpen(false)
      setHighlightedIndex(-1)
      return
    }
    if (!isOpen) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightedIndex((prev) => (count === 0 ? -1 : (prev + 1) % count))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightedIndex((prev) =>
        count === 0 ? -1 : prev <= 0 ? count - 1 : prev - 1
      )
    }
  }

  return (
    <div ref={containerRef} className="relative hidden w-full max-w-xs md:block lg:max-w-sm">
      <form
        action="/collections/all"
        method="GET"
        onSubmit={handleSubmit}
        className="flex w-full items-center rounded-lg border border-[#E5E0D8] bg-[#FAF9F7] px-3 py-2 focus-within:border-[#8B1E2B] focus-within:bg-white"
      >
        <button
          type="submit"
          aria-label="Submit search"
          className="mr-2.5 shrink-0 text-[#78716C] transition hover:text-[#8B1E2B]"
        >
          <SearchIcon />
        </button>
        <input
          type="text"
          role="combobox"
          aria-controls="desktop-global-search-listbox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          name="q"
          autoComplete="off"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value)
            setHighlightedIndex(-1)
            setIsOpen(true)
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search Necklaces, Jhumkas, Kadas..."
          aria-label="Search jewellery"
          className="w-full bg-transparent text-xs text-[#1C1917] placeholder:text-[#78716C] focus:outline-none"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery('')
              setHighlightedIndex(-1)
            }}
            className="ml-1.5 text-xs font-semibold text-[#78716C] hover:text-[#1C1917]"
          >
            ✕
          </button>
        )}
      </form>

      {isOpen && (
        <div className="absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden rounded-2xl border border-[#E8DFD3] bg-white shadow-[0_24px_48px_-16px_rgba(28,25,23,0.22)] md:w-105 md:left-auto">
          <SearchResultsPanel
            listboxId="desktop-global-search-listbox"
            query={query}
            results={results}
            isSearching={isSearching}
            highlightedIndex={highlightedIndex}
            onSelectTerm={(term) => {
              setQuery(term)
              setHighlightedIndex(-1)
            }}
            onNavigate={() => {
              setIsOpen(false)
              setHighlightedIndex(-1)
            }}
            onViewAll={() => submitSearch()}
          />
        </div>
      )}
    </div>
  )
}

/** Mobile header search icon button + full-screen search overlay with live suggestions. */
export function MobileGlobalSearchTrigger() {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [highlightedIndex, setHighlightedIndex] = useState(-1)
  const { results, isSearching } = useLiveSearch(isOpen, query)

  useEffect(() => {
    if (!isOpen) return
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40)
    return () => window.clearTimeout(timer)
  }, [isOpen])

  const submitSearch = (term?: string) => {
    const clean = (term ?? query).trim()
    setIsOpen(false)
    router.push(
      clean
        ? `/collections/all?q=${encodeURIComponent(clean)}&sort_by=created-descending`
        : '/collections/all?sort_by=created-descending'
    )
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    submitSearch()
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Search jewellery"
        title="Search"
        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#44403C] transition hover:bg-[#FAF7F2] hover:text-[#8B1E2B] md:hidden"
      >
        <SearchIcon className="h-5 w-5" />
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Global jewellery search"
          className="fixed inset-0 z-50 flex flex-col bg-black/50 backdrop-blur-xs md:hidden"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="w-full bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-b border-[#EFEAE2] px-4 py-3"
            >
              <SearchIcon className="h-4.5 w-4.5 shrink-0 text-[#8B1E2B]" />
              <input
                ref={inputRef}
                type="search"
                autoComplete="off"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setHighlightedIndex(-1)
                }}
                placeholder="Search Necklaces, Jhumkas, Kadas, SKU..."
                aria-label="Search jewellery"
                className="flex-1 bg-transparent text-sm text-[#1C1917] placeholder:text-[#78716C] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="px-1.5 text-xs font-semibold text-[#78716C]"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-lg border border-[#E8DFD3] px-2.5 py-1 text-xs font-semibold text-[#44403C]"
              >
                Close
              </button>
            </form>

            <SearchResultsPanel
              query={query}
              results={results}
              isSearching={isSearching}
              highlightedIndex={highlightedIndex}
              onSelectTerm={(term) => {
                setQuery(term)
                setHighlightedIndex(-1)
              }}
              onNavigate={() => setIsOpen(false)}
              onViewAll={() => submitSearch()}
            />
          </div>
        </div>
      )}
    </>
  )
}
