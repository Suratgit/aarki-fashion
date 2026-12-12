'use client'

import { useState } from 'react'
import {
  BESTSELLER_PRODUCTS,
  SHOP_CATEGORIES,
  type CategoryItem,
  type CollectionStyle,
  type HeroSlide,
  type ProductItem,
} from '@/app/data/storefront'
import { useBag } from './bag-provider'
import { BoutiqueLocator } from './boutique-locator'
import { CategoryCollectionSections } from './category-collection-sections'
import { HomeHero } from './home-hero'
import { ProductShowcase } from './product-showcase'
import { StorefrontFooter } from './storefront-footer'
import { StorefrontHeader } from './storefront-header'
import { WeddingStoreSection } from './wedding-store-section'
import { useWishlist } from './wishlist-provider'

type HomeStorefrontProps = {
  slides?: HeroSlide[]
  categories?: CategoryItem[]
  products?: ProductItem[]
  isLoading?: boolean
}

/** Interactive luxury jewellery homepage powered by Supabase PostgreSQL data. */
export function HomeStorefront({
  slides = [],
  categories = SHOP_CATEGORIES,
  products = BESTSELLER_PRODUCTS,
  isLoading = false,
}: HomeStorefrontProps) {
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>('all')
  const [selectedCollection, setSelectedCollection] = useState<
    'All' | CollectionStyle
  >('All')
  const { wishlistedIds, wishlistCount, toggleWishlist } = useWishlist()
  const { bagQuantities, totalBagCount, addItem } = useBag()

  const handleToggleWishlist = (id: string) => {
    const target = products.find((item) => item.id === id)
    if (target) {
      toggleWishlist(target)
    }
  }

  const handleAddToBag = (id: string) => {
    const target = products.find((item) => item.id === id)
    if (target) {
      addItem(target, 1)
    }
  }

  return (
    <div className="flex min-h-full flex-1 flex-col bg-[#FAF7F2] text-[#1C1917]">
      <StorefrontHeader
        wishlistCount={wishlistCount}
        bagCount={totalBagCount}
        activeRoute="home"
      />

      <main className="flex-1">
        <HomeHero slides={slides} isLoading={isLoading} />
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
          isLoading={isLoading}
        />
        <BoutiqueLocator />
      </main>

      <StorefrontFooter />
    </div>
  )
}
