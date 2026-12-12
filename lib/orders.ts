import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'
import type {
  OrderLineItem,
  OrderStatus,
  PlacedOrder,
} from '@/app/components/orders-provider'
import { query } from './db'
import { getSupabaseConfig } from './supabase/config'
import { isMissingTableError, isPostgresReady } from './supabase/db-helpers'
import { createSupabaseServerClient } from './supabase/server'

type OrderRow = {
  id: string | number
  order_number: string
  customer_name: string
  customer_email: string | null
  phone: string
  pincode: string
  address: string
  payment_method: string
  status: OrderStatus
  subtotal: string | number
  shipping_fee: string | number
  total_savings: string | number
  total: string | number
  item_count: number
  created_at: string | Date
}

type OrderItemRow = {
  order_id: string | number
  product_id: string | number | null
  product_slug: string
  category_slug: string
  category_name: string
  sku: string
  name: string
  finish: string
  swatch: string
  image_url: string | null
  unit_price: string | number
  unit_mrp: string | number | null
  quantity: number
}

export type OrderDbResult<T> =
  | { ok: true; data: T }
  | { ok: false; schemaMissing?: boolean; error: string }

function mapOrderRows(orders: OrderRow[], items: OrderItemRow[]): PlacedOrder[] {
  const byOrderId = new Map<string, OrderLineItem[]>()

  for (const row of items) {
    const key = String(row.order_id)
    const list = byOrderId.get(key) ?? []
    list.push({
      id: row.product_id !== null ? String(row.product_id) : row.sku,
      slug: row.product_slug,
      categorySlug: row.category_slug,
      categoryName: row.category_name,
      sku: row.sku,
      name: row.name,
      finish: row.finish,
      swatch: row.swatch || '#C59B4F',
      imageUrl: row.image_url,
      price: Number(row.unit_price),
      mrp: row.unit_mrp !== null ? Number(row.unit_mrp) : null,
      quantity: row.quantity,
    })
    byOrderId.set(key, list)
  }

  return orders.map((order) => ({
    orderNumber: order.order_number,
    placedAt:
      order.created_at instanceof Date
        ? order.created_at.getTime()
        : new Date(order.created_at).getTime(),
    status: order.status,
    customerName: order.customer_name,
    customerEmail: order.customer_email,
    phone: order.phone,
    pincode: String(order.pincode).trim(),
    address: order.address,
    paymentMethod: order.payment_method,
    subtotal: Number(order.subtotal),
    shippingFee: Number(order.shipping_fee),
    totalSavings: Number(order.total_savings),
    total: Number(order.total),
    itemCount: order.item_count,
    items: byOrderId.get(String(order.id)) ?? [],
  }))
}

/** Verifies a Razorpay checkout payment signature using HMAC SHA-256. */
export function verifyRazorpaySignature(params: {
  orderId: string
  paymentId: string
  signature: string
}): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET?.trim()
  if (!secret) return false

  const expected = createHmac('sha256', secret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest('hex')

  const expectedBuf = Buffer.from(expected, 'utf8')
  const receivedBuf = Buffer.from(params.signature.trim(), 'utf8')
  return (
    expectedBuf.length === receivedBuf.length &&
    timingSafeEqual(expectedBuf, receivedBuf)
  )
}

/** Lists orders belonging to an authenticated user. */
export async function listUserOrders(
  userId: string
): Promise<OrderDbResult<PlacedOrder[]>> {
  if (isPostgresReady()) {
    try {
      const ordersRes = await query<OrderRow>(
        `SELECT
           id, order_number, customer_name, customer_email, phone, pincode,
           address, payment_method, status, subtotal, shipping_fee,
           total_savings, total, item_count, created_at
         FROM public.orders
         WHERE user_id = $1
         ORDER BY created_at DESC`,
        [userId]
      )
      if (ordersRes.rows.length === 0) {
        return { ok: true, data: [] }
      }

      const orderIds = ordersRes.rows.map((r) => Number(r.id))
      const itemsRes = await query<OrderItemRow>(
        `SELECT
           order_id, product_id, product_slug, category_slug, category_name,
           sku, name, finish, swatch, image_url, unit_price, unit_mrp, quantity
         FROM public.order_items
         WHERE order_id = ANY($1::bigint[])
         ORDER BY id ASC`,
        [orderIds]
      )
      return { ok: true, data: mapOrderRows(ordersRes.rows, itemsRes.rows) }
    } catch (error) {
      if (isMissingTableError(error, 'orders')) {
        return {
          ok: false,
          schemaMissing: true,
          error: 'orders table has not been initialized yet.',
        }
      }
      return { ok: false, error: 'Failed to load orders.' }
    }
  }

  if (getSupabaseConfig()) {
    try {
      const supabase = await createSupabaseServerClient()
      const { data: ordersData, error: ordersError } = await supabase
        .from('orders')
        .select(
          'id, order_number, customer_name, customer_email, phone, pincode, address, payment_method, status, subtotal, shipping_fee, total_savings, total, item_count, created_at'
        )
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (ordersError) {
        if (isMissingTableError(ordersError, 'orders')) {
          return {
            ok: false,
            schemaMissing: true,
            error: 'orders table has not been initialized yet.',
          }
        }
        return { ok: false, error: ordersError.message }
      }

      const orders = (ordersData ?? []) as OrderRow[]
      if (orders.length === 0) return { ok: true, data: [] }

      const { data: itemsData, error: itemsError } = await supabase
        .from('order_items')
        .select(
          'order_id, product_id, product_slug, category_slug, category_name, sku, name, finish, swatch, image_url, unit_price, unit_mrp, quantity'
        )
        .in(
          'order_id',
          orders.map((o) => o.id)
        )
        .order('id', { ascending: true })

      if (itemsError) {
        return { ok: false, error: itemsError.message }
      }

      return {
        ok: true,
        data: mapOrderRows(orders, (itemsData ?? []) as OrderItemRow[]),
      }
    } catch {
      return { ok: false, error: 'Failed to load orders.' }
    }
  }

  return {
    ok: false,
    schemaMissing: true,
    error: 'Database is not configured.',
  }
}

export type PlaceOrderPayload = {
  customerName: string
  customerEmail: string | null
  phone: string
  pincode: string
  address: string
  paymentMethod: string
  paymentStatus: 'Pending' | 'Paid'
  razorpayOrderId: string | null
  razorpayPaymentId: string | null
  items: Array<{
    productId: string
    quantity: number
    swatch?: string
  }>
}

/** Places a storefront order atomically and deducts product stock in PostgreSQL/Supabase. */
export async function placeDatabaseOrder(
  userId: string | null,
  payload: PlaceOrderPayload
): Promise<
  OrderDbResult<{
    orderNumber: string
    subtotal: number
    shippingFee: number
    totalSavings: number
    total: number
    itemCount: number
    placedAt: number
  }>
> {
  const numericItems = payload.items.filter((item) =>
    /^\d+$/.test(item.productId)
  )
  if (numericItems.length === 0) {
    return {
      ok: false,
      schemaMissing: true,
      error: 'Catalog items are using static fallback IDs.',
    }
  }

  if (getSupabaseConfig()) {
    try {
      const supabase = await createSupabaseServerClient()
      const { data, error } = await supabase.rpc('place_storefront_order', {
        p_customer_name: payload.customerName,
        p_customer_email: payload.customerEmail,
        p_phone: payload.phone,
        p_pincode: payload.pincode,
        p_address: payload.address,
        p_payment_method: payload.paymentMethod,
        p_payment_status: payload.paymentStatus,
        p_razorpay_order_id: payload.razorpayOrderId,
        p_razorpay_payment_id: payload.razorpayPaymentId,
        p_items: numericItems.map((i) => ({
          productId: Number(i.productId),
          quantity: i.quantity,
          swatch: i.swatch ?? '#C59B4F',
        })),
      })

      if (error) {
        if (isMissingTableError(error, 'place_storefront_order')) {
          return {
            ok: false,
            schemaMissing: true,
            error: 'Order database functions have not been initialized yet.',
          }
        }
        return { ok: false, error: error.message }
      }

      const row = Array.isArray(data) ? data[0] : data
      if (!row) {
        return { ok: false, error: 'Order confirmation was not returned.' }
      }

      return {
        ok: true,
        data: {
          orderNumber: String(row.order_number),
          subtotal: Number(row.subtotal),
          shippingFee: Number(row.shipping_fee),
          totalSavings: Number(row.total_savings),
          total: Number(row.total),
          itemCount: Number(row.item_count),
          placedAt: new Date(row.created_at).getTime(),
        },
      }
    } catch {
      return { ok: false, error: 'Unable to reach order service.' }
    }
  }

  if (isPostgresReady() && userId) {
    return {
      ok: false,
      schemaMissing: true,
      error: 'Supabase RPC is required for stock deduction.',
    }
  }

  return {
    ok: false,
    schemaMissing: true,
    error: 'Database is not configured.',
  }
}

/** Cancels a user's order and restores product stock cleanly. */
export async function cancelDatabaseOrder(
  orderNumber: string
): Promise<OrderDbResult<boolean>> {
  if (getSupabaseConfig()) {
    try {
      const supabase = await createSupabaseServerClient()
      const { data, error } = await supabase.rpc('cancel_storefront_order', {
        p_order_number: orderNumber,
      })
      if (error) {
        if (isMissingTableError(error, 'cancel_storefront_order')) {
          return {
            ok: false,
            schemaMissing: true,
            error: 'Order cancellation RPC is not initialized.',
          }
        }
        return { ok: false, error: error.message }
      }
      return { ok: true, data: Boolean(data) }
    } catch {
      return { ok: false, error: 'Failed to cancel order.' }
    }
  }

  return {
    ok: false,
    schemaMissing: true,
    error: 'Database is not configured.',
  }
}
