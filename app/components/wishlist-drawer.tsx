'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { useBag } from './bag-provider'
import {
  useWishlist,
  wishlistItemToProduct,
} from './wishlist-provider'

/** Slide-over wishlist drawer for reviewing favourites and moving pieces to the Shopping Bag. */
export function WishlistDrawer() {
  const {
    items,
    wishlistCount,
    isWishlistOpen,
    closeWishlist,
    removeWishlistItem,
    clearWishlist,
  } = useWishlist()

  const { addItem } = useBag()

  useEffect(() => {
    if (!isWishlistOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeWishlist()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isWishlistOpen, closeWishlist])

  if (!isWishlistOpen) return null

  const availableItems = items.filter((item) => item.stockQuantity > 0)

  const handleMoveToBag = (itemId: string) => {
    const target = items.find((item) => item.id === itemId)
    if (!target || target.stockQuantity <= 0) return

    addItem(wishlistItemToProduct(target), 1, { openDrawer: true })
    removeWishlistItem(target.id)
    closeWishlist()
  }

  const handleMoveAllAvailableToBag = () => {
    if (availableItems.length === 0) return

    availableItems.forEach((item, index) => {
      addItem(wishlistItemToProduct(item), 1, {
        openDrawer: index === availableItems.length - 1,
      })
      removeWishlistItem(item.id)
    })
    closeWishlist()
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Wishlist"
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs"
      onClick={closeWishlist}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col bg-white text-[#1C1917] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EFEAE2] px-5 py-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
              Your Wishlist
            </h2>
            <p className="text-[11px] text-[#78716C]">
              {wishlistCount} {wishlistCount === 1 ? 'saved piece' : 'saved pieces'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {items.length > 0 && (
              <button
                type="button"
                onClick={clearWishlist}
                className="text-[11px] font-medium text-[#78716C] hover:text-[#8B1E2B]"
              >
                Clear all
              </button>
            )}
            <button
              type="button"
              onClick={closeWishlist}
              aria-label="Close wishlist"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E8DFD3] text-sm text-[#57534E] transition hover:border-[#8B1E2B] hover:text-[#8B1E2B]"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Body */}
        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#E8DFD3] bg-[#FAF7F2] text-[#8B1E2B]">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                className="h-7 w-7"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
                />
              </svg>
            </div>
            <h3 className="mt-4 font-serif text-2xl font-semibold text-[#1C1917]">
              Your wishlist is empty
            </h3>
            <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#78716C]">
              Tap the heart icon on any handcrafted necklace, jhumka, or bangle
              to save your favourites here.
            </p>
            <Link
              href="/collections/all?sort_by=created-descending"
              onClick={closeWishlist}
              className="mt-6 rounded-lg bg-[#8B1E2B] px-6 py-3 text-xs font-semibold tracking-[0.16em] text-white uppercase transition hover:bg-[#6E1520]"
            >
              Explore Jewellery
            </Link>
          </div>
        ) : (
          <>
            <div className="flex-1 divide-y divide-[#F0EAE2] overflow-y-auto px-5 py-2">
              {items.map((item) => {
                const productUrl = `/collections/${item.categorySlug}/products/${item.slug}`
                const outOfStock = item.stockQuantity <= 0
                const hasDiscount =
                  item.mrp !== null && item.mrp > item.price
                const discount = hasDiscount
                  ? Math.round(
                      (((item.mrp ?? item.price) - item.price) /
                        (item.mrp ?? item.price)) *
                        100
                    )
                  : 0

                return (
                  <div key={item.id} className="flex gap-3.5 py-4">
                    <Link
                      href={productUrl}
                      onClick={closeWishlist}
                      className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E8DFD3] bg-[#FAF7F2] p-1.5"
                    >
                      {item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <span
                          className="h-6 w-6 rounded-full ring-2 ring-[#E8DFD3]"
                          style={{ backgroundColor: item.swatch }}
                        />
                      )}
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={productUrl}
                            onClick={closeWishlist}
                            className="line-clamp-2 font-serif text-base leading-snug font-semibold text-[#1C1917] hover:text-[#8B1E2B]"
                          >
                            {item.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeWishlistItem(item.id)}
                            aria-label={`Remove ${item.name} from wishlist`}
                            className="shrink-0 text-[11px] font-medium text-[#78716C] hover:text-[#8B1E2B]"
                          >
                            Remove
                          </button>
                        </div>

                        <p className="mt-0.5 text-[11px] text-[#78716C]">
                          {item.finish} · SKU: {item.sku}
                        </p>

                        <div className="mt-1 flex items-baseline gap-2">
                          <span className="text-sm font-bold text-[#1C1917]">
                            ₹{item.price.toLocaleString('en-IN')}
                          </span>
                          {hasDiscount && item.mrp !== null && (
                            <>
                              <span className="text-[11px] text-[#A8A29E] line-through">
                                ₹{item.mrp.toLocaleString('en-IN')}
                              </span>
                              <span className="text-[10px] font-semibold text-[#8B1E2B]">
                                {discount}% OFF
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center gap-2">
                        <button
                          type="button"
                          disabled={outOfStock}
                          onClick={() => handleMoveToBag(item.id)}
                          className="flex-1 rounded-lg border border-[#8B1E2B] bg-white px-3 py-1.5 text-[11px] font-semibold tracking-[0.12em] text-[#8B1E2B] uppercase transition hover:bg-[#8B1E2B] hover:text-white disabled:cursor-not-allowed disabled:border-[#D6CCBF] disabled:text-[#A8A29E] disabled:hover:bg-white"
                        >
                          {outOfStock ? 'Out of Stock' : 'Move to Bag'}
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="border-t border-[#E8DFD3] bg-[#FCFBF9] px-5 py-4 space-y-2">
              {availableItems.length > 0 && (
                <button
                  type="button"
                  onClick={handleMoveAllAvailableToBag}
                  className="w-full rounded-lg bg-[#8B1E2B] px-5 py-3 text-xs font-semibold tracking-[0.16em] text-white uppercase transition hover:bg-[#6E1520]"
                >
                  Move All to Bag ({availableItems.length})
                </button>
              )}
              <button
                type="button"
                onClick={closeWishlist}
                className="w-full rounded-lg border border-[#DDD3C5] bg-white px-5 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#44403C] uppercase transition hover:border-[#8B1E2B] hover:text-[#8B1E2B]"
              >
                Continue Shopping
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
