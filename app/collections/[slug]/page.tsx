import { Suspense } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import {
  CollectionBrowser,
  type SortOption,
} from '@/app/components/collection-browser'
import { SHOP_CATEGORIES } from '@/app/data/storefront'
import { getActiveCategories } from '@/lib/categories'
import { getActiveProducts } from '@/lib/products'

const VALID_SORTS = new Set<SortOption>([
  'created-descending',
  'featured',
  'price-ascending',
  'price-descending',
  'title-ascending',
])

function normalizeSort(value?: string): SortOption {
  if (value && VALID_SORTS.has(value as SortOption)) {
    return value as SortOption
  }
  return 'created-descending'
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  if (slug === 'all') {
    return {
      title: 'All Jewellery Collections',
      description: 'Browse and filter all handcrafted jewellery collections.',
    }
  }

  const formatted = slug
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')

  return {
    title: formatted,
    description: `Explore ${formatted} jewellery with price, finish, material, and stone filters.`,
  }
}

async function CollectionLoader({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ sort_by?: string; q?: string }>
}) {
  await connection()
  const [{ slug }, { sort_by, q }, categories] = await Promise.all([
    params,
    searchParams,
    getActiveCategories(),
  ])

  const isAll = slug === 'all'
  const matchedCategory = isAll
    ? null
    : categories.find((cat) => cat.slug === slug)

  if (!isAll && !matchedCategory) {
    notFound()
  }

  const allProducts = await getActiveProducts(categories)
  const scopedProducts = isAll
    ? allProducts
    : allProducts.filter((product) => product.categorySlug === slug)

  const initialQuery = (q ?? '').trim()

  return (
    <CollectionBrowser
      key={`${slug}:${initialQuery}`}
      slug={slug}
      categoryName={matchedCategory ? matchedCategory.name : 'All Jewellery'}
      categories={categories}
      products={scopedProducts}
      initialSort={normalizeSort(sort_by)}
      initialQuery={initialQuery}
    />
  )
}

export default function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ sort_by?: string; q?: string }>
}) {
  return (
    <Suspense
      fallback={
        <CollectionBrowser
          slug="all"
          categoryName="All Jewellery"
          categories={SHOP_CATEGORIES}
          products={[]}
          initialSort="created-descending"
          isLoading
        />
      }
    >
      <CollectionLoader params={params} searchParams={searchParams} />
    </Suspense>
  )
}
