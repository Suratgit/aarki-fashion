'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import type { ProductItem } from '@/app/data/storefront'
import {
  buildProductWhatsAppMessage,
  buildWhatsAppUrl,
} from '@/app/data/whatsapp'
import { useBag } from './bag-provider'
import { ProductCardGrid } from './product-card-grid'
import { ProductSpecsList } from './product-specs-dl'
import { StorefrontFooter } from './storefront-footer'
import { StorefrontHeader } from './storefront-header'
import { WhatsAppIcon } from './whatsapp-widget'
import { useWishlist } from './wishlist-provider'

type ProductDetailViewProps = {
  product: ProductItem
  similarProducts: ProductItem[]
}

const CARE_TIPS = [
  'Keep jewellery away from water, perfumes, deodorants, and hair sprays.',
  'Store each piece separately in an airtight zip-lock pouch or velvet box.',
  'Wipe gently with a soft, dry microfiber cloth after every wear.',
]

/** Kushal's-style full Product Detail Page with gallery, pincode check, accordions, and similar items. */
export function ProductDetailView({
  product,
  similarProducts,
}: ProductDetailViewProps) {
  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [pincode, setPincode] = useState('')
  const [pincodeMessage, setPincodeMessage] = useState<{
    ok: boolean
    text: string
  } | null>(null)
  const [openAccordion, setOpenAccordion] = useState<
    'specs' | 'care' | 'shipping' | null
  >('specs')
  const [addedToast, setAddedToast] = useState(false)
  const { wishlistedIds, wishlistCount, toggleWishlist, openWishlist } =
    useWishlist()
  const { bagQuantities, totalBagCount, addItem, openBag } = useBag()

  const images = product.images
  const activeImage =
    images.length > 0 ? images[activeImageIndex] ?? images[0] : null
  const outOfStock = product.stockQuantity === 0
  const maxQty = Math.max(1, product.stockQuantity)

  const hasDiscount = product.mrp !== null && product.mrp > product.price
  const discount = hasDiscount
    ? Math.round(
        (((product.mrp ?? product.price) - product.price) /
          (product.mrp ?? product.price)) *
          100
      )
    : 0

  const isWishlisted = wishlistedIds.includes(product.id)

  const handleToggleWishlist = (id: string) => {
    const target =
      id === product.id
        ? product
        : similarProducts.find((item) => item.id === id)
    if (target) {
      toggleWishlist(target)
    }
  }

  const handleAddToBag = (id: string, qty = 1) => {
    const target =
      id === product.id
        ? product
        : similarProducts.find((item) => item.id === id)
    if (!target) return

    addItem(target, qty)
    if (id === product.id) {
      setAddedToast(true)
      setTimeout(() => setAddedToast(false), 2500)
    }
  }

  const handlePincodeSubmit = (e: FormEvent) => {
    e.preventDefault()
    const clean = pincode.trim()
    if (!/^\d{6}$/.test(clean)) {
      setPincodeMessage({
        ok: false,
        text: 'Please enter a valid 6-digit Indian pincode.',
      })
      return
    }
    setPincodeMessage({
      ok: true,
      text: `Delivery available to ${clean} · Estimated dispatch in 24 hrs (2–4 business days). Cash on Delivery available.`,
    })
  }

  const collectionHref = `/collections/${product.categorySlug}?sort_by=created-descending`

  return (
    <div className="flex min-h-full flex-1 flex-col bg-white text-[#1C1917] lg:bg-[#FAF7F2]">
      {/* Desktop header */}
      <div className="hidden lg:block">
        <StorefrontHeader
          wishlistCount={wishlistCount}
          bagCount={totalBagCount}
          activeRoute="home"
        />
      </div>

      {/* Compact mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-[#EFEAE2] bg-white px-3.5 py-2.5 lg:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href={collectionHref}
            aria-label={`Back to ${product.categoryName}`}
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
          <span className="truncate text-sm font-semibold text-[#1C1917]">
            {product.categoryName}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openWishlist}
            aria-label={`Open wishlist (${wishlistCount} items)`}
            className="relative inline-flex h-8 w-8 items-center justify-center rounded-full text-[#44403C]"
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

      <main className="flex-1 pb-20 lg:pb-12">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:py-8">
          {/* Desktop breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="mb-6 hidden items-center gap-2 text-xs text-[#78716C] lg:flex"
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
            <Link href={collectionHref} className="hover:text-[#8B1E2B]">
              {product.categoryName}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-[#1C1917]">{product.name}</span>
          </nav>

          {/* Main 2-column PDP */}
          <div className="grid gap-8 rounded-2xl bg-white lg:grid-cols-[1.08fr_0.92fr] lg:border lg:border-[#E8DFD3] lg:p-8">
            {/* Left: Gallery */}
            <div className="flex flex-col-reverse gap-3 sm:flex-row lg:sticky lg:top-28 lg:self-start">
              {images.length > 1 && (
                <div className="flex gap-2.5 overflow-x-auto pb-1 sm:flex-col sm:overflow-visible sm:pb-0">
                  {images.map((img, idx) => {
                    const active = idx === activeImageIndex
                    return (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => setActiveImageIndex(idx)}
                        aria-label={img.altText ?? `Image ${idx + 1}`}
                        className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-[#F6F5F3] transition sm:h-20 sm:w-20 ${
                          active
                            ? 'border-[#8B1E2B] ring-1 ring-[#8B1E2B]/30'
                            : 'border-[#E8DFD3] opacity-75 hover:opacity-100'
                        }`}
                      >
                        <Image
                          src={img.imageUrl}
                          alt={img.altText ?? product.name}
                          width={80}
                          height={80}
                          sizes="80px"
                          className="h-full w-full object-contain p-1"
                        />
                      </button>
                    )
                  })}
                </div>
              )}

              <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border border-[#EFEAE2] bg-[#F7F6F4] sm:flex-1">
                {product.badge && (
                  <span
                    className={`absolute top-4 left-4 z-10 rounded-full px-3 py-1 text-[10px] font-semibold tracking-[0.14em] text-white uppercase ${
                      outOfStock ? 'bg-[#57534E]' : 'bg-[#8B1E2B]'
                    }`}
                  >
                    {product.badge}
                  </span>
                )}

                {images.length > 1 && (
                  <span className="absolute right-4 bottom-4 z-10 rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-medium text-white">
                    {activeImageIndex + 1} / {images.length}
                  </span>
                )}

                {activeImage ? (
                  <Image
                    src={activeImage.imageUrl}
                    alt={activeImage.altText ?? product.name}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 55vw"
                    className="object-contain p-4 transition duration-500 hover:scale-105"
                  />
                ) : (
                  <div className="flex h-52 w-52 flex-col items-center justify-center rounded-full border border-[#C59B4F]/50 bg-white/80 p-6 text-center shadow-inner">
                    <span
                      className="mb-3 h-5 w-5 rounded-full ring-2 ring-[#E8DFD3]"
                      style={{ backgroundColor: product.swatch }}
                    />
                    <span className="font-serif text-lg font-semibold text-[#1C1917]">
                      {product.categoryName}
                    </span>
                    <span className="mt-1 text-xs tracking-[0.16em] text-[#8B1E2B] uppercase">
                      {product.sku}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Product Info, Pincode Check & Accordions */}
            <div className="space-y-6">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-[#8B1E2B] uppercase">
                  <Link href={collectionHref} className="hover:underline">
                    {product.categoryName}
                  </Link>
                  <span className="text-[#D6CCBF]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#78716C]">SKU: {product.sku}</span>
                </div>

                <h1 className="mt-2 font-serif text-2xl leading-tight font-semibold text-[#1C1917] sm:text-4xl">
                  {product.name}
                </h1>

                {product.description && (
                  <p className="mt-2.5 text-sm leading-relaxed text-[#57534E]">
                    {product.description}
                  </p>
                )}
              </div>

              {/* Price block */}
              <div className="border-y border-[#EFEAE2] py-4">
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="text-2xl font-bold text-[#1C1917] sm:text-3xl">
                    ₹{product.price.toLocaleString('en-IN')}
                  </span>
                  {hasDiscount && product.mrp !== null && (
                    <>
                      <span className="text-sm text-[#A8A29E] line-through">
                        ₹{product.mrp.toLocaleString('en-IN')}
                      </span>
                      <span className="rounded-full bg-[#FDF3F4] px-2.5 py-0.5 text-xs font-semibold text-[#8B1E2B]">
                        {discount}% OFF
                      </span>
                    </>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-[#78716C]">
                  Inclusive of all taxes ·{' '}
                  {product.stockQuantity > 0
                    ? `In stock (${product.stockQuantity} available)`
                    : 'Currently out of stock'}
                </p>
              </div>

              {/* Color & Polish swatch */}
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <div className="flex items-center gap-2 rounded-full border border-[#E8DFD3] bg-[#FAF7F2] px-3.5 py-1.5">
                  <span
                    className="h-3.5 w-3.5 rounded-full ring-1 ring-[#D6CCBF]"
                    style={{ backgroundColor: product.swatch }}
                  />
                  <span className="font-medium text-[#1C1917]">
                    {product.color ?? product.finish}
                  </span>
                </div>
                <span className="text-[#57534E]">
                  Polish: <strong className="text-[#1C1917]">{product.finish}</strong>
                </span>
              </div>

              {/* Quantity + Desktop Add to Bag */}
              <div className="hidden items-center gap-3 sm:flex">
                <div className="flex items-center rounded-lg border border-[#DDD3C5] bg-[#FAF7F2]">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={quantity <= 1 || outOfStock}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="px-3.5 py-2.5 text-sm font-semibold text-[#1C1917] disabled:opacity-40"
                  >
                    −
                  </button>
                  <span className="min-w-8 text-center text-sm font-semibold text-[#1C1917]">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={quantity >= maxQty || outOfStock}
                    onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                    className="px-3.5 py-2.5 text-sm font-semibold text-[#1C1917] disabled:opacity-40"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={() => handleAddToBag(product.id, quantity)}
                  className="flex-1 rounded-lg bg-[#8B1E2B] px-6 py-3 text-xs font-semibold tracking-[0.16em] text-white uppercase transition hover:bg-[#6E1520] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {outOfStock
                    ? 'Out of Stock'
                    : addedToast
                      ? 'Added to Bag ✓'
                      : 'Add to Bag'}
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleWishlist(product.id)}
                  aria-label={
                    isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'
                  }
                  className={`flex h-11 w-11 items-center justify-center rounded-lg border transition ${
                    isWishlisted
                      ? 'border-[#8B1E2B] bg-[#FDF3F4] text-[#8B1E2B]'
                      : 'border-[#DDD3C5] bg-white text-[#57534E] hover:border-[#8B1E2B] hover:text-[#8B1E2B]'
                  }`}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill={isWishlisted ? 'currentColor' : 'none'}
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
                </button>
              </div>

              <a
                href={buildWhatsAppUrl(buildProductWhatsAppMessage(product))}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#128C7E]/35 bg-[#ECFDF5] px-4 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#065F46] uppercase transition hover:border-[#128C7E] hover:bg-[#D1FAE5]"
              >
                <WhatsAppIcon className="h-4 w-4 text-[#16A34A]" />
                <span>Ask or Order on WhatsApp</span>
              </a>

              {/* Pincode Delivery Checker */}
              <div className="rounded-xl border border-[#E8DFD3] bg-[#FAF7F2] p-4">
                <p className="text-xs font-semibold tracking-[0.12em] text-[#1C1917] uppercase">
                  Check Delivery &amp; COD
                </p>
                <form
                  onSubmit={handlePincodeSubmit}
                  className="mt-2.5 flex gap-2"
                >
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="Enter 6-digit pincode"
                    aria-label="Delivery pincode"
                    className="w-full rounded-lg border border-[#DDD3C5] bg-white px-3 py-2 text-xs text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#8B1E2B] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="shrink-0 rounded-lg border border-[#8B1E2B] bg-white px-4 py-2 text-xs font-semibold tracking-[0.12em] text-[#8B1E2B] uppercase transition hover:bg-[#8B1E2B] hover:text-white"
                  >
                    Check
                  </button>
                </form>
                {pincodeMessage && (
                  <p
                    className={`mt-2 text-xs ${
                      pincodeMessage.ok ? 'text-[#2D6A4F]' : 'text-[#8B1E2B]'
                    }`}
                  >
                    {pincodeMessage.text}
                  </p>
                )}
              </div>

              {/* Trust Strip */}
              <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#EFEAE2] bg-[#FCFBF9] p-3 text-center text-[11px] font-medium text-[#44403C]">
                <div>15-Day Returns</div>
                <div className="border-x border-[#EFEAE2]">
                  Free Shipping ₹499+
                </div>
                <div>Skin-Safe Polish</div>
              </div>

              {/* Accordions: Specifications, Care Guide, Shipping */}
              <div className="divide-y divide-[#EFEAE2] border-y border-[#EFEAE2]">
                <AccordionItem
                  title="Product Specifications"
                  open={openAccordion === 'specs'}
                  onToggle={() =>
                    setOpenAccordion((prev) =>
                      prev === 'specs' ? null : 'specs'
                    )
                  }
                >
                  <ProductSpecsList product={product} />
                </AccordionItem>

                <AccordionItem
                  title="Jewellery Care Guide"
                  open={openAccordion === 'care'}
                  onToggle={() =>
                    setOpenAccordion((prev) =>
                      prev === 'care' ? null : 'care'
                    )
                  }
                >
                  <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#57534E]">
                    {product.careInstructions && (
                      <li className="font-medium text-[#1C1917]">
                        {product.careInstructions}
                      </li>
                    )}
                    {CARE_TIPS.map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                </AccordionItem>

                <AccordionItem
                  title="Shipping & 15-Day Easy Returns"
                  open={openAccordion === 'shipping'}
                  onToggle={() =>
                    setOpenAccordion((prev) =>
                      prev === 'shipping' ? null : 'shipping'
                    )
                  }
                >
                  <p className="text-xs leading-relaxed text-[#57534E]">
                    Orders are dispatched within 24–48 hours in protective
                    velvet packaging. Enjoy complimentary shipping above ₹499
                    and hassle-free 15-day returns or exchanges across all
                    serviceable pin codes.
                  </p>
                </AccordionItem>
              </div>
            </div>
          </div>

          {/* Similar Products */}
          {similarProducts.length > 0 && (
            <section className="mt-12">
              <div className="mb-6 flex items-end justify-between gap-4">
                <div>
                  <span className="text-[11px] font-semibold tracking-[0.2em] text-[#8B1E2B] uppercase">
                    Complete the Look
                  </span>
                  <h2 className="mt-1 font-serif text-2xl font-semibold text-[#1C1917] sm:text-3xl">
                    Products Similar To This
                  </h2>
                </div>
                <Link
                  href={collectionHref}
                  className="text-xs font-semibold tracking-[0.14em] text-[#8B1E2B] uppercase hover:underline"
                >
                  View All →
                </Link>
              </div>

              <ProductCardGrid
                products={similarProducts}
                wishlistedIds={wishlistedIds}
                onToggleWishlist={handleToggleWishlist}
                bagQuantities={bagQuantities}
                onAddToBag={(id) => handleAddToBag(id, 1)}
              />
            </section>
          )}
        </div>
      </main>

      {/* Mobile fixed bottom Add to Bag bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-2.5 border-t border-[#E6DFD5] bg-white px-4 py-3 shadow-lg sm:hidden">
        <div>
          <p className="text-[11px] text-[#78716C]">Total Price</p>
          <p className="text-base font-bold text-[#1C1917]">
            ₹{product.price.toLocaleString('en-IN')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleToggleWishlist(product.id)}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          aria-pressed={isWishlisted}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition ${
            isWishlisted
              ? 'border-[#8B1E2B] bg-[#FDF3F4] text-[#8B1E2B]'
              : 'border-[#DDD3C5] bg-white text-[#57534E]'
          }`}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill={isWishlisted ? 'currentColor' : 'none'}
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
        </button>

        <button
          type="button"
          disabled={outOfStock}
          onClick={() => handleAddToBag(product.id, 1)}
          className="flex-1 rounded-lg bg-[#8B1E2B] py-3 text-xs font-semibold tracking-[0.14em] text-white uppercase transition active:bg-[#6E1520] disabled:opacity-50"
        >
          {outOfStock
            ? 'Out of Stock'
            : addedToast
              ? 'Added to Bag ✓'
              : 'Add to Bag'}
        </button>
      </div>

      <div className="hidden lg:block">
        <StorefrontFooter />
      </div>
    </div>
  )
}

function AccordionItem({
  title,
  open,
  onToggle,
  children,
}: {
  title: string
  open: boolean
  onToggle: () => void
  children: React.ReactNode
}) {
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex w-full items-center justify-between py-3.5 text-left text-xs font-semibold tracking-[0.14em] text-[#1C1917] uppercase"
      >
        <span>{title}</span>
        <span aria-hidden="true" className="text-base font-normal text-[#8B1E2B]">
          {open ? '−' : '+'}
        </span>
      </button>
      {open && <div className="pb-4">{children}</div>}
    </div>
  )
}
