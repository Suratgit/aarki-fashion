'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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
import { BagDrawer } from './bag-drawer'

export const FREE_SHIPPING_THRESHOLD = 499
export const STANDARD_SHIPPING_FEE = 49

const EMPTY_BAG: BagItem[] = []

export type BagItem = {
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
  quantity: number
}

type AddItemOptions = {
  openDrawer?: boolean
}

type BagContextValue = {
  items: BagItem[]
  bagQuantities: Record<string, number>
  totalBagCount: number
  subtotal: number
  totalMrp: number
  totalSavings: number
  shippingFee: number
  estimatedTotal: number
  amountToFreeShipping: number
  freeShippingUnlocked: boolean
  isBagOpen: boolean
  lastAddedId: string | null
  openBag: () => void
  closeBag: () => void
  addItem: (
    product: ProductItem,
    quantity?: number,
    options?: AddItemOptions
  ) => void
  updateQuantity: (id: string, quantity: number) => void
  removeItem: (id: string) => void
  clearBag: () => void
}

const BagContext = createContext<BagContextValue | null>(null)

function isValidBagItem(value: unknown): value is BagItem {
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
    typeof record.quantity === 'number' &&
    Number.isInteger(record.quantity) &&
    record.quantity > 0
  )
}

const bagStore = createLocalArrayStore<BagItem>(
  'aarki-shopping-bag-v1',
  'aarki-shopping-bag-changed',
  isValidBagItem
)

/** Provides persistent shopping bag state across all storefront routes. */
export function BagProvider({ children }: { children: ReactNode }) {
  const { user } = useAuthUser()
  const items = useSyncExternalStore(
    bagStore.subscribe,
    bagStore.getSnapshot,
    bagStore.getServerSnapshot
  )
  const [isBagOpen, setIsBagOpen] = useState(false)
  const [lastAddedId, setLastAddedId] = useState<string | null>(null)
  const addedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) {
        clearTimeout(addedTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!user) return
    let active = true
    const controller = new AbortController()

    void loadAndMergeCloudCollection<BagItem>(
      '/api/bag',
      bagStore.getSnapshot(),
      (local, remote) => {
        const merged = new Map<string, BagItem>()
        for (const item of remote) {
          if (isValidBagItem(item)) merged.set(item.id, item)
        }
        for (const item of local) {
          const existing = merged.get(item.id)
          if (existing) {
            const maxQty = Math.max(1, item.stockQuantity || existing.stockQuantity)
            merged.set(item.id, {
              ...item,
              quantity: Math.min(maxQty, Math.max(existing.quantity, item.quantity)),
            })
          } else {
            merged.set(item.id, item)
          }
        }
        return Array.from(merged.values())
      },
      controller.signal
    ).then((res) => {
      if (active && res?.storage === 'database') {
        bagStore.writeItems(res.items)
      }
    })

    return () => {
      active = false
      controller.abort()
    }
  }, [user])

  const commitBagItems = useCallback(
    (nextItems: BagItem[]) => {
      bagStore.writeItems(nextItems)
      if (user) {
        void pushCloudCollection('/api/bag', nextItems)
      }
    },
    [user]
  )

  const openBag = useCallback(() => setIsBagOpen(true), [])
  const closeBag = useCallback(() => setIsBagOpen(false), [])

  const addItem = useCallback(
    (product: ProductItem, quantity = 1, options?: AddItemOptions) => {
      if (product.stockQuantity <= 0 || quantity <= 0) return

      const prev = bagStore.getSnapshot()
      const existingIndex = prev.findIndex((item) => item.id === product.id)
      const primaryImage =
        product.images.find((img) => img.isPrimary)?.imageUrl ??
        product.images[0]?.imageUrl ??
        null

      let nextItems: BagItem[]
      if (existingIndex >= 0) {
        const existing = prev[existingIndex]
        const nextQty = Math.min(
          Math.max(1, product.stockQuantity),
          existing.quantity + Math.max(1, Math.floor(quantity))
        )
        nextItems = [...prev]
        nextItems[existingIndex] = {
          ...existing,
          price: product.price,
          mrp: product.mrp,
          stockQuantity: product.stockQuantity,
          imageUrl: primaryImage ?? existing.imageUrl,
          quantity: nextQty,
        }
      } else {
        const clampedQty = Math.min(
          Math.max(1, product.stockQuantity),
          Math.max(1, Math.floor(quantity))
        )
        nextItems = [
          ...prev,
          {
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
            quantity: clampedQty,
          },
        ]
      }

      commitBagItems(nextItems)

      setLastAddedId(product.id)
      if (addedTimerRef.current) {
        clearTimeout(addedTimerRef.current)
      }
      addedTimerRef.current = setTimeout(() => {
        setLastAddedId(null)
      }, 2200)

      if (options?.openDrawer !== false) {
        setIsBagOpen(true)
      }
    },
    [commitBagItems]
  )

  const updateQuantity = useCallback(
    (id: string, quantity: number) => {
      const prev = bagStore.getSnapshot()
      const nextItems =
        quantity <= 0
          ? prev.filter((item) => item.id !== id)
          : prev.map((item) => {
              if (item.id !== id) return item
              const maxQty = Math.max(1, item.stockQuantity || quantity)
              return {
                ...item,
                quantity: Math.min(maxQty, Math.floor(quantity)),
              }
            })
      commitBagItems(nextItems)
    },
    [commitBagItems]
  )

  const removeItem = useCallback(
    (id: string) => {
      const prev = bagStore.getSnapshot()
      commitBagItems(prev.filter((item) => item.id !== id))
    },
    [commitBagItems]
  )

  const clearBag = useCallback(() => {
    commitBagItems(EMPTY_BAG)
  }, [commitBagItems])

  const bagQuantities = useMemo(() => {
    const map: Record<string, number> = {}
    for (const item of items) {
      map[item.id] = item.quantity
    }
    return map
  }, [items])

  const {
    totalBagCount,
    subtotal,
    totalMrp,
    totalSavings,
    freeShippingUnlocked,
    amountToFreeShipping,
    shippingFee,
    estimatedTotal,
  } = useMemo(() => {
    let count = 0
    let sub = 0
    let mrpSum = 0

    for (const item of items) {
      count += item.quantity
      sub += item.price * item.quantity
      const unitMrp =
        item.mrp !== null && item.mrp > item.price ? item.mrp : item.price
      mrpSum += unitMrp * item.quantity
    }

    const savings = Math.max(0, mrpSum - sub)
    const unlocked = sub >= FREE_SHIPPING_THRESHOLD
    const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - sub)
    const shipping = count === 0 || unlocked ? 0 : STANDARD_SHIPPING_FEE

    return {
      totalBagCount: count,
      subtotal: sub,
      totalMrp: mrpSum,
      totalSavings: savings,
      freeShippingUnlocked: unlocked,
      amountToFreeShipping: remaining,
      shippingFee: shipping,
      estimatedTotal: sub + shipping,
    }
  }, [items])

  const value = useMemo<BagContextValue>(
    () => ({
      items,
      bagQuantities,
      totalBagCount,
      subtotal,
      totalMrp,
      totalSavings,
      shippingFee,
      estimatedTotal,
      amountToFreeShipping,
      freeShippingUnlocked,
      isBagOpen,
      lastAddedId,
      openBag,
      closeBag,
      addItem,
      updateQuantity,
      removeItem,
      clearBag,
    }),
    [
      items,
      bagQuantities,
      totalBagCount,
      subtotal,
      totalMrp,
      totalSavings,
      shippingFee,
      estimatedTotal,
      amountToFreeShipping,
      freeShippingUnlocked,
      isBagOpen,
      lastAddedId,
      openBag,
      closeBag,
      addItem,
      updateQuantity,
      removeItem,
      clearBag,
    ]
  )

  return (
    <BagContext.Provider value={value}>
      {children}
      <BagDrawer />
    </BagContext.Provider>
  )
}

/** Reads shared shopping bag state and actions. */
export function useBag(): BagContextValue {
  const ctx = useContext(BagContext)
  if (!ctx) {
    throw new Error('useBag must be used inside BagProvider')
  }
  return ctx
}
