import { Suspense } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { ProductDetailView } from '@/app/components/product-detail-view'
import { BESTSELLER_PRODUCTS } from '@/app/data/storefront'
import { getActiveCategories } from '@/lib/categories'
import { getActiveProducts } from '@/lib/products'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; productSlug: string }>
}): Promise<Metadata> {
  const { productSlug } = await params
  const formatted = productSlug
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')

  return {
    title: formatted,
    description: `Shop ${formatted} from Aarki Fashion Jewellery.`,
  }
}

async function ProductDetailLoader({
  params,
}: {
  params: Promise<{ slug: string; productSlug: string }>
}) {
  await connection()
  const [{ slug, productSlug }, categories] = await Promise.all([
    params,
    getActiveCategories(),
  ])

  const allProducts = await getActiveProducts(categories)
  const product = allProducts.find((item) => item.slug === productSlug)

  if (!product) {
    notFound()
  }

  const sameCategory = allProducts.filter(
    (item) =>
      item.id !== product.id &&
      (item.categorySlug === slug || item.categorySlug === product.categorySlug)
  )
  const otherProducts = allProducts.filter(
    (item) =>
      item.id !== product.id &&
      item.categorySlug !== slug &&
      item.categorySlug !== product.categorySlug
  )
  const similarProducts = [...sameCategory, ...otherProducts].slice(0, 4)

  return (
    <ProductDetailView product={product} similarProducts={similarProducts} />
  )
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string; productSlug: string }>
}) {
  return (
    <Suspense
      fallback={
        <ProductDetailView
          product={BESTSELLER_PRODUCTS[0]}
          similarProducts={[]}
        />
      }
    >
      <ProductDetailLoader params={params} />
    </Suspense>
  )
}
