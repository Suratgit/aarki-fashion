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
import { createLocalArrayStore } from '@/app/hooks/create-local-array-store'
import { useAuthUser } from '@/app/hooks/use-auth-user'

export type OrderStatus =
  | 'Confirmed'
  | 'Preparing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled'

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

export type PlaceOrderInput = {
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
  razorpayOrderId?: string
  razorpayPaymentId?: string
  razorpaySignature?: string
}

export type PlaceOrderResult =
  | { ok: true; orderNumber: string; total: number }
  | { ok: false; error: string }

type OrdersContextValue = {
  orders: PlacedOrder[]
  orderCount: number
  storageMode: 'database' | 'local'
  addOrder: (order: PlacedOrder) => void
  placeOrder: (input: PlaceOrderInput) => Promise<PlaceOrderResult>
  cancelOrder: (orderNumber: string) => Promise<void>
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
      record.status === 'Shipped' ||
      record.status === 'Delivered' ||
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
  const [dbOrders, setDbOrders] = useState<PlacedOrder[]>([])
  const [storageMode, setStorageMode] = useState<'database' | 'local'>('local')

  const allLocalOrders = useSyncExternalStore(
    ordersStore.subscribe,
    ordersStore.getSnapshot,
    ordersStore.getServerSnapshot
  )

  useEffect(() => {
    if (!user) return
    let active = true
    const controller = new AbortController()

    fetch('/api/orders', { cache: 'no-store', signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) return null
        return (await res.json()) as {
          storage?: 'database' | 'local'
          orders?: PlacedOrder[]
        }
      })
      .then((payload) => {
        if (!active || !payload) return
        if (payload.storage === 'database') {
          setStorageMode('database')
          setDbOrders(payload.orders ?? [])
        } else {
          setStorageMode('local')
          setDbOrders([])
        }
      })
      .catch(() => {
        if (active) setStorageMode('local')
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [user])

  const effectiveMode: 'database' | 'local' =
    user && storageMode === 'database' ? 'database' : 'local'

  const orders = useMemo(() => {
    if (!user) return []
    if (effectiveMode === 'database') return dbOrders
    const email = user.email.trim().toLowerCase()
    return allLocalOrders.filter(
      (order) =>
        !order.customerEmail ||
        order.customerEmail.trim().toLowerCase() === email
    )
  }, [user, effectiveMode, dbOrders, allLocalOrders])

  const addOrder = useCallback((order: PlacedOrder) => {
    const prev = ordersStore.getSnapshot()
    ordersStore.writeItems([order, ...prev])
  }, [])

  const placeOrder = useCallback(
    async (input: PlaceOrderInput): Promise<PlaceOrderResult> => {
      try {
        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: input.customerName,
            phone: input.phone,
            pincode: input.pincode,
            address: input.address,
            paymentMethod: input.paymentMethod,
            razorpayOrderId: input.razorpayOrderId,
            razorpayPaymentId: input.razorpayPaymentId,
            razorpaySignature: input.razorpaySignature,
            items: input.items.map((item) => ({
              productId: item.id,
              quantity: item.quantity,
              swatch: item.swatch,
            })),
          }),
        })

        const payload = (await res.json()) as {
          storage?: 'database' | 'local'
          error?: string
          order?: {
            orderNumber: string
            subtotal: number
            shippingFee: number
            totalSavings: number
            total: number
            itemCount: number
            placedAt: number
          }
        }

        if (!res.ok) {
          return {
            ok: false,
            error: payload.error ?? 'Could not place order.',
          }
        }

        if (payload.storage === 'database' && payload.order) {
          const createdOrder: PlacedOrder = {
            orderNumber: payload.order.orderNumber,
            placedAt: payload.order.placedAt,
            status: 'Confirmed',
            customerName: input.customerName,
            customerEmail: input.customerEmail,
            phone: input.phone,
            pincode: input.pincode,
            address: input.address,
            paymentMethod: input.paymentMethod,
            subtotal: payload.order.subtotal,
            shippingFee: payload.order.shippingFee,
            totalSavings: payload.order.totalSavings,
            total: payload.order.total,
            itemCount: payload.order.itemCount,
            items: input.items,
          }
          if (user) {
            setStorageMode('database')
            setDbOrders((prev) => [createdOrder, ...prev])
          }
          return {
            ok: true,
            orderNumber: createdOrder.orderNumber,
            total: createdOrder.total,
          }
        }
      } catch {
        // Fall through cleanly to local fallback if offline.
      }

      const fallbackOrderNumber = `AF-${Date.now().toString().slice(-6)}`
      const localOrder: PlacedOrder = {
        orderNumber: fallbackOrderNumber,
        placedAt: Date.now(),
        status: 'Confirmed',
        customerName: input.customerName,
        customerEmail: input.customerEmail,
        phone: input.phone,
        pincode: input.pincode,
        address: input.address,
        paymentMethod: input.paymentMethod,
        subtotal: input.subtotal,
        shippingFee: input.shippingFee,
        totalSavings: input.totalSavings,
        total: input.total,
        itemCount: input.itemCount,
        items: input.items,
      }
      addOrder(localOrder)
      return {
        ok: true,
        orderNumber: localOrder.orderNumber,
        total: localOrder.total,
      }
    },
    [user, addOrder]
  )

  const cancelOrder = useCallback(
    async (orderNumber: string) => {
      if (effectiveMode === 'database') {
        try {
          const res = await fetch('/api/orders', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderNumber, action: 'cancel' }),
          })
          if (res.ok) {
            setDbOrders((prev) =>
              prev.map((order) =>
                order.orderNumber === orderNumber
                  ? { ...order, status: 'Cancelled' }
                  : order
              )
            )
            return
          }
        } catch {
          // Fallback to local update if needed.
        }
      }

      const prev = ordersStore.getSnapshot()
      ordersStore.writeItems(
        prev.map((order) =>
          order.orderNumber === orderNumber && order.status !== 'Cancelled'
            ? { ...order, status: 'Cancelled' }
            : order
        )
      )
    },
    [effectiveMode]
  )

  const clearOrders = useCallback(() => {
    ordersStore.writeItems([])
  }, [])

  const value = useMemo<OrdersContextValue>(
    () => ({
      orders,
      orderCount: orders.length,
      storageMode: effectiveMode,
      addOrder,
      placeOrder,
      cancelOrder,
      clearOrders,
    }),
    [orders, effectiveMode, addOrder, placeOrder, cancelOrder, clearOrders]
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
