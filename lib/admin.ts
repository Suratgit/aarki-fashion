import 'server-only'
import { NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { OrderLineItem, OrderStatus } from '@/app/components/orders-provider'
import {
  slugifyText,
  type AdminCategoryRecord,
  type AdminDashboardData,
  type AdminInquiryRecord,
  type AdminOrderRecord,
  type AdminPaymentStatus,
  type AdminProductImage,
  type AdminProductRecord,
  type AdminSlideRecord,
  type AdminSubscriberRecord,
} from '@/app/data/admin-types'
import { getCurrentUser, type AuthUser } from './auth'
import { getSupabaseConfig } from './supabase/config'
import { NO_STORE_HEADERS } from './supabase/db-helpers'
import { createSupabaseServerClient } from './supabase/server'

export function slugifyValue(input: string): string {
  return slugifyText(input)
}

export type AdminSessionResult =
  | { status: 'unconfigured' }
  | { status: 'unauthenticated' }
  | { status: 'schema_missing'; user: AuthUser }
  | { status: 'forbidden'; user: AuthUser }
  | {
      status: 'authorized'
      user: AuthUser
      supabase: SupabaseClient
    }

function isMissingAdminColumn(error: { code?: string; message?: string }): boolean {
  const msg = error.message ?? ''
  return (
    error.code === '42703' ||
    error.code === 'PGRST204' ||
    msg.includes('is_admin') ||
    msg.includes('profiles')
  )
}

/** Verifies the signed-in Supabase user and checks admin privileges (`profiles.is_admin`). */
export async function getAdminSession(): Promise<AdminSessionResult> {
  if (!getSupabaseConfig()) {
    return { status: 'unconfigured' }
  }

  const user = await getCurrentUser()
  if (!user) {
    return { status: 'unauthenticated' }
  }

  const supabase = await createSupabaseServerClient()
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .maybeSingle()

  if (error) {
    if (isMissingAdminColumn(error)) {
      return { status: 'schema_missing', user }
    }
    return { status: 'forbidden', user }
  }

  const hasAdminFlag = Boolean(
    (profile as { is_admin?: boolean } | null)?.is_admin
  )

  if (!hasAdminFlag) {
    return { status: 'forbidden', user }
  }

  return { status: 'authorized', user, supabase }
}

/** Ensures an API route caller is an authenticated admin, or returns an HTTP error response. */
export async function requireAdminApi(): Promise<
  | { ok: true; user: AuthUser; supabase: SupabaseClient }
  | { ok: false; response: NextResponse }
> {
  const session = await getAdminSession()
  if (session.status === 'authorized') {
    return { ok: true, user: session.user, supabase: session.supabase }
  }
  if (session.status === 'unauthenticated' || session.status === 'unconfigured') {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Please sign in with an admin account.' },
        { status: 401, headers: NO_STORE_HEADERS }
      ),
    }
  }
  if (session.status === 'schema_missing') {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Run db/admin-setup.sql in Supabase SQL Editor first.' },
        { status: 503, headers: NO_STORE_HEADERS }
      ),
    }
  }
  return {
    ok: false,
    response: NextResponse.json(
      { error: 'Admin permission is required for this action.' },
      { status: 403, headers: NO_STORE_HEADERS }
    ),
  }
}

/** Loads complete admin store overview across orders, catalog, slides, and inquiries. */
export async function loadAdminDashboardData(
  supabase: SupabaseClient
): Promise<AdminDashboardData> {
  const warnings: string[] = []

  const [
    ordersRes,
    orderItemsRes,
    productsRes,
    productImagesRes,
    categoriesRes,
    slidesRes,
    inquiriesRes,
    subscribersRes,
  ] = await Promise.all([
    supabase
      .from('orders')
      .select(
        'id, order_number, customer_name, customer_email, phone, pincode, address, payment_method, payment_status, razorpay_order_id, razorpay_payment_id, status, subtotal, shipping_fee, total_savings, total, item_count, created_at'
      )
      .order('created_at', { ascending: false })
      .limit(250),
    supabase
      .from('order_items')
      .select(
        'order_id, product_id, product_slug, category_slug, category_name, sku, name, finish, swatch, image_url, unit_price, unit_mrp, quantity'
      )
      .order('id', { ascending: true }),
    supabase
      .from('products')
      .select(
        'id, category_id, sku, name, slug, description, material, finish, stone_type, color, dimensions, weight_grams, package_contents, care_instructions, selling_price, mrp, stock_quantity, is_featured, is_active, created_at, new_arrival_at'
      )
      .order('created_at', { ascending: false }),
    supabase
      .from('product_images')
      .select('id, product_id, image_url, alt_text, sort_order, is_primary')
      .order('is_primary', { ascending: false })
      .order('sort_order', { ascending: true })
      .order('id', { ascending: true }),
    supabase
      .from('categories')
      .select('id, name, slug, image_url, sort_order, is_active')
      .order('sort_order', { ascending: true })
      .order('id', { ascending: true }),
    supabase
      .from('homepage_slides')
      .select(
        'id, eyebrow, title, description, primary_button_label, primary_button_url, secondary_button_label, secondary_button_url, image_url, mobile_image_url, image_alt, background_color, sort_order, is_active'
      )
      .order('sort_order', { ascending: true })
      .order('id', { ascending: true }),
    supabase
      .from('contact_inquiries')
      .select('id, inquiry_ref, full_name, email, phone, topic, message, created_at')
      .order('created_at', { ascending: false })
      .limit(200),
    supabase
      .from('newsletter_subscribers')
      .select('id, email, created_at')
      .order('created_at', { ascending: false })
      .limit(250),
  ])

  if (ordersRes.error) warnings.push(`Orders: ${ordersRes.error.message}`)
  if (productsRes.error) warnings.push(`Products: ${productsRes.error.message}`)
  if (categoriesRes.error) {
    warnings.push(`Categories: ${categoriesRes.error.message}`)
  }
  if (slidesRes.error) warnings.push(`Slides: ${slidesRes.error.message}`)
  if (inquiriesRes.error) {
    warnings.push(`Contact inquiries: ${inquiriesRes.error.message}`)
  }
  if (subscribersRes.error) {
    warnings.push(`Subscribers: ${subscribersRes.error.message}`)
  }

  const itemsByOrderId = new Map<number, OrderLineItem[]>()
  for (const row of (orderItemsRes.data ?? []) as Array<{
    order_id: number
    product_id: number | null
    product_slug: string
    category_slug: string
    category_name: string
    sku: string
    name: string
    finish: string
    swatch: string
    image_url: string | null
    unit_price: number | string
    unit_mrp: number | string | null
    quantity: number
  }>) {
    const list = itemsByOrderId.get(Number(row.order_id)) ?? []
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
    itemsByOrderId.set(Number(row.order_id), list)
  }

  const orders: AdminOrderRecord[] = ((ordersRes.data ?? []) as Array<{
    id: number
    order_number: string
    customer_name: string
    customer_email: string | null
    phone: string
    pincode: string
    address: string
    payment_method: string
    payment_status: AdminPaymentStatus
    razorpay_order_id: string | null
    razorpay_payment_id: string | null
    status: OrderStatus
    subtotal: number | string
    shipping_fee: number | string
    total_savings: number | string
    total: number | string
    item_count: number
    created_at: string
  }>).map((row) => ({
    id: Number(row.id),
    orderNumber: row.order_number,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    phone: row.phone,
    pincode: String(row.pincode).trim(),
    address: row.address,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    razorpayOrderId: row.razorpay_order_id,
    razorpayPaymentId: row.razorpay_payment_id,
    status: row.status,
    subtotal: Number(row.subtotal),
    shippingFee: Number(row.shipping_fee),
    totalSavings: Number(row.total_savings),
    total: Number(row.total),
    itemCount: row.item_count,
    createdAt: row.created_at,
    items: itemsByOrderId.get(Number(row.id)) ?? [],
  }))

  const imagesByProductId = new Map<number, AdminProductImage[]>()
  for (const img of (productImagesRes.data ?? []) as Array<{
    id: number
    product_id: number
    image_url: string
    alt_text: string | null
    sort_order: number
    is_primary: boolean
  }>) {
    const list = imagesByProductId.get(Number(img.product_id)) ?? []
    list.push({
      id: Number(img.id),
      imageUrl: img.image_url,
      altText: img.alt_text,
      sortOrder: img.sort_order ?? 0,
      isPrimary: Boolean(img.is_primary),
    })
    imagesByProductId.set(Number(img.product_id), list)
  }

  const products: AdminProductRecord[] = ((productsRes.data ?? []) as Array<{
    id: number
    category_id: number
    sku: string
    name: string
    slug: string
    description: string | null
    material: string | null
    finish: string | null
    stone_type: string | null
    color: string | null
    dimensions: string | null
    weight_grams: number | string | null
    package_contents: string | null
    care_instructions: string | null
    selling_price: number | string
    mrp: number | string | null
    stock_quantity: number
    is_featured: boolean
    is_active: boolean
    created_at: string
    new_arrival_at: string | null
  }>).map((row) => ({
    id: Number(row.id),
    categoryId: Number(row.category_id),
    sku: row.sku,
    name: row.name,
    slug: row.slug,
    description: row.description,
    material: row.material,
    finish: row.finish,
    stoneType: row.stone_type,
    color: row.color,
    dimensions: row.dimensions,
    weightGrams:
      row.weight_grams !== null && row.weight_grams !== undefined
        ? Number(row.weight_grams)
        : null,
    packageContents: row.package_contents,
    careInstructions: row.care_instructions,
    sellingPrice: Number(row.selling_price),
    mrp: row.mrp !== null && row.mrp !== undefined ? Number(row.mrp) : null,
    stockQuantity: row.stock_quantity,
    isFeatured: Boolean(row.is_featured),
    isActive: Boolean(row.is_active),
    isNewArrival: Boolean(row.new_arrival_at),
    createdAt: row.created_at,
    images: imagesByProductId.get(Number(row.id)) ?? [],
  }))

  const categories: AdminCategoryRecord[] = ((categoriesRes.data ?? []) as Array<{
    id: number
    name: string
    slug: string
    image_url: string | null
    sort_order: number
    is_active: boolean
  }>).map((row) => ({
    id: Number(row.id),
    name: row.name,
    slug: row.slug,
    imageUrl: row.image_url,
    sortOrder: row.sort_order ?? 0,
    isActive: Boolean(row.is_active),
  }))

  const slides: AdminSlideRecord[] = ((slidesRes.data ?? []) as Array<{
    id: number
    eyebrow: string | null
    title: string
    description: string | null
    primary_button_label: string
    primary_button_url: string
    secondary_button_label: string | null
    secondary_button_url: string | null
    image_url: string | null
    mobile_image_url: string | null
    image_alt: string | null
    background_color: string
    sort_order: number
    is_active: boolean
  }>).map((row) => ({
    id: Number(row.id),
    eyebrow: row.eyebrow,
    title: row.title,
    description: row.description,
    primaryButtonLabel: row.primary_button_label,
    primaryButtonUrl: row.primary_button_url,
    secondaryButtonLabel: row.secondary_button_label,
    secondaryButtonUrl: row.secondary_button_url,
    imageUrl: row.image_url,
    mobileImageUrl: row.mobile_image_url,
    imageAlt: row.image_alt,
    backgroundColor: row.background_color || '#8B1E2B',
    sortOrder: row.sort_order ?? 0,
    isActive: Boolean(row.is_active),
  }))

  const inquiries: AdminInquiryRecord[] = ((inquiriesRes.data ?? []) as Array<{
    id: number
    inquiry_ref: string
    full_name: string
    email: string
    phone: string | null
    topic: string
    message: string
    created_at: string
  }>).map((row) => ({
    id: Number(row.id),
    inquiryRef: row.inquiry_ref,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    topic: row.topic,
    message: row.message,
    createdAt: row.created_at,
  }))

  const subscribers: AdminSubscriberRecord[] = ((
    subscribersRes.data ?? []
  ) as Array<{
    id: number
    email: string
    created_at: string
  }>).map((row) => ({
    id: Number(row.id),
    email: row.email,
    createdAt: row.created_at,
  }))

  return {
    orders,
    products,
    categories,
    slides,
    inquiries,
    subscribers,
    warnings,
  }
}
