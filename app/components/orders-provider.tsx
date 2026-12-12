'use client'

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import type { ProductItem } from '@/app/data/storefront'
import { createLocalArrayStore } from '@/app/hooks/create-local-array-store'
import { useAuthUser } from '@/app/hooks/use-auth-user'

export type OrderStatus = 'Confirmed' | 'Preparing' | 'Cancelled'

export type OrderLineItem = {
  id: string
  slug: string
  categorySlug: string
  categoryName: string
  sku: string
  name: string
  finish: string
  price: number
  mrp: number | null
  imageUrl: string | null
  swatch: string
  quantity: number
}

export type PlacedOrder = {
  orderNumber: string
  placedAt: number
  status: OrderStatus
  customerName: string
  customerEmail: string | null
  phone: string
  pincode: string
  address: string
  paymentMethod: string
  subtotal: number
  shippingFee: number
  totalSavings: number
  total: number
  itemCount: number
  items: OrderLineItem[]
}

type OrdersContextValue = {
  orders: PlacedOrder[]
  orderCount: number
  addOrder: (order: PlacedOrder) => void
  cancelOrder: (orderNumber: string) => void
  clearOrders: () => void
}

const OrdersContext = createContext<OrdersContextValue | null>(null)

function isValidOrderLineItem(value: unknown): value is OrderLineItem {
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
    typeof record.quantity === 'number' &&
    Number.isInteger(record.quantity) &&
    record.quantity > 0
  )
}

function isValidPlacedOrder(value: unknown): value is PlacedOrder {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return (
    typeof record.orderNumber === 'string' &&
    typeof record.placedAt === 'number' &&
    Number.isFinite(record.placedAt) &&
    (record.status === 'Confirmed' ||
      record.status === 'Preparing' ||
      record.status === 'Cancelled') &&
    typeof record.customerName === 'string' &&
    (record.customerEmail === null ||
      typeof record.customerEmail === 'string') &&
    typeof record.phone === 'string' &&
    typeof record.pincode === 'string' &&
    typeof record.address === 'string' &&
    typeof record.paymentMethod === 'string' &&
    typeof record.subtotal === 'number' &&
    typeof record.shippingFee === 'number' &&
    typeof record.totalSavings === 'number' &&
    typeof record.total === 'number' &&
    typeof record.itemCount === 'number' &&
    Array.isArray(record.items) &&
    record.items.every(isValidOrderLineItem)
  )
}

const ordersStore = createLocalArrayStore<PlacedOrder>(
  'aarki-placed-orders-v1',
  'aarki-placed-orders-changed',
  isValidPlacedOrder
)

/** Converts a placed order line item into a `ProductItem` for easy reordering to Bag. */
export function orderLineToProduct(item: OrderLineItem): ProductItem {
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
    stockQuantity: 10,
    isFeatured: false,
    isNewArrival: false,
    createdAt: '',
    collection: 'Boutique',
    swatch: item.swatch,
    images: item.imageUrl
      ? [
          {
            id: `order-${item.id}`,
            imageUrl: item.imageUrl,
            altText: item.name,
            sortOrder: 0,
            isPrimary: true,
          },
        ]
      : [],
  }
}

/** Provides persistent placed orders history across all storefront routes. */
export function OrdersProvider({ children }: { children: ReactNode }) {
  const { user } = useAuthUser()
  const allOrders = useSyncExternalStore(
    ordersStore.subscribe,
    ordersStore.getSnapshot,
    ordersStore.getServerSnapshot
  )

  const orders = useMemo(() => {
    if (!user) return []
    const email = user.email.trim().toLowerCase()
    return allOrders.filter(
      (order) =>
        !order.customerEmail ||
        order.customerEmail.trim().toLowerCase() === email
    )
  }, [user, allOrders])

  const addOrder = useCallback((order: PlacedOrder) => {
    const prev = ordersStore.getSnapshot()
    ordersStore.writeItems([order, ...prev])
  }, [])

  const cancelOrder = useCallback((orderNumber: string) => {
    const prev = ordersStore.getSnapshot()
    ordersStore.writeItems(
      prev.map((order) =>
        order.orderNumber === orderNumber && order.status !== 'Cancelled'
          ? { ...order, status: 'Cancelled' }
          : order
      )
    )
  }, [])

  const clearOrders = useCallback(() => {
    ordersStore.writeItems([])
  }, [])

  const value = useMemo<OrdersContextValue>(
    () => ({
      orders,
      orderCount: orders.length,
      addOrder,
      cancelOrder,
      clearOrders,
    }),
    [orders, addOrder, cancelOrder, clearOrders]
  )

  return (
    <OrdersContext.Provider value={value}>{children}</OrdersContext.Provider>
  )
}

/** Reads placed orders history and actions. */
export function useOrders(): OrdersContextValue {
  const ctx = useContext(OrdersContext)
  if (!ctx) {
    throw new Error('useOrders must be used inside OrdersProvider')
  }
  return ctx
}
