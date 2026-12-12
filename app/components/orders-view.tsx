'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useAuthUser } from '@/app/hooks/use-auth-user'
import { useBag } from './bag-provider'
import {
  orderLineToProduct,
  useOrders,
  type OrderStatus,
} from './orders-provider'
import { StorefrontFooter } from './storefront-footer'
import { StorefrontHeader } from './storefront-header'

const STATUS_BADGE_CLASS: Record<OrderStatus, string> = {
  Confirmed: 'border-[#BBF7D0] bg-[#ECFDF3] text-[#166534]',
  Preparing: 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]',
  Shipped: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1E40AF]',
  Delivered: 'border-[#C7D2FE] bg-[#EEF2FF] text-[#3730A3]',
  Cancelled: 'border-[#E8DFD3] bg-[#F5F2ED] text-[#78716C]',
}

function formatOrderDate(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(timestamp))
  } catch {
    return ''
  }
}

/** Displays placed jewellery orders with itemized breakdown, delivery details, and reorder action. */
export function OrdersView() {
  const { orders, orderCount, cancelOrder } = useOrders()
  const { addItem } = useBag()
  const { user } = useAuthUser()
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all')

  const visibleOrders =
    statusFilter === 'all'
      ? orders
      : orders.filter((order) => order.status === statusFilter)

  const handleReorderAll = (orderNumber: string) => {
    const order = orders.find((o) => o.orderNumber === orderNumber)
    if (!order || order.items.length === 0) return

    order.items.forEach((item, index) => {
      addItem(orderLineToProduct(item), item.quantity, {
        openDrawer: index === order.items.length - 1,
      })
    })
  }

  return (
    <div className="flex min-h-full flex-1 flex-col bg-[#FAF7F2] text-[#1C1917]">
      <StorefrontHeader activeRoute="login" />

      <main className="flex-1">
        {/* Breadcrumb */}
        <div className="border-b border-[#EFEAE2] bg-white">
          <nav
            aria-label="Breadcrumb"
            className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3 text-xs text-[#78716C] sm:px-6"
          >
            <Link href="/" className="hover:text-[#8B1E2B]">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link href="/login" className="hover:text-[#8B1E2B]">
              Account
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-[#1C1917]">Placed Orders</span>
          </nav>
        </div>

        {/* Hero Banner */}
        <section className="relative overflow-hidden bg-linear-to-r from-[#2D081D] via-[#681242] to-[#3B0B24] text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 rounded-2xl border border-[#C59B4F]/25 sm:inset-5"
          />

          <div className="relative mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 py-10 sm:flex-row sm:items-end sm:px-6 sm:py-12">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#E5C687]/40 bg-white/10 px-3.5 py-1 text-[10px] font-semibold tracking-[0.22em] text-[#F5DFA9] uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E5C687]" />
                {user ? `Member · ${user.username}` : 'Order History'}
              </span>
              <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
                Your Placed Orders
              </h1>
              <p className="mt-1.5 text-xs text-white/80 sm:text-sm">
                Review order summaries, delivery addresses, and reorder
                favourites in one click.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="rounded-full border border-[#E5C687]/35 bg-white/10 px-4 py-1.5 text-xs font-semibold text-[#F5DFA9]">
                {orderCount} {orderCount === 1 ? 'Order' : 'Orders'}
              </span>
              <Link
                href="/collections/all?sort_by=created-descending"
                className="rounded-lg bg-[#E5C687] px-4 py-2 text-xs font-semibold tracking-[0.14em] text-[#1C1917] uppercase transition hover:bg-[#F1D8A4]"
              >
                Shop More
              </Link>
            </div>
          </div>
        </section>

        {/* Orders Content */}
        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          {!user ? (
            <div className="rounded-2xl border border-[#E8DFD3] bg-white px-6 py-14 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#E8DFD3] bg-[#FAF7F2] text-[#8B1E2B]">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  className="h-7 w-7"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
                  />
                </svg>
              </div>
              <h2 className="mt-4 font-serif text-2xl font-semibold text-[#1C1917]">
                Sign in to view your placed orders
              </h2>
              <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#78716C] sm:text-sm">
                Log in to your Aarki Fashion account to view your placed order
                history, delivery details, and quick reorder options.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link
                  href="/login"
                  className="rounded-lg bg-[#8B1E2B] px-6 py-3 text-xs font-semibold tracking-[0.16em] text-white uppercase transition hover:bg-[#6E1520]"
                >
                  Sign In
                </Link>
                <Link
                  href="/collections/all?sort_by=created-descending"
                  className="rounded-lg border border-[#DDD3C5] bg-[#FAF7F2] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#1C1917] uppercase transition hover:border-[#8B1E2B] hover:text-[#8B1E2B]"
                >
                  Explore Jewellery
                </Link>
              </div>
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-2xl border border-[#E8DFD3] bg-white px-6 py-14 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#E8DFD3] bg-[#FAF7F2] text-[#8B1E2B]">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  className="h-7 w-7"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z"
                  />
                </svg>
              </div>
              <h2 className="mt-4 font-serif text-2xl font-semibold text-[#1C1917]">
                No orders placed yet
              </h2>
              <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#78716C] sm:text-sm">
                Add pieces to your Shopping Bag and complete checkout to track
                your placed orders right here.
              </p>
              <Link
                href="/collections/all?sort_by=created-descending"
                className="mt-6 inline-block rounded-lg bg-[#8B1E2B] px-6 py-3 text-xs font-semibold tracking-[0.16em] text-white uppercase transition hover:bg-[#6E1520]"
              >
                Explore Jewellery
              </Link>
            </div>
          ) : (
            <>
              {/* Filter Tabs */}
              <div className="mb-6 flex flex-wrap items-center gap-2">
                {(
                  [
                    'all',
                    'Confirmed',
                    'Preparing',
                    'Shipped',
                    'Delivered',
                    'Cancelled',
                  ] as const
                ).map((tab) => {
                  const active = statusFilter === tab
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setStatusFilter(tab)}
                      className={`rounded-full px-4 py-1.5 text-xs font-semibold tracking-[0.08em] uppercase transition ${
                        active
                          ? 'bg-[#8B1E2B] text-white'
                          : 'border border-[#E8DFD3] bg-white text-[#44403C] hover:border-[#8B1E2B] hover:text-[#8B1E2B]'
                      }`}
                    >
                      {tab === 'all' ? `All (${orders.length})` : tab}
                    </button>
                  )
                })}
              </div>

              {visibleOrders.length === 0 ? (
                <div className="rounded-2xl border border-[#E8DFD3] bg-white p-10 text-center text-sm text-[#57534E]">
                  No {statusFilter.toLowerCase()} orders found.
                </div>
              ) : (
                <div className="space-y-6">
                  {visibleOrders.map((order) => (
                    <article
                      key={order.orderNumber}
                      className="overflow-hidden rounded-2xl border border-[#E8DFD3] bg-white"
                    >
                      {/* Order Header */}
                      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFEAE2] bg-[#FAF7F2] px-5 py-4 sm:px-6">
                        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
                          <div>
                            <p className="text-[10px] font-semibold tracking-[0.14em] text-[#78716C] uppercase">
                              Order Reference
                            </p>
                            <p className="font-semibold text-[#1C1917]">
                              #{order.orderNumber}
                            </p>
                          </div>

                          <div>
                            <p className="text-[10px] font-semibold tracking-[0.14em] text-[#78716C] uppercase">
                              Placed On
                            </p>
                            <p className="font-medium text-[#292524]">
                              {formatOrderDate(order.placedAt)}
                            </p>
                          </div>

                          <div>
                            <p className="text-[10px] font-semibold tracking-[0.14em] text-[#78716C] uppercase">
                              Payment
                            </p>
                            <p className="font-medium text-[#292524]">
                              {order.paymentMethod}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span
                            className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${
                              STATUS_BADGE_CLASS[order.status]
                            }`}
                          >
                            {order.status}
                          </span>
                          <span className="text-base font-bold text-[#1C1917]">
                            ₹{order.total.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>

                      {/* Order Body */}
                      <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[1.4fr_0.9fr]">
                        {/* Line Items */}
                        <div className="divide-y divide-[#F0EAE2]">
                          {order.items.map((item) => {
                            const productUrl = `/collections/${item.categorySlug}/products/${item.slug}`
                            return (
                              <div
                                key={`${order.orderNumber}-${item.id}`}
                                className="flex items-center gap-4 py-3 first:pt-0 last:pb-0"
                              >
                                <Link
                                  href={productUrl}
                                  className="flex h-18 w-18 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E8DFD3] bg-[#FAF7F2] p-1.5"
                                >
                                  {item.imageUrl ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={item.imageUrl}
                                      alt={item.name}
                                      className="h-full w-full object-contain"
                                    />
                                  ) : (
                                    <span
                                      className="h-5 w-5 rounded-full ring-2 ring-[#E8DFD3]"
                                      style={{ backgroundColor: item.swatch }}
                                    />
                                  )}
                                </Link>

                                <div className="min-w-0 flex-1">
                                  <Link
                                    href={productUrl}
                                    className="line-clamp-1 font-serif text-base font-semibold text-[#1C1917] hover:text-[#8B1E2B]"
                                  >
                                    {item.name}
                                  </Link>
                                  <p className="mt-0.5 text-[11px] text-[#78716C]">
                                    {item.finish} · SKU: {item.sku}
                                  </p>
                                  <p className="mt-1 text-xs font-medium text-[#44403C]">
                                    Qty {item.quantity} × ₹
                                    {item.price.toLocaleString('en-IN')}
                                  </p>
                                </div>

                                <div className="shrink-0 text-right text-sm font-semibold text-[#1C1917]">
                                  ₹
                                  {(item.price * item.quantity).toLocaleString(
                                    'en-IN'
                                  )}
                                </div>
                              </div>
                            )
                          })}
                        </div>

                        {/* Delivery & Summary */}
                        <div className="flex flex-col justify-between rounded-xl border border-[#EFEAE2] bg-[#FCFBF9] p-4">
                          <div className="space-y-3 text-xs">
                            <div>
                              <p className="text-[10px] font-semibold tracking-[0.14em] text-[#8B1E2B] uppercase">
                                Delivery Details
                              </p>
                              <p className="mt-1 font-semibold text-[#1C1917]">
                                {order.customerName} · {order.phone}
                              </p>
                              <p className="mt-0.5 leading-relaxed text-[#57534E]">
                                {order.address} — {order.pincode}
                              </p>
                            </div>

                            <div className="space-y-1 border-t border-[#EFEAE2] pt-3 text-[#57534E]">
                              <div className="flex justify-between">
                                <span>
                                  {order.totalSavings > 0
                                    ? 'Total MRP'
                                    : 'Subtotal'}{' '}
                                  ({order.itemCount}{' '}
                                  {order.itemCount === 1 ? 'item' : 'items'})
                                </span>
                                <span className="font-medium text-[#1C1917]">
                                  ₹
                                  {(order.totalSavings > 0
                                    ? order.subtotal + order.totalSavings
                                    : order.subtotal
                                  ).toLocaleString('en-IN')}
                                </span>
                              </div>
                              {order.totalSavings > 0 && (
                                <div className="flex justify-between text-[#166534]">
                                  <span>Discount on MRP</span>
                                  <span>
                                    -₹
                                    {order.totalSavings.toLocaleString('en-IN')}
                                  </span>
                                </div>
                              )}
                              <div className="flex justify-between">
                                <span>Shipping</span>
                                <span
                                  className={
                                    order.shippingFee === 0
                                      ? 'font-semibold text-[#166534]'
                                      : 'font-medium text-[#1C1917]'
                                  }
                                >
                                  {order.shippingFee === 0
                                    ? 'FREE'
                                    : `₹${order.shippingFee}`}
                                </span>
                              </div>
                              <div className="flex justify-between border-t border-[#EFEAE2] pt-1.5 text-sm font-bold text-[#1C1917]">
                                <span>Total</span>
                                <span>
                                  ₹{order.total.toLocaleString('en-IN')}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="mt-4 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleReorderAll(order.orderNumber)
                              }
                              className="flex-1 rounded-lg bg-[#8B1E2B] px-3.5 py-2 text-xs font-semibold tracking-[0.12em] text-white uppercase transition hover:bg-[#6E1520]"
                            >
                              Reorder to Bag
                            </button>
                            {(order.status === 'Confirmed' ||
                              order.status === 'Preparing') && (
                              <button
                                type="button"
                                onClick={() => cancelOrder(order.orderNumber)}
                                className="rounded-lg border border-[#DDD3C5] bg-white px-3.5 py-2 text-xs font-semibold text-[#57534E] transition hover:border-[#8B1E2B] hover:text-[#8B1E2B]"
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </main>

      <StorefrontFooter />
    </div>
  )
}
