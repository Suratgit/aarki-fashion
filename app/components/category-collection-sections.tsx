import Image from 'next/image'
import Link from 'next/link'
import {
  SHOP_CATEGORIES,
  SIGNATURE_COLLECTIONS,
  type CategoryItem,
  type CollectionStyle,
} from '@/app/data/storefront'

type CategoryCollectionSectionsProps = {
  categories?: CategoryItem[]
  selectedCategorySlug?: string
  onSelectCategory?: (slug: string) => void
  onSelectCollection: (collection: CollectionStyle) => void
}

function CategoryGlyph({ slug }: { slug: string }) {
  const knownSlugs = new Set([
    'necklaces',
    'earrings',
    'bangles',
    'tikkas',
    'rings',
    'mangalsutras',
  ])

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      className="h-9 w-9 text-[#8B1E2B]"
    >
      {slug === 'necklaces' && (
        <>
          <path d="M10 14C12 28 18 35 24 35C30 35 36 28 38 14" />
          <circle cx="24" cy="37" r="3" />
        </>
      )}
      {slug === 'earrings' && (
        <>
          <circle cx="17" cy="14" r="3" />
          <path d="M12 26L17 18L22 26H12Z" />
          <circle cx="31" cy="14" r="3" />
          <path d="M26 26L31 18L36 26H26Z" />
        </>
      )}
      {slug === 'bangles' && (
        <>
          <ellipse cx="22" cy="24" rx="11" ry="11" />
          <ellipse cx="27" cy="24" rx="11" ry="11" strokeDasharray="3 2" />
        </>
      )}
      {slug === 'tikkas' && (
        <>
          <path d="M24 8V22" />
          <polygon points="24,22 30,31 24,39 18,31" />
          <circle cx="24" cy="10" r="2" />
        </>
      )}
      {slug === 'rings' && (
        <>
          <circle cx="24" cy="28" r="10" />
          <polygon points="24,10 29,16 24,20 19,16" />
        </>
      )}
      {slug === 'mangalsutras' && (
        <>
          <path d="M11 13C14 26 19 32 24 32C29 32 34 26 37 13" />
          <circle cx="20" cy="34" r="2" />
          <circle cx="28" cy="34" r="2" />
          <circle cx="24" cy="36" r="2.5" />
        </>
      )}
      {!knownSlugs.has(slug) && (
        <>
          <polygon points="24,9 35,21 24,39 13,21" />
          <path d="M13 21H35" />
          <path d="M19 9L24 21L29 9" />
        </>
      )}
    </svg>
  )
}

/** Shop by Category and Signature Collections showcase sections. */
export function CategoryCollectionSections({
  categories = SHOP_CATEGORIES,
  selectedCategorySlug,
  onSelectCategory,
  onSelectCollection,
}: CategoryCollectionSectionsProps) {
  const activeCategories =
    categories.length > 0 ? categories : SHOP_CATEGORIES
  return (
    <>
      {/* Shop By Category */}
      <section id="categories" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="text-[11px] font-semibold tracking-[0.22em] text-[#8B1E2B] uppercase">
            Curated Silhouettes
          </span>
          <h2 className="mt-1.5 font-serif text-3xl font-semibold tracking-tight text-[#1C1917] sm:text-4xl">
            Shop By Category
          </h2>
          <p className="mt-2 max-w-xl text-sm text-[#57534E]">
            From heritage temple chokers to everyday silver studs, explore
            handcrafted designs for every occasion.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {activeCategories.map((category) => {
            const isSelected = selectedCategorySlug === category.slug
            return (
              <Link
                key={category.slug}
                href={`/collections/${category.slug}?sort_by=created-descending`}
                onClick={() => onSelectCategory?.(category.slug)}
                className={`group flex flex-col items-center rounded-2xl border bg-white p-5 text-center transition hover:-translate-y-0.5 hover:border-[#C59B4F] hover:shadow-sm ${
                  isSelected
                    ? 'border-[#8B1E2B] ring-1 ring-[#8B1E2B]/30'
                    : 'border-[#E8DFD3]'
                }`}
              >
              <div
                className={`mb-4 flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-linear-to-br ${category.tone} ring-1 ring-[#E8DFD3] transition group-hover:scale-105`}
              >
                {category.imageUrl ? (
                  <Image
                    src={category.imageUrl}
                    alt={category.name}
                    width={80}
                    height={80}
                    sizes="80px"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <CategoryGlyph slug={category.slug} />
                )}
              </div>
              <h3 className="font-serif text-lg font-semibold text-[#1C1917] group-hover:text-[#8B1E2B]">
                {category.name}
              </h3>
              <p className="mt-0.5 text-[11px] text-[#57534E]">
                {category.subtitle}
              </p>
              <span className="mt-2 text-[10px] font-semibold tracking-[0.14em] text-[#8B1E2B] uppercase">
                {category.count}
              </span>
            </Link>
            )
          })}
        </div>
      </section>

      {/* Shop By Collection */}
      <section
        id="collections"
        className="border-y border-[#E8DFD3] bg-white py-14"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-[11px] font-semibold tracking-[0.22em] text-[#8B1E2B] uppercase">
                Signature Craftsmanship
              </span>
              <h2 className="mt-1.5 font-serif text-3xl font-semibold tracking-tight text-[#1C1917] sm:text-4xl">
                Shop By Collection
              </h2>
            </div>
            <Link
              href="/collections/all?sort_by=created-descending"
              className="text-xs font-semibold tracking-[0.16em] text-[#8B1E2B] uppercase underline-offset-4 hover:underline"
            >
              View All Edits →
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SIGNATURE_COLLECTIONS.map((col) => {
              const filterName = col.name as CollectionStyle
              return (
                <a
                  key={col.id}
                  href="#bestsellers"
                  onClick={() => onSelectCollection(filterName)}
                  className={`group relative flex min-h-72 flex-col justify-between overflow-hidden rounded-2xl bg-linear-to-br ${col.gradient} p-6 text-[#FAF7F2] shadow-sm transition hover:-translate-y-0.5`}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-3 rounded-xl border border-[#E5C687]/30 transition group-hover:border-[#E5C687]/65"
                  />
                  <div className="relative z-10 flex items-center justify-between">
                    <span className="rounded-full border border-[#E5C687]/40 bg-black/20 px-2.5 py-1 text-[10px] font-medium tracking-[0.16em] text-[#E5C687] uppercase">
                      {col.badge}
                    </span>
                  </div>

                  <div className="relative z-10 space-y-2 pt-10">
                    <p className="text-[10px] font-medium tracking-[0.2em] text-[#E5C687] uppercase">
                      {col.tagline}
                    </p>
                    <h3 className="font-serif text-3xl font-semibold text-white">
                      {col.name}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#F5EDE2]/80">
                      {col.description}
                    </p>
                    <span className="inline-block pt-2 text-[11px] font-semibold tracking-[0.16em] text-[#E5C687] uppercase group-hover:underline">
                      Explore Collection →
                    </span>
                  </div>
                </a>
              )
            })}
          </div>
        </div>
      </section>
    </>
  )
}
