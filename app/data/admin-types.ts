import type { OrderLineItem, OrderStatus } from '@/app/components/orders-provider'

export const ADMIN_ORDER_STATUSES: OrderStatus[] = [
  'Confirmed',
  'Preparing',
  'Shipped',
  'Delivered',
  'Cancelled',
]

export const ADMIN_PAYMENT_STATUSES = [
  'Pending',
  'Paid',
  'Failed',
  'Refunded',
] as const

export type AdminPaymentStatus = (typeof ADMIN_PAYMENT_STATUSES)[number]

export type AdminOrderRecord = {
  id: number
  orderNumber: string
  customerName: string
  customerEmail: string | null
  phone: string
  pincode: string
  address: string
  paymentMethod: string
  paymentStatus: AdminPaymentStatus
  razorpayOrderId: string | null
  razorpayPaymentId: string | null
  status: OrderStatus
  subtotal: number
  shippingFee: number
  totalSavings: number
  total: number
  itemCount: number
  createdAt: string
  items: OrderLineItem[]
}

export type AdminProductImage = {
  id: number
  imageUrl: string
  altText: string | null
  sortOrder: number
  isPrimary: boolean
}

export type AdminProductRecord = {
  id: number
  categoryId: number
  sku: string
  name: string
  slug: string
  description: string | null
  material: string | null
  finish: string | null
  stoneType: string | null
  color: string | null
  dimensions: string | null
  weightGrams: number | null
  packageContents: string | null
  careInstructions: string | null
  sellingPrice: number
  mrp: number | null
  stockQuantity: number
  isFeatured: boolean
  isActive: boolean
  isNewArrival: boolean
  createdAt: string
  images: AdminProductImage[]
}

export type AdminCategoryRecord = {
  id: number
  name: string
  slug: string
  imageUrl: string | null
  sortOrder: number
  isActive: boolean
}

export type AdminSlideRecord = {
  id: number
  eyebrow: string | null
  title: string
  description: string | null
  primaryButtonLabel: string
  primaryButtonUrl: string
  secondaryButtonLabel: string | null
  secondaryButtonUrl: string | null
  imageUrl: string | null
  mobileImageUrl: string | null
  imageAlt: string | null
  backgroundColor: string
  sortOrder: number
  isActive: boolean
}

export type AdminInquiryRecord = {
  id: number
  inquiryRef: string
  fullName: string
  email: string
  phone: string | null
  topic: string
  message: string
  createdAt: string
}

export type AdminSubscriberRecord = {
  id: number
  email: string
  createdAt: string
}

export type AdminDashboardData = {
  orders: AdminOrderRecord[]
  products: AdminProductRecord[]
  categories: AdminCategoryRecord[]
  slides: AdminSlideRecord[]
  inquiries: AdminInquiryRecord[]
  subscribers: AdminSubscriberRecord[]
  warnings: string[]
}

export function slugifyText(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
