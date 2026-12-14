import { Suspense } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { JewelleryLoader } from '@/app/components/jewellery-loader'
import { ProductDetailView } from '@/app/components/product-detail-view'
import { StorefrontFooter } from '@/app/components/storefront-footer'
import { StorefrontHeader } from '@/app/components/storefront-header'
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

function ProductDetailSkeleton() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-white text-[#1C1917] lg:bg-[#FAF7F2]">
      <div className="hidden lg:block">
        <StorefrontHeader activeRoute="home" />
      </div>
      <main className="flex-1">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
          <JewelleryLoader
            variant="section"
            eyebrow="Aarki Showcase"
            title="Preparing Jewellery Details"
            subtitle="Loading high-resolution views, artisan dimensions, plating specs, and availability..."
            progressLabel="Polishing Showcase"
          />
        </div>
      </main>
      <div className="hidden lg:block">
        <StorefrontFooter />
      </div>
    </div>
  )
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string; productSlug: string }>
}) {
  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      <ProductDetailLoader params={params} />
    </Suspense>
  )
}
