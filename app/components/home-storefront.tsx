'use client'

import { useState } from 'react'
import {
  BESTSELLER_PRODUCTS,
  HERO_SLIDES,
  SHOP_CATEGORIES,
  type CategoryItem,
  type CollectionStyle,
  type HeroSlide,
  type ProductItem,
} from '@/app/data/storefront'
import { BoutiqueLocator } from './boutique-locator'
import { CategoryCollectionSections } from './category-collection-sections'
import { HomeHero } from './home-hero'
import { ProductShowcase } from './product-showcase'
import { StorefrontFooter } from './storefront-footer'
import { StorefrontHeader } from './storefront-header'
import { WeddingStoreSection } from './wedding-store-section'

type HomeStorefrontProps = {
  slides?: HeroSlide[]
  categories?: CategoryItem[]
  products?: ProductItem[]
}

/** Interactive luxury jewellery homepage powered by Supabase PostgreSQL data. */
export function HomeStorefront({
  slides = HERO_SLIDES,
  categories = SHOP_CATEGORIES,
  products = BESTSELLER_PRODUCTS,
}: HomeStorefrontProps) {
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>('all')
  const [selectedCollection, setSelectedCollection] = useState<
    'All' | CollectionStyle
  >('All')
  const [wishlistedIds, setWishlistedIds] = useState<string[]>([])
  const [bagQuantities, setBagQuantities] = useState<Record<string, number>>({})

  const handleToggleWishlist = (id: string) => {
    setWishlistedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const handleAddToBag = (id: string) => {
    setBagQuantities((prev) => ({
      ...prev,
      [id]: (prev[id] ?? 0) + 1,
    }))
  }

  const totalBagCount = Object.values(bagQuantities).reduce(
    (sum, qty) => sum + qty,
    0
  )

  return (
    <div className="flex min-h-full flex-1 flex-col bg-[#FAF7F2] text-[#1C1917]">
      <StorefrontHeader
        wishlistCount={wishlistedIds.length}
        bagCount={totalBagCount}
        activeRoute="home"
      />

      <main className="flex-1">
        <HomeHero slides={slides} />
        <CategoryCollectionSections
          categories={categories}
          selectedCategorySlug={selectedCategorySlug}
          onSelectCategory={(slug) => {
            setSelectedCategorySlug(slug)
            setSelectedCollection('All')
          }}
          onSelectCollection={(col) => {
            setSelectedCollection(col)
            setSelectedCategorySlug('all')
          }}
        />
        <WeddingStoreSection />
        <ProductShowcase
          products={products}
          categories={categories}
          selectedCategorySlug={selectedCategorySlug}
          onSelectCategory={setSelectedCategorySlug}
          selectedCollection={selectedCollection}
          onSelectCollection={setSelectedCollection}
          wishlistedIds={wishlistedIds}
          onToggleWishlist={handleToggleWishlist}
          bagQuantities={bagQuantities}
          onAddToBag={handleAddToBag}
        />
        <BoutiqueLocator />
      </main>

      <StorefrontFooter />
    </div>
  )
}
