'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import type { ProductItem } from '@/app/data/storefront'
import {
  createLocalArrayStore,
  loadAndMergeCloudCollection,
  pushCloudCollection,
} from '@/app/hooks/create-local-array-store'
import { useAuthUser } from '@/app/hooks/use-auth-user'
import { WishlistDrawer } from './wishlist-drawer'

export type WishlistItem = {
  id: string
  slug: string
  categorySlug: string
  categoryName: string
  sku: string
  name: string
  finish: string
  price: number
  mrp: number | null
  stockQuantity: number
  imageUrl: string | null
  swatch: string
  addedAt: number
}

type WishlistContextValue = {
  items: WishlistItem[]
  wishlistedIds: string[]
  wishlistCount: number
  isWishlistOpen: boolean
  isWishlisted: (id: string) => boolean
  openWishlist: () => void
  closeWishlist: () => void
  toggleWishlist: (product: ProductItem) => boolean
  removeWishlistItem: (id: string) => void
  clearWishlist: () => void
}

const WishlistContext = createContext<WishlistContextValue | null>(null)

function isValidWishlistItem(value: unknown): value is WishlistItem {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return (
    typeof record.id === 'string' &&
    typeof record.slug === 'string' &&
    typeof record.categorySlug === 'string' &&
    typeof record.categoryName === 'string' &&
    typeof record.sku === 'string' &&
    typeof record.name === 'string' &&
    typeof record.finish === 'string' &&
    typeof record.swatch === 'string' &&
    typeof record.price === 'number' &&
    Number.isFinite(record.price) &&
    (record.mrp === null ||
      (typeof record.mrp === 'number' && Number.isFinite(record.mrp))) &&
    (record.imageUrl === null || typeof record.imageUrl === 'string') &&
    typeof record.stockQuantity === 'number' &&
    Number.isFinite(record.stockQuantity) &&
    typeof record.addedAt === 'number' &&
    Number.isFinite(record.addedAt)
  )
}

const wishlistStore = createLocalArrayStore<WishlistItem>(
  'aarki-wishlist-v1',
  'aarki-wishlist-changed',
  isValidWishlistItem
)

/** Converts a saved wishlist snapshot back into a minimal `ProductItem` for Bag operations. */
export function wishlistItemToProduct(item: WishlistItem): ProductItem {
  return {
    id: item.id,
    categoryId: null,
    categorySlug: item.categorySlug,
    categoryName: item.categoryName,
    sku: item.sku,
    name: item.name,
    slug: item.slug,
    description: null,
    material: null,
    finish: item.finish,
    stoneType: null,
    color: null,
    dimensions: null,
    weightGrams: null,
    packageContents: null,
    careInstructions: null,
    price: item.price,
    mrp: item.mrp,
    stockQuantity: item.stockQuantity,
    isFeatured: false,
    isNewArrival: false,
    createdAt: '',
    collection: 'Boutique',
    swatch: item.swatch,
    images: item.imageUrl
      ? [
          {
            id: `wishlist-${item.id}`,
            imageUrl: item.imageUrl,
            altText: item.name,
            sortOrder: 0,
            isPrimary: true,
          },
        ]
      : [],
  }
}

/** Provides persistent wishlist state across all storefront routes. */
export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAuthUser()
  const items = useSyncExternalStore(
    wishlistStore.subscribe,
    wishlistStore.getSnapshot,
    wishlistStore.getServerSnapshot
  )
  const [isWishlistOpen, setIsWishlistOpen] = useState(false)

  useEffect(() => {
    if (!user) return
    let active = true
    const controller = new AbortController()

    void loadAndMergeCloudCollection<WishlistItem>(
      '/api/wishlist',
      wishlistStore.getSnapshot(),
      (local, remote) => {
        const merged = new Map<string, WishlistItem>()
        for (const item of remote) {
          if (isValidWishlistItem(item)) merged.set(item.id, item)
        }
        for (const item of local) {
          if (!merged.has(item.id)) {
            merged.set(item.id, item)
          }
        }
        return Array.from(merged.values()).sort((a, b) => b.addedAt - a.addedAt)
      },
      controller.signal
    ).then((res) => {
      if (active && res?.storage === 'database') {
        wishlistStore.writeItems(res.items)
      }
    })

    return () => {
      active = false
      controller.abort()
    }
  }, [user])

  const commitWishlistItems = useCallback(
    (nextItems: WishlistItem[]) => {
      wishlistStore.writeItems(nextItems)
      if (user) {
        void pushCloudCollection('/api/wishlist', nextItems)
      }
    },
    [user]
  )

  const openWishlist = useCallback(() => setIsWishlistOpen(true), [])
  const closeWishlist = useCallback(() => setIsWishlistOpen(false), [])

  const wishlistedIds = useMemo(() => items.map((item) => item.id), [items])

  const isWishlisted = useCallback(
    (id: string) => wishlistedIds.includes(id),
    [wishlistedIds]
  )

  const toggleWishlist = useCallback(
    (product: ProductItem) => {
      const prev = wishlistStore.getSnapshot()
      const exists = prev.some((item) => item.id === product.id)

      if (exists) {
        commitWishlistItems(prev.filter((item) => item.id !== product.id))
        return false
      }

      const primaryImage =
        product.images.find((img) => img.isPrimary)?.imageUrl ??
        product.images[0]?.imageUrl ??
        null

      const nextItem: WishlistItem = {
        id: product.id,
        slug: product.slug,
        categorySlug: product.categorySlug,
        categoryName: product.categoryName,
        sku: product.sku,
        name: product.name,
        finish: product.finish,
        price: product.price,
        mrp: product.mrp,
        stockQuantity: product.stockQuantity,
        imageUrl: primaryImage,
        swatch: product.swatch,
        addedAt: Date.now(),
      }

      commitWishlistItems([nextItem, ...prev])
      return true
    },
    [commitWishlistItems]
  )

  const removeWishlistItem = useCallback(
    (id: string) => {
      const prev = wishlistStore.getSnapshot()
      commitWishlistItems(prev.filter((item) => item.id !== id))
    },
    [commitWishlistItems]
  )

  const clearWishlist = useCallback(() => {
    commitWishlistItems([])
  }, [commitWishlistItems])

  const value = useMemo<WishlistContextValue>(
    () => ({
      items,
      wishlistedIds,
      wishlistCount: items.length,
      isWishlistOpen,
      isWishlisted,
      openWishlist,
      closeWishlist,
      toggleWishlist,
      removeWishlistItem,
      clearWishlist,
    }),
    [
      items,
      wishlistedIds,
      isWishlistOpen,
      isWishlisted,
      openWishlist,
      closeWishlist,
      toggleWishlist,
      removeWishlistItem,
      clearWishlist,
    ]
  )

  return (
    <WishlistContext.Provider value={value}>
      {children}
      <WishlistDrawer />
    </WishlistContext.Provider>
  )
}

/** Reads shared wishlist state and actions. */
export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext)
  if (!ctx) {
    throw new Error('useWishlist must be used inside WishlistProvider')
  }
  return ctx
}
