'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import type { ProductItem } from '@/app/data/storefront'
import { JewelleryProgressBar } from './jewellery-loader'
import { ProductSpecsList } from './product-specs-dl'

type ProductCardGridProps = {
  products: ProductItem[]
  wishlistedIds: string[]
  onToggleWishlist: (id: string) => void
  bagQuantities: Record<string, number>
  onAddToBag: (id: string) => void
  isLoading?: boolean
  skeletonCount?: number
  columnsClassName?: string
  emptyTitle?: string
  emptyDescription?: string
  onResetFilters?: () => void
}

type QuickViewState = {
  product: ProductItem
  imageIndex: number
}

/** Shared product card grid and multi-image Quick View specification modal. */
export function ProductCardGrid({
  products,
  wishlistedIds,
  onToggleWishlist,
  bagQuantities,
  onAddToBag,
  isLoading = false,
  skeletonCount = 6,
  columnsClassName = 'grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4',
  emptyTitle = 'No matching pieces found',
  emptyDescription = 'Reset your active category or filters to view all jewellery.',
  onResetFilters,
}: ProductCardGridProps) {
  const [quickView, setQuickView] = useState<QuickViewState | null>(null)

  const openQuickView = (product: ProductItem) => {
    setQuickView({ product, imageIndex: 0 })
  }

  const activeModalImages = quickView?.product.images ?? []
  const activeModalImage =
    quickView && activeModalImages.length > 0
      ? activeModalImages[quickView.imageIndex] ?? activeModalImages[0]
      : null

  if (isLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading products">
        <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#E8DFD3] bg-[#FAF7F2] px-5 py-4 sm:flex-row">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.2em] text-[#8B1E2B] uppercase">
              Aarki Jewellery Showcase
            </p>
            <p className="mt-0.5 font-serif text-lg font-semibold text-[#1C1917]">
              Selecting handcrafted pieces for your view...
            </p>
          </div>
          <JewelleryProgressBar label="Curating Collection" tone="light" />
        </div>

        <div className={columnsClassName}>
          {Array.from({ length: skeletonCount }, (_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-xl border border-[#EFEAE2] bg-white p-2 sm:rounded-2xl sm:p-4"
            >
              <div className="relative flex aspect-square w-full flex-col items-center justify-center overflow-hidden rounded-lg bg-linear-to-br from-[#FAF7F2] via-[#F5EFE6] to-[#EDE2D2] sm:aspect-auto sm:h-52">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 64 64"
                  fill="none"
                  className="aarki-gem-sparkle h-12 w-12 text-[#C59B4F]"
                >
                  <path
                    d="M18 22L25 14H39L46 22L32 48L18 22Z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M18 22H46M25 14L28 22L32 48M39 14L36 22L32 48"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeOpacity="0.65"
                  />
                </svg>
                <span className="mt-2 text-[10px] font-semibold tracking-[0.18em] text-[#8B1E2B]/70 uppercase">
                  Polishing Piece
                </span>
                <div className="absolute inset-x-0 bottom-0 h-1 overflow-hidden bg-[#E8DFD3]/60">
                  <div
                    className="aarki-progress-shimmer h-full w-1/2"
                    style={{
                      background:
                        'linear-gradient(90deg, transparent, #C59B4F, #8B1E2B, transparent)',
                    }}
                  />
                </div>
              </div>
              <div className="mt-3 space-y-2">
                <div className="h-3.5 w-3/4 rounded bg-[#EFEAE2]" />
                <div className="h-3 w-1/2 rounded bg-[#F5F1EB]" />
                <div className="h-8 w-full rounded-lg bg-[#FAF7F2] ring-1 ring-[#E8DFD3]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (products.length === 0) {
    return (
      <div className="rounded-2xl border border-[#E8DFD3] bg-[#FAF7F2] p-10 text-center">
        <p className="font-serif text-2xl font-semibold text-[#1C1917]">
          {emptyTitle}
        </p>
        <p className="mt-1.5 text-sm text-[#57534E]">{emptyDescription}</p>
        {onResetFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-4 rounded-lg bg-[#8B1E2B] px-5 py-2 text-xs font-semibold tracking-[0.14em] text-white uppercase transition hover:bg-[#6E1520]"
          >
            Reset Filters
          </button>
        )}
      </div>
    )
  }

  return (
    <>
      <div className={columnsClassName}>
        {products.map((product) => {
          const isWishlisted = wishlistedIds.includes(product.id)
          const inBagCount = bagQuantities[product.id] ?? 0
          const hasDiscount =
            product.mrp !== null && product.mrp > product.price
          const discount = hasDiscount
            ? Math.round(
                (((product.mrp ?? product.price) - product.price) /
                  (product.mrp ?? product.price)) *
                  100
              )
            : 0
          const outOfStock = product.stockQuantity === 0
          const primaryImage = product.images[0]
          const hoverImage = product.images[1]
          const productUrl = `/collections/${product.categorySlug}/products/${product.slug}`

          return (
            <article
              key={product.id}
              className="group flex flex-col justify-between overflow-hidden rounded-xl bg-white sm:rounded-2xl sm:border sm:border-[#E8DFD3] sm:bg-[#FCFBF9] sm:transition sm:hover:border-[#C59B4F] sm:hover:shadow-sm"
            >
              {/* Jewellery thumbnail or uploaded product gallery */}
              <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-[#F6F5F3] sm:aspect-auto sm:h-60 sm:rounded-none sm:bg-linear-to-br sm:from-[#F7F1E8] sm:via-[#FAF7F2] sm:to-[#EFE4D4]">
                {product.badge && (
                  <span
                    className={`absolute top-2.5 left-2.5 z-20 rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-white uppercase ${
                      outOfStock ? 'bg-[#57534E]' : 'hidden bg-[#8B1E2B] sm:inline-block'
                    }`}
                  >
                    {product.badge}
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id)}
                  aria-label={
                    isWishlisted
                      ? `Remove ${product.name} from wishlist`
                      : `Add ${product.name} to wishlist`
                  }
                  aria-pressed={isWishlisted}
                  className={`absolute top-2 right-2 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-white/85 shadow-xs transition sm:top-3 sm:right-3 sm:h-8 sm:w-8 ${
                    isWishlisted
                      ? 'text-[#8B1E2B]'
                      : 'text-[#8C8C8C] hover:text-[#8B1E2B]'
                  }`}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill={isWishlisted ? 'currentColor' : 'none'}
                    stroke="currentColor"
                    strokeWidth={1.7}
                    className="h-4 w-4"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
                    />
                  </svg>
                </button>

                {primaryImage ? (
                  <Link
                    href={productUrl}
                    aria-label={`View ${product.name}`}
                    className="relative h-full w-full overflow-hidden focus:outline-none"
                  >
                    <Image
                      src={primaryImage.imageUrl}
                      alt={primaryImage.altText ?? product.name}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                      className={`object-contain p-1.5 transition duration-500 sm:p-2 ${
                        hoverImage
                          ? 'group-hover:scale-105 group-hover:opacity-0'
                          : 'group-hover:scale-105'
                      }`}
                    />
                    {hoverImage && (
                      <Image
                        src={hoverImage.imageUrl}
                        alt={hoverImage.altText ?? product.name}
                        fill
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                        className="object-contain p-1.5 opacity-0 transition duration-500 group-hover:scale-105 group-hover:opacity-100 sm:p-2"
                      />
                    )}
                    {product.images.length > 1 && (
                      <>
                        <span
                          aria-hidden="true"
                          className="absolute right-2 bottom-2 flex items-center gap-1 rounded-full bg-black/50 px-1.5 py-1 sm:hidden"
                        >
                          {product.images.slice(0, 4).map((img, idx) => (
                            <span
                              key={img.id}
                              className={`h-1.5 w-1.5 rounded-full ${
                                idx === 0 ? 'bg-white' : 'bg-white/50'
                              }`}
                            />
                          ))}
                        </span>
                        <span className="absolute right-3 bottom-3 hidden rounded-full bg-black/60 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs sm:inline-block">
                          {product.images.length} photos
                        </span>
                      </>
                    )}
                  </Link>
                ) : (
                  <Link
                    href={productUrl}
                    className="flex h-34 w-34 flex-col items-center justify-center rounded-full border border-[#C59B4F]/45 bg-white/80 p-4 text-center shadow-inner transition group-hover:scale-105 focus:outline-none"
                  >
                    <span
                      className="mb-2 h-4 w-4 rounded-full ring-2 ring-[#E8DFD3]"
                      style={{ backgroundColor: product.swatch }}
                    />
                    <span className="line-clamp-1 font-serif text-sm font-semibold text-[#1C1917]">
                      {product.categoryName}
                    </span>
                    <span className="mt-0.5 text-[10px] tracking-[0.14em] text-[#8B1E2B] uppercase">
                      {product.sku}
                    </span>
                  </Link>
                )}
              </div>

              {/* Details */}
              <div className="flex flex-1 flex-col justify-between pt-2 pb-1 sm:p-4">
                <div>
                  <div className="hidden items-center justify-between gap-2 text-[11px] text-[#78716C] sm:flex">
                    <span className="truncate">{product.finish}</span>
                    <span className="shrink-0 font-medium text-[#44403C]">
                      {product.stockQuantity > 0
                        ? `${product.stockQuantity} left`
                        : 'Sold out'}
                    </span>
                  </div>

                  <h3 className="text-[13px] leading-snug font-normal text-[#3F3F46] sm:mt-1.5 sm:font-serif sm:text-lg sm:font-semibold sm:text-[#1C1917]">
                    <Link
                      href={productUrl}
                      className="line-clamp-1 text-left transition hover:text-[#8B1E2B]"
                    >
                      {product.name}
                    </Link>
                  </h3>

                  {product.description && (
                    <p className="mt-1 hidden line-clamp-2 text-xs text-[#57534E] sm:block">
                      {product.description}
                    </p>
                  )}
                </div>

                <div className="mt-0.5 space-y-2.5 sm:mt-4">
                  <div className="flex items-baseline gap-1.5 sm:gap-2">
                    <span className="text-[15px] font-bold text-[#1C1917] sm:text-base sm:font-semibold">
                      ₹{product.price.toLocaleString('en-IN')}
                    </span>
                    {hasDiscount && product.mrp !== null && (
                      <>
                        <span className="text-[11px] text-[#A8A29E] line-through sm:text-xs">
                          ₹{product.mrp.toLocaleString('en-IN')}
                        </span>
                        <span className="hidden text-[11px] font-semibold text-[#8B1E2B] sm:inline">
                          {discount}% OFF
                        </span>
                      </>
                    )}
                  </div>

                  <div className="mt-2 flex gap-1.5 sm:mt-0 sm:gap-2">
                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={() => onAddToBag(product.id)}
                      className="flex-1 rounded-lg border border-[#8B1E2B] bg-white px-2 py-1.5 text-[11px] font-semibold tracking-widest text-[#8B1E2B] uppercase transition hover:bg-[#8B1E2B] hover:text-white disabled:cursor-not-allowed disabled:border-[#D6CCBF] disabled:text-[#A8A29E] disabled:hover:bg-white sm:px-3 sm:py-2 sm:text-xs sm:tracking-[0.12em]"
                    >
                      {outOfStock
                        ? 'Out of Stock'
                        : inBagCount > 0
                          ? `In Bag (${inBagCount})`
                          : 'Add to Bag'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openQuickView(product)}
                      aria-label={`Quick view ${product.name}`}
                      className="hidden rounded-lg border border-[#E8DFD3] bg-[#FAF7F2] px-3 py-2 text-xs font-medium text-[#44403C] transition hover:border-[#8B1E2B] hover:text-[#8B1E2B] sm:inline-flex"
                    >
                      Quick View
                    </button>
                  </div>
                </div>
              </div>
            </article>
          )
        })}
      </div>

      {/* Product Specifications & Multi-Image Gallery Modal */}
      {quickView && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-view-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setQuickView(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E8DFD3] bg-white p-6 shadow-xl sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.18em] text-[#8B1E2B] uppercase">
                  {quickView.product.categoryName} · {quickView.product.sku}
                </p>
                <h3
                  id="quick-view-title"
                  className="mt-1 font-serif text-2xl font-semibold text-[#1C1917]"
                >
                  {quickView.product.name}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close product details"
                onClick={() => setQuickView(null)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E8DFD3] text-[#57534E] hover:border-[#8B1E2B] hover:text-[#8B1E2B]"
              >
                ×
              </button>
            </div>

            {activeModalImage && (
              <div className="mt-4 space-y-3">
                <div className="relative h-72 overflow-hidden rounded-xl border border-[#E8DFD3] bg-[#FAF7F2] sm:h-80">
                  <Image
                    src={activeModalImage.imageUrl}
                    alt={activeModalImage.altText ?? quickView.product.name}
                    fill
                    sizes="(max-width: 640px) 90vw, 560px"
                    className="object-contain"
                  />
                </div>
                {activeModalImage.altText && (
                  <p className="text-xs text-[#78716C]">
                    {activeModalImage.altText}
                  </p>
                )}

                {activeModalImages.length > 1 && (
                  <div className="flex flex-wrap gap-2">
                    {activeModalImages.map((img, idx) => {
                      const active = idx === quickView.imageIndex
                      return (
                        <button
                          key={img.id}
                          type="button"
                          onClick={() =>
                            setQuickView({ ...quickView, imageIndex: idx })
                          }
                          aria-label={
                            img.altText ??
                            `View image ${idx + 1} of ${quickView.product.name}`
                          }
                          className={`h-16 w-16 overflow-hidden rounded-lg border-2 transition ${
                            active
                              ? 'border-[#8B1E2B] ring-1 ring-[#8B1E2B]/30'
                              : 'border-[#E8DFD3] opacity-75 hover:opacity-100'
                          }`}
                        >
                          <Image
                            src={img.imageUrl}
                            alt={img.altText ?? quickView.product.name}
                            width={64}
                            height={64}
                            sizes="64px"
                            className="h-full w-full object-cover"
                          />
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {quickView.product.description && (
              <p className="mt-4 text-sm leading-relaxed text-[#57534E]">
                {quickView.product.description}
              </p>
            )}

            <div className="mt-5">
              <ProductSpecsList product={quickView.product} />
            </div>

            {quickView.product.careInstructions && (
              <p className="mt-3 text-xs text-[#57534E]">
                <span className="font-semibold text-[#1C1917]">Care: </span>
                {quickView.product.careInstructions}
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-semibold text-[#1C1917]">
                  ₹{quickView.product.price.toLocaleString('en-IN')}
                </span>
                {quickView.product.mrp !== null &&
                  quickView.product.mrp > quickView.product.price && (
                    <span className="text-xs text-[#A8A29E] line-through">
                      ₹{quickView.product.mrp.toLocaleString('en-IN')}
                    </span>
                  )}
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onToggleWishlist(quickView.product.id)}
                  aria-label={
                    wishlistedIds.includes(quickView.product.id)
                      ? 'Remove from wishlist'
                      : 'Save to wishlist'
                  }
                  aria-pressed={wishlistedIds.includes(quickView.product.id)}
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${
                    wishlistedIds.includes(quickView.product.id)
                      ? 'border-[#8B1E2B] bg-[#FDF3F4] text-[#8B1E2B]'
                      : 'border-[#D6CCBF] bg-white text-[#57534E] hover:border-[#8B1E2B] hover:text-[#8B1E2B]'
                  }`}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill={
                      wishlistedIds.includes(quickView.product.id)
                        ? 'currentColor'
                        : 'none'
                    }
                    stroke="currentColor"
                    strokeWidth={1.7}
                    className="h-4.5 w-4.5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
                    />
                  </svg>
                </button>

                <Link
                  href={`/collections/${quickView.product.categorySlug}/products/${quickView.product.slug}`}
                  onClick={() => setQuickView(null)}
                  className="rounded-lg border border-[#D6CCBF] bg-white px-4 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#1C1917] uppercase transition hover:border-[#8B1E2B] hover:text-[#8B1E2B]"
                >
                  Full Details
                </Link>

                <button
                  type="button"
                  disabled={quickView.product.stockQuantity === 0}
                  onClick={() => {
                    onAddToBag(quickView.product.id)
                    setQuickView(null)
                  }}
                  className="rounded-lg bg-[#8B1E2B] px-5 py-2.5 text-xs font-semibold tracking-[0.14em] text-white uppercase transition hover:bg-[#6E1520] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {quickView.product.stockQuantity === 0
                    ? 'Out of Stock'
                    : 'Add to Bag'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
