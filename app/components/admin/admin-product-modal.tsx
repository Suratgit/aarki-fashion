'use client'

import { useState, type FormEvent } from 'react'
import {
  slugifyText,
  type AdminCategoryRecord,
  type AdminProductRecord,
} from '@/app/data/admin-types'

type AdminProductModalProps = {
  product: AdminProductRecord | null
  categories: AdminCategoryRecord[]
  onClose: () => void
  onSaved: () => Promise<void>
}

/** Modal drawer for creating or editing a jewellery product and its Cloudinary gallery URLs. */
export function AdminProductModal({
  product,
  categories,
  onClose,
  onSaved,
}: AdminProductModalProps) {
  const isEditing = Boolean(product)
  const [name, setName] = useState(product?.name ?? '')
  const [slug, setSlug] = useState(product?.slug ?? '')
  const [slugTouched, setSlugTouched] = useState(Boolean(product))
  const [sku, setSku] = useState(product?.sku ?? '')
  const [categoryId, setCategoryId] = useState(
    String(product?.categoryId ?? categories[0]?.id ?? '')
  )
  const [sellingPrice, setSellingPrice] = useState(
    product ? String(product.sellingPrice) : ''
  )
  const [mrp, setMrp] = useState(product?.mrp ? String(product.mrp) : '')
  const [stockQuantity, setStockQuantity] = useState(
    product ? String(product.stockQuantity) : '10'
  )
  const [material, setMaterial] = useState(product?.material ?? 'Brass Alloy')
  const [finish, setFinish] = useState(product?.finish ?? 'Antique Gold')
  const [stoneType, setStoneType] = useState(product?.stoneType ?? '')
  const [color, setColor] = useState(product?.color ?? '')
  const [dimensions, setDimensions] = useState(product?.dimensions ?? '')
  const [weightGrams, setWeightGrams] = useState(
    product?.weightGrams ? String(product.weightGrams) : ''
  )
  const [packageContents, setPackageContents] = useState(
    product?.packageContents ?? ''
  )
  const [careInstructions, setCareInstructions] = useState(
    product?.careInstructions ?? 'Store in an airtight pouch away from perfume and moisture.'
  )
  const [description, setDescription] = useState(product?.description ?? '')
  const [isActive, setIsActive] = useState(product ? product.isActive : true)
  const [isFeatured, setIsFeatured] = useState(product?.isFeatured ?? false)
  const [isNewArrival, setIsNewArrival] = useState(
    product?.isNewArrival ?? true
  )
  const [imageUrls, setImageUrls] = useState<string[]>(
    product && product.images.length > 0
      ? product.images.map((img) => img.imageUrl)
      : ['']
  )
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleNameChange = (value: string) => {
    setName(value)
    if (!slugTouched) {
      setSlug(slugifyText(value))
    }
  }

  const updateImageUrl = (index: number, value: string) => {
    setImageUrls((prev) => prev.map((url, idx) => (idx === index ? value : url)))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (isSaving) return
    setError(null)
    setIsSaving(true)

    try {
      const res = await fetch('/api/admin/products', {
        method: isEditing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: product?.id,
          categoryId: Number(categoryId),
          sku,
          name,
          slug,
          sellingPrice: Number(sellingPrice),
          mrp: mrp.trim() ? Number(mrp) : null,
          stockQuantity: Number(stockQuantity || 0),
          material,
          finish,
          stoneType,
          color,
          dimensions,
          weightGrams: weightGrams.trim() ? Number(weightGrams) : null,
          packageContents,
          careInstructions,
          description,
          isActive,
          isFeatured,
          isNewArrival,
          imageUrls: imageUrls.map((u) => u.trim()).filter(Boolean),
        }),
      })
      const payload = (await res.json()) as { error?: string }
      if (!res.ok) {
        setIsSaving(false)
        setError(payload.error ?? 'Failed to save product.')
        return
      }
      await onSaved()
      onClose()
    } catch {
      setIsSaving(false)
      setError('Network error while saving product.')
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Edit Product' : 'Add Product'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#E8DFD3] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#EFEAE2] bg-[#FAF7F2] px-6 py-4">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.2em] text-[#8B1E2B] uppercase">
              Catalog Editor
            </p>
            <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
              {isEditing ? `Edit · ${product?.name}` : 'Add New Jewellery Piece'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#DDD3C5] bg-white px-3 py-1.5 text-xs font-semibold text-[#44403C] hover:border-[#8B1E2B] hover:text-[#8B1E2B]"
          >
            Close
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold tracking-[0.1em] text-[#44403C] uppercase">
                Product Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Antique Gold Peacock Jhumkas"
                className="w-full rounded-lg border border-[#DDD3C5] px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold tracking-[0.1em] text-[#44403C] uppercase">
                URL Slug *
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true)
                  setSlug(e.target.value)
                }}
                placeholder="antique-gold-peacock-jhumkas"
                className="w-full rounded-lg border border-[#DDD3C5] px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold tracking-[0.1em] text-[#44403C] uppercase">
                SKU *
              </label>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="EAR-101"
                className="w-full rounded-lg border border-[#DDD3C5] px-3 py-2 text-xs uppercase focus:border-[#8B1E2B] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold tracking-[0.1em] text-[#44403C] uppercase">
                Category *
              </label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-lg border border-[#DDD3C5] bg-white px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:col-span-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold tracking-[0.1em] text-[#44403C] uppercase">
                  Selling Price (₹) *
                </label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  className="w-full rounded-lg border border-[#DDD3C5] px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold tracking-[0.1em] text-[#44403C] uppercase">
                  MRP (₹)
                </label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={mrp}
                  onChange={(e) => setMrp(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-lg border border-[#DDD3C5] px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold tracking-[0.1em] text-[#44403C] uppercase">
                  Stock Qty *
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={stockQuantity}
                  onChange={(e) => setStockQuantity(e.target.value)}
                  className="w-full rounded-lg border border-[#DDD3C5] px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold tracking-[0.1em] text-[#44403C] uppercase">
                Material
              </label>
              <input
                type="text"
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                className="w-full rounded-lg border border-[#DDD3C5] px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold tracking-[0.1em] text-[#44403C] uppercase">
                Finish
              </label>
              <input
                type="text"
                value={finish}
                onChange={(e) => setFinish(e.target.value)}
                className="w-full rounded-lg border border-[#DDD3C5] px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold tracking-[0.1em] text-[#44403C] uppercase">
                Stone Type
              </label>
              <input
                type="text"
                value={stoneType}
                onChange={(e) => setStoneType(e.target.value)}
                placeholder="Kemp / Zircon / Kundan / Pearl"
                className="w-full rounded-lg border border-[#DDD3C5] px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold tracking-[0.1em] text-[#44403C] uppercase">
                Color
              </label>
              <input
                type="text"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="Antique Gold / Ruby Green"
                className="w-full rounded-lg border border-[#DDD3C5] px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold tracking-[0.1em] text-[#44403C] uppercase">
                Dimensions
              </label>
              <input
                type="text"
                value={dimensions}
                onChange={(e) => setDimensions(e.target.value)}
                placeholder="Length: 5.5 cm"
                className="w-full rounded-lg border border-[#DDD3C5] px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold tracking-[0.1em] text-[#44403C] uppercase">
                Weight (grams)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={weightGrams}
                onChange={(e) => setWeightGrams(e.target.value)}
                placeholder="24.5"
                className="w-full rounded-lg border border-[#DDD3C5] px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold tracking-[0.1em] text-[#44403C] uppercase">
                Package Contents
              </label>
              <input
                type="text"
                value={packageContents}
                onChange={(e) => setPackageContents(e.target.value)}
                placeholder="1 Pair of Earrings"
                className="w-full rounded-lg border border-[#DDD3C5] px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold tracking-[0.1em] text-[#44403C] uppercase">
                Care Instructions
              </label>
              <input
                type="text"
                value={careInstructions}
                onChange={(e) => setCareInstructions(e.target.value)}
                className="w-full rounded-lg border border-[#DDD3C5] px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold tracking-[0.1em] text-[#44403C] uppercase">
                Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Craftsmanship notes, styling pairing, and finish details..."
                className="w-full rounded-lg border border-[#DDD3C5] px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
              />
            </div>

            {/* Cloudinary HTTPS Image URLs */}
            <div className="space-y-2 rounded-xl border border-[#EFEAE2] bg-[#FAF7F2] p-4 sm:col-span-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.1em] text-[#44403C] uppercase">
                    Product Images (HTTPS / Cloudinary URLs)
                  </p>
                  <p className="text-[11px] text-[#78716C]">
                    First image is used as the primary storefront card thumbnail.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setImageUrls((prev) => [...prev, ''])}
                  className="rounded-lg border border-[#8B1E2B]/35 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#8B1E2B] hover:bg-[#FDF3F4]"
                >
                  + Add Image
                </button>
              </div>

              <div className="space-y-2">
                {imageUrls.map((url, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    {url.startsWith('https://') ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={url}
                        alt=""
                        className="h-9 w-9 shrink-0 rounded-lg border border-[#DDD3C5] bg-white object-contain p-0.5"
                      />
                    ) : (
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-dashed border-[#DDD3C5] bg-white text-[10px] text-[#A8A29E]">
                        {idx === 0 ? '1st' : idx + 1}
                      </div>
                    )}
                    <input
                      type="url"
                      value={url}
                      onChange={(e) => updateImageUrl(idx, e.target.value)}
                      placeholder="https://res.cloudinary.com/..."
                      className="flex-1 rounded-lg border border-[#DDD3C5] bg-white px-3 py-1.5 text-xs focus:border-[#8B1E2B] focus:outline-none"
                    />
                    {imageUrls.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setImageUrls((prev) =>
                            prev.filter((_, itemIdx) => itemIdx !== idx)
                          )
                        }
                        className="rounded-lg border border-[#DDD3C5] bg-white px-2.5 py-1.5 text-[11px] text-[#78716C] hover:border-[#8B1E2B] hover:text-[#8B1E2B]"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-5 pt-1 sm:col-span-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#292524]">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 accent-[#8B1E2B]"
                />
                Visible on Storefront (Active)
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#292524]">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 accent-[#8B1E2B]"
                />
                Featured Bestseller
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#292524]">
                <input
                  type="checkbox"
                  checked={isNewArrival}
                  onChange={(e) => setIsNewArrival(e.target.checked)}
                  className="h-4 w-4 accent-[#8B1E2B]"
                />
                New Arrival Badge
              </label>
            </div>
          </div>

          {error && (
            <p className="mt-4 rounded-lg bg-[#FDF3F4] px-3 py-2 text-xs font-medium text-[#8B1E2B]">
              {error}
            </p>
          )}

          <div className="mt-6 flex justify-end gap-2.5 border-t border-[#EFEAE2] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#DDD3C5] px-4 py-2 text-xs font-semibold text-[#57534E] hover:border-[#1C1917]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-[#8B1E2B] px-5 py-2 text-xs font-semibold tracking-[0.14em] text-white uppercase transition hover:bg-[#6E1520] disabled:opacity-60"
            >
              {isSaving
                ? 'Saving...'
                : isEditing
                  ? 'Save Changes'
                  : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
