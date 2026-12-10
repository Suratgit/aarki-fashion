import type { ProductItem } from '@/app/data/storefront'

/** Shared product specification grid used in Quick View modal and Product Detail Page. */
export function ProductSpecsList({ product }: { product: ProductItem }) {
  return (
    <dl className="grid grid-cols-2 gap-3 rounded-xl border border-[#E8DFD3] bg-[#FAF7F2] p-4 text-xs">
      <div>
        <dt className="text-[#78716C]">SKU</dt>
        <dd className="font-semibold text-[#1C1917]">{product.sku}</dd>
      </div>
      <div>
        <dt className="text-[#78716C]">Material</dt>
        <dd className="font-semibold text-[#1C1917]">
          {product.material ?? '—'}
        </dd>
      </div>
      <div>
        <dt className="text-[#78716C]">Finish</dt>
        <dd className="font-semibold text-[#1C1917]">{product.finish}</dd>
      </div>
      <div>
        <dt className="text-[#78716C]">Stone Type</dt>
        <dd className="font-semibold text-[#1C1917]">
          {product.stoneType ?? '—'}
        </dd>
      </div>
      <div>
        <dt className="text-[#78716C]">Color</dt>
        <dd className="font-semibold text-[#1C1917]">
          {product.color ?? '—'}
        </dd>
      </div>
      <div>
        <dt className="text-[#78716C]">Availability</dt>
        <dd className="font-semibold text-[#1C1917]">
          {product.stockQuantity > 0
            ? `In stock (${product.stockQuantity})`
            : 'Out of stock'}
        </dd>
      </div>
      {product.dimensions && (
        <div>
          <dt className="text-[#78716C]">Dimensions</dt>
          <dd className="font-semibold text-[#1C1917]">{product.dimensions}</dd>
        </div>
      )}
      {product.weightGrams !== null && (
        <div>
          <dt className="text-[#78716C]">Weight</dt>
          <dd className="font-semibold text-[#1C1917]">
            {product.weightGrams} g
          </dd>
        </div>
      )}
      {product.packageContents && (
        <div className="col-span-2">
          <dt className="text-[#78716C]">Package Contents</dt>
          <dd className="font-semibold text-[#1C1917]">
            {product.packageContents}
          </dd>
        </div>
      )}
    </dl>
  )
}
