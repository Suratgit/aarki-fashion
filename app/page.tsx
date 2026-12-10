import { Suspense } from 'react'
import type { Metadata } from 'next'
import { connection } from 'next/server'
import { getActiveCategories } from '@/lib/categories'
import { getActiveHomepageSlides } from '@/lib/homepage-slides'
import { getActiveProducts } from '@/lib/products'
import { HomeStorefront } from './components/home-storefront'
import {
  BESTSELLER_PRODUCTS,
  HERO_SLIDES,
  SHOP_CATEGORIES,
} from './data/storefront'

export const metadata: Metadata = {
  title: 'Aarki Fashions | Antique, Zircon, Kundan & 92.5 Silver',
  description:
    'Explore handcrafted Antique Kemp, Zircon, Kundan, and 92.5 Silver fashion jewellery for weddings and celebrations.',
}

async function DynamicHomeStorefront() {
  await connection()
  const categories = await getActiveCategories()
  const [slides, products] = await Promise.all([
    getActiveHomepageSlides(),
    getActiveProducts(categories),
  ])

  return (
    <HomeStorefront
      slides={slides}
      categories={categories}
      products={products}
    />
  )
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <HomeStorefront
          slides={HERO_SLIDES}
          categories={SHOP_CATEGORIES}
          products={BESTSELLER_PRODUCTS}
        />
      }
    >
      <DynamicHomeStorefront />
    </Suspense>
  )
}
