'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { BrandLogo } from '@/app/components/brand-logo'
import type { OrderStatus } from '@/app/components/orders-provider'
import {
  ADMIN_ORDER_STATUSES,
  ADMIN_PAYMENT_STATUSES,
  slugifyText,
  type AdminCategoryRecord,
  type AdminDashboardData,
  type AdminPaymentStatus,
  type AdminProductRecord,
  type AdminSlideRecord,
} from '@/app/data/admin-types'
import { AdminProductModal } from './admin-product-modal'

type AdminTab = 'overview' | 'orders' | 'products' | 'merchandising' | 'inbox'

const STATUS_BADGE: Record<OrderStatus, string> = {
  Confirmed: 'border-[#BBF7D0] bg-[#ECFDF3] text-[#166534]',
  Preparing: 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]',
  Shipped: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1E40AF]',
  Delivered: 'border-[#C7D2FE] bg-[#EEF2FF] text-[#3730A3]',
  Cancelled: 'border-[#E8DFD3] bg-[#F5F2ED] text-[#78716C]',
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

type AdminDashboardProps = {
  adminUsername: string
  adminEmail: string
  initialData: AdminDashboardData
}

/** Interactive Aarki Fashion Admin Atelier for managing orders, catalogue, slides, and inquiries. */
export function AdminDashboard({
  adminUsername,
  adminEmail,
  initialData,
}: AdminDashboardProps) {
  const [data, setData] = useState<AdminDashboardData>(initialData)
  const [activeTab, setActiveTab] = useState<AdminTab>('overview')
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [toast, setToast] = useState<{
    kind: 'success' | 'error'
    text: string
  } | null>(null)

  // Orders filters
  const [orderSearch, setOrderSearch] = useState('')
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>(
    'all'
  )
  const [busyOrderId, setBusyOrderId] = useState<number | null>(null)

  // Products filters & modal
  const [productSearch, setProductSearch] = useState('')
  const [productCategoryFilter, setProductCategoryFilter] = useState('all')
  const [modalProduct, setModalProduct] = useState<AdminProductRecord | null>(
    null
  )
  const [isProductModalOpen, setIsProductModalOpen] = useState(false)

  // Category quick form
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null)
  const [catName, setCatName] = useState('')
  const [catSlug, setCatSlug] = useState('')
  const [catImageUrl, setCatImageUrl] = useState('')
  const [catSortOrder, setCatSortOrder] = useState('0')
  const [catActive, setCatActive] = useState(true)

  // Slide quick form
  const [editingSlideId, setEditingSlideId] = useState<number | null>(null)
  const [slideEyebrow, setSlideEyebrow] = useState('')
  const [slideTitle, setSlideTitle] = useState('')
  const [slideDesc, setSlideDesc] = useState('')
  const [slideBtnLabel, setSlideBtnLabel] = useState('Explore Collection')
  const [slideBtnUrl, setSlideBtnUrl] = useState('/collections/all')
  const [slideSecLabel, setSlideSecLabel] = useState('')
  const [slideSecUrl, setSlideSecUrl] = useState('')
  const [slideImageUrl, setSlideImageUrl] = useState('')
  const [slideBg, setSlideBg] = useState('#8B1E2B')
  const [slideSort, setSlideSort] = useState('0')
  const [slideActive, setSlideActive] = useState(true)

  const showToast = (kind: 'success' | 'error', text: string) => {
    setToast({ kind, text })
  }

  const refreshAll = async () => {
    setIsRefreshing(true)
    try {
      const res = await fetch('/api/admin/overview', { cache: 'no-store' })
      if (res.ok) {
        const next = (await res.json()) as AdminDashboardData
        setData(next)
      }
    } finally {
      setIsRefreshing(false)
    }
  }

  // Metrics
  const nonCancelledOrders = data.orders.filter((o) => o.status !== 'Cancelled')
  const totalRevenue = nonCancelledOrders.reduce((sum, o) => sum + o.total, 0)
  const paidRevenue = nonCancelledOrders
    .filter((o) => o.paymentStatus === 'Paid')
    .reduce((sum, o) => sum + o.total, 0)
  const pendingOrdersCount = data.orders.filter(
    (o) => o.status === 'Confirmed' || o.status === 'Preparing'
  ).length
  const activeProductsCount = data.products.filter((p) => p.isActive).length
  const lowStockProducts = data.products.filter((p) => p.stockQuantity <= 5)

  const categoryNameById = new Map(data.categories.map((c) => [c.id, c.name]))

  const filteredOrders = data.orders.filter((order) => {
    if (orderStatusFilter !== 'all' && order.status !== orderStatusFilter) {
      return false
    }
    const q = orderSearch.trim().toLowerCase()
    if (!q) return true
    return (
      order.orderNumber.toLowerCase().includes(q) ||
      order.customerName.toLowerCase().includes(q) ||
      order.phone.includes(q) ||
      (order.customerEmail?.toLowerCase().includes(q) ?? false) ||
      order.pincode.includes(q)
    )
  })

  const filteredProducts = data.products.filter((product) => {
    if (
      productCategoryFilter !== 'all' &&
      String(product.categoryId) !== productCategoryFilter
    ) {
      return false
    }
    const q = productSearch.trim().toLowerCase()
    if (!q) return true
    return (
      product.name.toLowerCase().includes(q) ||
      product.sku.toLowerCase().includes(q) ||
      product.slug.toLowerCase().includes(q)
    )
  })

  const handleUpdateOrder = async (
    orderId: number,
    patch: { status?: OrderStatus; paymentStatus?: AdminPaymentStatus }
  ) => {
    setBusyOrderId(orderId)
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, ...patch }),
      })
      const payload = (await res.json()) as { error?: string }
      if (!res.ok) {
        showToast('error', payload.error ?? 'Could not update order.')
        return
      }
      await refreshAll()
      showToast('success', 'Order updated successfully.')
    } catch {
      showToast('error', 'Network error while updating order.')
    } finally {
      setBusyOrderId(null)
    }
  }

  const handleQuickProductPatch = async (
    productId: number,
    patch: { isActive?: boolean; isFeatured?: boolean; stockQuantity?: number }
  ) => {
    try {
      const res = await fetch('/api/admin/products', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: productId, ...patch }),
      })
      const payload = (await res.json()) as { error?: string }
      if (!res.ok) {
        showToast('error', payload.error ?? 'Failed to update product.')
        return
      }
      await refreshAll()
      showToast('success', 'Product updated.')
    } catch {
      showToast('error', 'Network error while updating product.')
    }
  }

  const handleDeleteProduct = async (product: AdminProductRecord) => {
    if (!window.confirm(`Delete "${product.name}" permanently?`)) return
    try {
      const res = await fetch(`/api/admin/products?id=${product.id}`, {
        method: 'DELETE',
      })
      const payload = (await res.json()) as { error?: string }
      if (!res.ok) {
        showToast('error', payload.error ?? 'Failed to delete product.')
        return
      }
      await refreshAll()
      showToast('success', `Deleted "${product.name}".`)
    } catch {
      showToast('error', 'Network error while deleting product.')
    }
  }

  const resetCategoryForm = () => {
    setEditingCategoryId(null)
    setCatName('')
    setCatSlug('')
    setCatImageUrl('')
    setCatSortOrder(String(data.categories.length))
    setCatActive(true)
  }

  const startEditCategory = (cat: AdminCategoryRecord) => {
    setEditingCategoryId(cat.id)
    setCatName(cat.name)
    setCatSlug(cat.slug)
    setCatImageUrl(cat.imageUrl ?? '')
    setCatSortOrder(String(cat.sortOrder))
    setCatActive(cat.isActive)
  }

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault()
    try {
      const res = await fetch('/api/admin/categories', {
        method: editingCategoryId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingCategoryId ?? undefined,
          name: catName,
          slug: catSlug || slugifyText(catName),
          imageUrl: catImageUrl || null,
          sortOrder: Number(catSortOrder || 0),
          isActive: catActive,
        }),
      })
      const payload = (await res.json()) as { error?: string }
      if (!res.ok) {
        showToast('error', payload.error ?? 'Failed to save category.')
        return
      }
      resetCategoryForm()
      await refreshAll()
      showToast('success', 'Category saved.')
    } catch {
      showToast('error', 'Network error saving category.')
    }
  }

  const handleDeleteCategory = async (cat: AdminCategoryRecord) => {
    if (
      !window.confirm(
        `Delete category "${cat.name}"? Products inside it must be moved first.`
      )
    ) {
      return
    }
    const res = await fetch(`/api/admin/categories?id=${cat.id}`, {
      method: 'DELETE',
    })
    const payload = (await res.json()) as { error?: string }
    if (!res.ok) {
      showToast('error', payload.error ?? 'Cannot delete category.')
      return
    }
    await refreshAll()
    showToast('success', `Deleted "${cat.name}".`)
  }

  const resetSlideForm = () => {
    setEditingSlideId(null)
    setSlideEyebrow('')
    setSlideTitle('')
    setSlideDesc('')
    setSlideBtnLabel('Explore Collection')
    setSlideBtnUrl('/collections/all')
    setSlideSecLabel('')
    setSlideSecUrl('')
    setSlideImageUrl('')
    setSlideBg('#8B1E2B')
    setSlideSort(String(data.slides.length))
    setSlideActive(true)
  }

  const startEditSlide = (slide: AdminSlideRecord) => {
    setEditingSlideId(slide.id)
    setSlideEyebrow(slide.eyebrow ?? '')
    setSlideTitle(slide.title)
    setSlideDesc(slide.description ?? '')
    setSlideBtnLabel(slide.primaryButtonLabel)
    setSlideBtnUrl(slide.primaryButtonUrl)
    setSlideSecLabel(slide.secondaryButtonLabel ?? '')
    setSlideSecUrl(slide.secondaryButtonUrl ?? '')
    setSlideImageUrl(slide.imageUrl ?? '')
    setSlideBg(slide.backgroundColor)
    setSlideSort(String(slide.sortOrder))
    setSlideActive(slide.isActive)
  }

  const handleSaveSlide = async (e: FormEvent) => {
    e.preventDefault()
    try {
      const res = await fetch('/api/admin/slides', {
        method: editingSlideId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingSlideId ?? undefined,
          eyebrow: slideEyebrow || null,
          title: slideTitle,
          description: slideDesc || null,
          primaryButtonLabel: slideBtnLabel,
          primaryButtonUrl: slideBtnUrl,
          secondaryButtonLabel: slideSecLabel || null,
          secondaryButtonUrl: slideSecUrl || null,
          imageUrl: slideImageUrl || null,
          backgroundColor: slideBg,
          sortOrder: Number(slideSort || 0),
          isActive: slideActive,
        }),
      })
      const payload = (await res.json()) as { error?: string }
      if (!res.ok) {
        showToast('error', payload.error ?? 'Failed to save slide.')
        return
      }
      resetSlideForm()
      await refreshAll()
      showToast('success', 'Homepage slide saved.')
    } catch {
      showToast('error', 'Network error saving slide.')
    }
  }

  const handleDeleteSlide = async (id: number) => {
    if (!window.confirm('Delete this homepage slide?')) return
    const res = await fetch(`/api/admin/slides?id=${id}`, { method: 'DELETE' })
    if (!res.ok) {
      showToast('error', 'Could not delete slide.')
      return
    }
    await refreshAll()
    showToast('success', 'Slide deleted.')
  }

  const handleDeleteInboxItem = async (
    type: 'inquiry' | 'subscriber',
    id: number
  ) => {
    const res = await fetch(`/api/admin/inquiries?type=${type}&id=${id}`, {
      method: 'DELETE',
    })
    if (!res.ok) {
      showToast('error', 'Could not delete record.')
      return
    }
    await refreshAll()
    showToast('success', 'Removed entry.')
  }

  const tabs: Array<{ id: AdminTab; label: string; badge?: number }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'orders', label: 'Orders', badge: pendingOrdersCount || undefined },
    { id: 'products', label: 'Products', badge: data.products.length },
    { id: 'merchandising', label: 'Categories & Slides' },
    {
      id: 'inbox',
      label: 'Inbox & Subscribers',
      badge: data.inquiries.length || undefined,
    },
  ]

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C1917]">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 border-b border-[#E8DFD3] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-4">
            <Link href="/" className="shrink-0">
              <BrandLogo />
            </Link>
            <div className="hidden border-l border-[#E8DFD3] pl-4 sm:block">
              <p className="text-[10px] font-semibold tracking-[0.2em] text-[#8B1E2B] uppercase">
                Admin Atelier
              </p>
              <p className="text-xs font-medium text-[#57534E]">
                Signed in as {adminUsername} ({adminEmail})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={refreshAll}
              disabled={isRefreshing}
              className="rounded-lg border border-[#DDD3C5] bg-white px-3.5 py-2 text-xs font-semibold text-[#44403C] transition hover:border-[#8B1E2B] hover:text-[#8B1E2B] disabled:opacity-60"
            >
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </button>
            <Link
              href="/"
              className="rounded-lg bg-[#8B1E2B] px-4 py-2 text-xs font-semibold tracking-[0.12em] text-white uppercase transition hover:bg-[#6E1520]"
            >
              View Live Store
            </Link>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto border-t border-[#F2ECE3] px-4 sm:px-6">
          {tabs.map((tab) => {
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold tracking-[0.08em] uppercase transition ${
                  active
                    ? 'border-[#8B1E2B] text-[#8B1E2B]'
                    : 'border-transparent text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span className="rounded-full bg-[#FAF7F2] px-2 py-0.5 text-[10px] font-bold text-[#8B1E2B] ring-1 ring-[#E8DFD3]">
                    {tab.badge}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {data.warnings.length > 0 && (
          <div className="mb-6 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E]">
            <p className="font-semibold">Some tables reported warnings:</p>
            <ul className="mt-1 list-disc pl-4">
              {data.warnings.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          </div>
        )}

        {toast && (
          <div
            role="status"
            className={`mb-6 flex items-center justify-between rounded-xl border px-4 py-3 text-xs font-medium ${
              toast.kind === 'success'
                ? 'border-[#BBF7D0] bg-[#ECFDF3] text-[#166534]'
                : 'border-[#FECDD3] bg-[#FDF3F4] text-[#8B1E2B]'
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="ml-4 font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-[#E8DFD3] bg-white p-5">
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#78716C] uppercase">
                  Net Order Revenue
                </p>
                <p className="mt-2 font-serif text-3xl font-semibold text-[#1C1917]">
                  ₹{totalRevenue.toLocaleString('en-IN')}
                </p>
                <p className="mt-1 text-xs text-[#166534]">
                  ₹{paidRevenue.toLocaleString('en-IN')} collected online
                </p>
              </div>

              <div className="rounded-2xl border border-[#E8DFD3] bg-white p-5">
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#78716C] uppercase">
                  Total Orders
                </p>
                <p className="mt-2 font-serif text-3xl font-semibold text-[#1C1917]">
                  {data.orders.length}
                </p>
                <p className="mt-1 text-xs text-[#8B1E2B]">
                  {pendingOrdersCount} awaiting dispatch
                </p>
              </div>

              <div className="rounded-2xl border border-[#E8DFD3] bg-white p-5">
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#78716C] uppercase">
                  Active Products
                </p>
                <p className="mt-2 font-serif text-3xl font-semibold text-[#1C1917]">
                  {activeProductsCount}{' '}
                  <span className="text-base font-normal text-[#78716C]">
                    / {data.products.length}
                  </span>
                </p>
                <p className="mt-1 text-xs text-[#92400E]">
                  {lowStockProducts.length} low-stock alerts (&le; 5)
                </p>
              </div>

              <div className="rounded-2xl border border-[#E8DFD3] bg-white p-5">
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#78716C] uppercase">
                  Customer Reach
                </p>
                <p className="mt-2 font-serif text-3xl font-semibold text-[#1C1917]">
                  {data.inquiries.length}
                </p>
                <p className="mt-1 text-xs text-[#57534E]">
                  {data.subscribers.length} newsletter subscribers
                </p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-[1.4fr_0.9fr]">
              {/* Recent Orders */}
              <div className="rounded-2xl border border-[#E8DFD3] bg-white p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-serif text-xl font-semibold">
                    Recent Orders
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs font-semibold text-[#8B1E2B] hover:underline"
                  >
                    Manage All Orders →
                  </button>
                </div>

                {data.orders.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#78716C]">
                    No orders recorded in Supabase yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#F0EAE2]">
                    {data.orders.slice(0, 6).map((order) => (
                      <div
                        key={order.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-[#1C1917]">
                            #{order.orderNumber} · {order.customerName}
                          </p>
                          <p className="text-[#78716C]">
                            {order.itemCount} items · ₹
                            {order.total.toLocaleString('en-IN')} ·{' '}
                            {order.paymentMethod} ({order.paymentStatus})
                          </p>
                        </div>

                        <select
                          aria-label={`Order status for ${order.orderNumber}`}
                          value={order.status}
                          disabled={busyOrderId === order.id}
                          onChange={(e) =>
                            handleUpdateOrder(order.id, {
                              status: e.target.value as OrderStatus,
                            })
                          }
                          className="rounded-lg border border-[#DDD3C5] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1C1917] focus:border-[#8B1E2B] focus:outline-none"
                        >
                          {ADMIN_ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Low Stock Watchlist */}
              <div className="rounded-2xl border border-[#E8DFD3] bg-white p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-serif text-xl font-semibold">
                    Stock Alerts
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('products')}
                    className="text-xs font-semibold text-[#8B1E2B] hover:underline"
                  >
                    Update Stock →
                  </button>
                </div>

                {lowStockProducts.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#166534]">
                    All products have healthy stock levels (&gt; 5 units).
                  </p>
                ) : (
                  <div className="divide-y divide-[#F0EAE2]">
                    {lowStockProducts.slice(0, 8).map((prod) => (
                      <div
                        key={prod.id}
                        className="flex items-center justify-between gap-3 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#1C1917]">
                            {prod.name}
                          </p>
                          <p className="text-[11px] text-[#78716C]">
                            SKU: {prod.sku}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            prod.stockQuantity === 0
                              ? 'bg-[#FDF3F4] text-[#8B1E2B]'
                              : 'bg-[#FFFBEB] text-[#92400E]'
                          }`}
                        >
                          {prod.stockQuantity === 0
                            ? 'Out of stock'
                            : `${prod.stockQuantity} left`}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ORDERS TAB */}
        {activeTab === 'orders' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {(['all', ...ADMIN_ORDER_STATUSES] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setOrderStatusFilter(status)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase transition ${
                      orderStatusFilter === status
                        ? 'bg-[#8B1E2B] text-white'
                        : 'border border-[#E8DFD3] bg-white text-[#44403C] hover:border-[#8B1E2B]'
                    }`}
                  >
                    {status === 'all' ? `All (${data.orders.length})` : status}
                  </button>
                ))}
              </div>

              <input
                type="search"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search order #, customer, phone, pincode..."
                className="w-full rounded-lg border border-[#DDD3C5] bg-white px-3.5 py-2 text-xs sm:w-72 focus:border-[#8B1E2B] focus:outline-none"
              />
            </div>

            {filteredOrders.length === 0 ? (
              <div className="rounded-2xl border border-[#E8DFD3] bg-white p-10 text-center text-xs text-[#78716C]">
                No orders match the selected filters.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((order) => (
                  <article
                    key={order.id}
                    className="overflow-hidden rounded-2xl border border-[#E8DFD3] bg-white"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFEAE2] bg-[#FAF7F2] px-5 py-3.5">
                      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
                        <div>
                          <p className="text-[10px] font-semibold text-[#78716C] uppercase">
                            Order
                          </p>
                          <p className="font-bold text-[#1C1917]">
                            #{order.orderNumber}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold text-[#78716C] uppercase">
                            Placed
                          </p>
                          <p>{formatDate(order.createdAt)}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold text-[#78716C] uppercase">
                            Customer
                          </p>
                          <p className="font-semibold">
                            {order.customerName} · {order.phone}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold text-[#78716C] uppercase">
                            Total
                          </p>
                          <p className="font-bold text-[#8B1E2B]">
                            ₹{order.total.toLocaleString('en-IN')}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                            STATUS_BADGE[order.status]
                          }`}
                        >
                          {order.status}
                        </span>

                        <select
                          aria-label={`Order status for ${order.orderNumber}`}
                          value={order.status}
                          disabled={busyOrderId === order.id}
                          onChange={(e) =>
                            handleUpdateOrder(order.id, {
                              status: e.target.value as OrderStatus,
                            })
                          }
                          className="rounded-lg border border-[#DDD3C5] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1C1917] focus:border-[#8B1E2B] focus:outline-none"
                        >
                          {ADMIN_ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              Status: {st}
                            </option>
                          ))}
                        </select>

                        <select
                          aria-label={`Payment status for ${order.orderNumber}`}
                          value={order.paymentStatus}
                          disabled={busyOrderId === order.id}
                          onChange={(e) =>
                            handleUpdateOrder(order.id, {
                              paymentStatus: e.target.value as AdminPaymentStatus,
                            })
                          }
                          className="rounded-lg border border-[#DDD3C5] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1C1917] focus:border-[#8B1E2B] focus:outline-none"
                        >
                          {ADMIN_PAYMENT_STATUSES.map((ps) => (
                            <option key={ps} value={ps}>
                              Payment: {ps}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid gap-4 p-5 lg:grid-cols-[1.3fr_0.9fr]">
                      <div className="divide-y divide-[#F0EAE2]">
                        {order.items.map((item, idx) => (
                          <div
                            key={`${order.id}-${item.sku}-${idx}`}
                            className="flex items-center gap-3 py-2 text-xs first:pt-0 last:pb-0"
                          >
                            {item.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                className="h-11 w-11 shrink-0 rounded-lg border border-[#E8DFD3] bg-[#FAF7F2] object-contain p-0.5"
                              />
                            ) : (
                              <span
                                className="h-11 w-11 shrink-0 rounded-lg border border-[#E8DFD3]"
                                style={{ backgroundColor: item.swatch }}
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold text-[#1C1917]">
                                {item.name}
                              </p>
                              <p className="text-[11px] text-[#78716C]">
                                SKU: {item.sku} · Qty {item.quantity} × ₹
                                {item.price.toLocaleString('en-IN')}
                              </p>
                            </div>
                            <p className="font-semibold">
                              ₹
                              {(item.price * item.quantity).toLocaleString(
                                'en-IN'
                              )}
                            </p>
                          </div>
                        ))}
                      </div>

                      <div className="rounded-xl border border-[#EFEAE2] bg-[#FAF7F2] p-3.5 text-xs text-[#44403C]">
                        <p className="font-semibold text-[#8B1E2B] uppercase">
                          Shipping &amp; Payment
                        </p>
                        <p className="mt-1.5 leading-relaxed">
                          {order.address} — <strong>{order.pincode}</strong>
                        </p>
                        {order.customerEmail && (
                          <p className="mt-1 text-[#57534E]">
                            Email: {order.customerEmail}
                          </p>
                        )}
                        <p className="mt-1 text-[#57534E]">
                          Method: {order.paymentMethod} ({order.paymentStatus})
                        </p>
                        {order.razorpayPaymentId && (
                          <p className="mt-1 font-mono text-[11px] text-[#166534]">
                            Razorpay ID: {order.razorpayPaymentId}
                          </p>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PRODUCTS TAB */}
        {activeTab === 'products' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  type="search"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search product name, SKU, slug..."
                  className="w-64 rounded-lg border border-[#DDD3C5] bg-white px-3.5 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
                />

                <select
                  value={productCategoryFilter}
                  onChange={(e) => setProductCategoryFilter(e.target.value)}
                  className="rounded-lg border border-[#DDD3C5] bg-white px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
                >
                  <option value="all">All Categories</option>
                  {data.categories.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => {
                  setModalProduct(null)
                  setIsProductModalOpen(true)
                }}
                className="rounded-lg bg-[#8B1E2B] px-4 py-2 text-xs font-semibold tracking-[0.12em] text-white uppercase transition hover:bg-[#6E1520]"
              >
                + Add Product
              </button>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-[#E8DFD3] bg-white">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#EFEAE2] bg-[#FAF7F2] text-[10px] font-semibold tracking-[0.14em] text-[#78716C] uppercase">
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Price / MRP</th>
                    <th className="px-4 py-3">Stock</th>
                    <th className="px-4 py-3">Visibility</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EAE2]">
                  {filteredProducts.map((product) => {
                    const thumb =
                      product.images.find((i) => i.isPrimary)?.imageUrl ??
                      product.images[0]?.imageUrl
                    return (
                      <tr key={product.id} className="hover:bg-[#FCFBF9]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {thumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={thumb}
                                alt={product.name}
                                className="h-11 w-11 shrink-0 rounded-lg border border-[#E8DFD3] bg-[#FAF7F2] object-contain p-0.5"
                              />
                            ) : (
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-dashed border-[#DDD3C5] text-[10px] text-[#A8A29E]">
                                No img
                              </div>
                            )}
                            <div>
                              <p className="font-semibold text-[#1C1917]">
                                {product.name}
                              </p>
                              <p className="text-[11px] text-[#78716C]">
                                {product.sku} · {product.finish || 'Standard'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[#44403C]">
                          {categoryNameById.get(product.categoryId) ?? '—'}
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-semibold text-[#1C1917]">
                            ₹{product.sellingPrice.toLocaleString('en-IN')}
                          </span>
                          {product.mrp && (
                            <span className="ml-1.5 text-[11px] text-[#A8A29E] line-through">
                              ₹{product.mrp.toLocaleString('en-IN')}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                handleQuickProductPatch(product.id, {
                                  stockQuantity: Math.max(
                                    0,
                                    product.stockQuantity - 1
                                  ),
                                })
                              }
                              className="h-6 w-6 rounded border border-[#DDD3C5] bg-white font-bold hover:border-[#8B1E2B]"
                            >
                              -
                            </button>
                            <span
                              className={`min-w-8 text-center font-semibold ${
                                product.stockQuantity <= 5
                                  ? 'text-[#8B1E2B]'
                                  : 'text-[#1C1917]'
                              }`}
                            >
                              {product.stockQuantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleQuickProductPatch(product.id, {
                                  stockQuantity: product.stockQuantity + 1,
                                })
                              }
                              className="h-6 w-6 rounded border border-[#DDD3C5] bg-white font-bold hover:border-[#8B1E2B]"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                handleQuickProductPatch(product.id, {
                                  isActive: !product.isActive,
                                })
                              }
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                                product.isActive
                                  ? 'bg-[#ECFDF3] text-[#166534]'
                                  : 'bg-[#F5F2ED] text-[#78716C]'
                              }`}
                            >
                              {product.isActive ? 'Active' : 'Hidden'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleQuickProductPatch(product.id, {
                                  isFeatured: !product.isFeatured,
                                })
                              }
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                                product.isFeatured
                                  ? 'bg-[#FDF3F4] text-[#8B1E2B]'
                                  : 'bg-[#FAF7F2] text-[#A8A29E]'
                              }`}
                            >
                              {product.isFeatured ? 'Featured' : 'Standard'}
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setModalProduct(product)
                                setIsProductModalOpen(true)
                              }}
                              className="rounded-lg border border-[#DDD3C5] px-2.5 py-1 text-[11px] font-semibold text-[#44403C] hover:border-[#8B1E2B] hover:text-[#8B1E2B]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(product)}
                              className="rounded-lg border border-[#FECDD3] px-2.5 py-1 text-[11px] font-semibold text-[#8B1E2B] hover:bg-[#FDF3F4]"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CATEGORIES & SLIDES TAB */}
        {activeTab === 'merchandising' && (
          <div className="grid gap-8 lg:grid-cols-2">
            {/* Categories Panel */}
            <section className="space-y-4 rounded-2xl border border-[#E8DFD3] bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-semibold">Categories</h2>
                {editingCategoryId && (
                  <button
                    type="button"
                    onClick={resetCategoryForm}
                    className="text-xs font-semibold text-[#8B1E2B] hover:underline"
                  >
                    + New Category
                  </button>
                )}
              </div>

              <form
                onSubmit={handleSaveCategory}
                className="grid gap-3 rounded-xl border border-[#EFEAE2] bg-[#FAF7F2] p-4 sm:grid-cols-2"
              >
                <input
                  type="text"
                  required
                  placeholder="Category Name (e.g. Kadas)"
                  value={catName}
                  onChange={(e) => {
                    setCatName(e.target.value)
                    if (!editingCategoryId) setCatSlug(slugifyText(e.target.value))
                  }}
                  className="rounded-lg border border-[#DDD3C5] bg-white px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
                />
                <input
                  type="text"
                  required
                  placeholder="slug (e.g. kadas)"
                  value={catSlug}
                  onChange={(e) => setCatSlug(e.target.value)}
                  className="rounded-lg border border-[#DDD3C5] bg-white px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
                />
                <input
                  type="url"
                  placeholder="Cloudinary Image URL (optional)"
                  value={catImageUrl}
                  onChange={(e) => setCatImageUrl(e.target.value)}
                  className="rounded-lg border border-[#DDD3C5] bg-white px-3 py-2 text-xs sm:col-span-2 focus:border-[#8B1E2B] focus:outline-none"
                />
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="0"
                    value={catSortOrder}
                    onChange={(e) => setCatSortOrder(e.target.value)}
                    placeholder="Order"
                    className="w-24 rounded-lg border border-[#DDD3C5] bg-white px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
                  />
                  <label className="inline-flex items-center gap-1.5 text-xs">
                    <input
                      type="checkbox"
                      checked={catActive}
                      onChange={(e) => setCatActive(e.target.checked)}
                      className="accent-[#8B1E2B]"
                    />
                    Active
                  </label>
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-[#8B1E2B] px-4 py-2 text-xs font-semibold text-white uppercase hover:bg-[#6E1520]"
                >
                  {editingCategoryId ? 'Update Category' : 'Add Category'}
                </button>
              </form>

              <div className="divide-y divide-[#F0EAE2]">
                {data.categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      {cat.imageUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={cat.imageUrl}
                          alt={cat.name}
                          className="h-8 w-8 rounded-full border border-[#E8DFD3] object-cover"
                        />
                      )}
                      <div>
                        <p className="font-semibold">
                          {cat.name}{' '}
                          {!cat.isActive && (
                            <span className="text-[10px] text-[#78716C]">
                              (Hidden)
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-[#78716C]">
                          /{cat.slug} · Sort: {cat.sortOrder}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => startEditCategory(cat)}
                        className="rounded border border-[#DDD3C5] px-2.5 py-1 text-[11px] font-semibold hover:border-[#8B1E2B]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat)}
                        className="rounded border border-[#FECDD3] px-2.5 py-1 text-[11px] font-semibold text-[#8B1E2B]"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Homepage Slides Panel */}
            <section className="space-y-4 rounded-2xl border border-[#E8DFD3] bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-semibold">
                  Homepage Hero Slides
                </h2>
                {editingSlideId && (
                  <button
                    type="button"
                    onClick={resetSlideForm}
                    className="text-xs font-semibold text-[#8B1E2B] hover:underline"
                  >
                    + New Slide
                  </button>
                )}
              </div>

              <form
                onSubmit={handleSaveSlide}
                className="grid gap-3 rounded-xl border border-[#EFEAE2] bg-[#FAF7F2] p-4 sm:grid-cols-2"
              >
                <input
                  type="text"
                  placeholder="Eyebrow (e.g. Festive Edit)"
                  value={slideEyebrow}
                  onChange={(e) => setSlideEyebrow(e.target.value)}
                  className="rounded-lg border border-[#DDD3C5] bg-white px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
                />
                <input
                  type="text"
                  required
                  placeholder="Slide Headline *"
                  value={slideTitle}
                  onChange={(e) => setSlideTitle(e.target.value)}
                  className="rounded-lg border border-[#DDD3C5] bg-white px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
                />
                <textarea
                  rows={2}
                  placeholder="Short slide description"
                  value={slideDesc}
                  onChange={(e) => setSlideDesc(e.target.value)}
                  className="rounded-lg border border-[#DDD3C5] bg-white px-3 py-2 text-xs sm:col-span-2 focus:border-[#8B1E2B] focus:outline-none"
                />
                <input
                  type="text"
                  required
                  placeholder="Button Label *"
                  value={slideBtnLabel}
                  onChange={(e) => setSlideBtnLabel(e.target.value)}
                  className="rounded-lg border border-[#DDD3C5] bg-white px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
                />
                <input
                  type="text"
                  required
                  placeholder="Button URL * (e.g. /collections/all)"
                  value={slideBtnUrl}
                  onChange={(e) => setSlideBtnUrl(e.target.value)}
                  className="rounded-lg border border-[#DDD3C5] bg-white px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="2nd Button Label (optional)"
                  value={slideSecLabel}
                  onChange={(e) => setSlideSecLabel(e.target.value)}
                  className="rounded-lg border border-[#DDD3C5] bg-white px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="2nd Button URL (optional)"
                  value={slideSecUrl}
                  onChange={(e) => setSlideSecUrl(e.target.value)}
                  className="rounded-lg border border-[#DDD3C5] bg-white px-3 py-2 text-xs focus:border-[#8B1E2B] focus:outline-none"
                />
                <input
                  type="url"
                  placeholder="Banner Image URL (Cloudinary)"
                  value={slideImageUrl}
                  onChange={(e) => setSlideImageUrl(e.target.value)}
                  className="rounded-lg border border-[#DDD3C5] bg-white px-3 py-2 text-xs sm:col-span-2 focus:border-[#8B1E2B] focus:outline-none"
                />
                <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                  <label className="inline-flex items-center gap-1.5 text-xs">
                    BG:
                    <input
                      type="color"
                      value={slideBg}
                      onChange={(e) => setSlideBg(e.target.value)}
                      className="h-7 w-9 cursor-pointer rounded border border-[#DDD3C5]"
                    />
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={slideSort}
                    onChange={(e) => setSlideSort(e.target.value)}
                    className="w-20 rounded-lg border border-[#DDD3C5] bg-white px-2.5 py-1.5 text-xs"
                  />
                  <label className="inline-flex items-center gap-1.5 text-xs">
                    <input
                      type="checkbox"
                      checked={slideActive}
                      onChange={(e) => setSlideActive(e.target.checked)}
                      className="accent-[#8B1E2B]"
                    />
                    Active
                  </label>
                  <button
                    type="submit"
                    className="ml-auto rounded-lg bg-[#8B1E2B] px-4 py-2 text-xs font-semibold text-white uppercase hover:bg-[#6E1520]"
                  >
                    {editingSlideId ? 'Update Slide' : 'Add Slide'}
                  </button>
                </div>
              </form>

              <div className="divide-y divide-[#F0EAE2]">
                {data.slides.map((slide) => (
                  <div
                    key={slide.id}
                    className="flex items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-7 w-7 shrink-0 rounded-lg border border-[#DDD3C5]"
                        style={{ backgroundColor: slide.backgroundColor }}
                      />
                      <div>
                        <p className="font-semibold">
                          {slide.title}{' '}
                          {!slide.isActive && (
                            <span className="text-[10px] text-[#78716C]">
                              (Inactive)
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-[#78716C]">
                          {slide.primaryButtonLabel} → {slide.primaryButtonUrl}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => startEditSlide(slide)}
                        className="rounded border border-[#DDD3C5] px-2.5 py-1 text-[11px] font-semibold hover:border-[#8B1E2B]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSlide(slide.id)}
                        className="rounded border border-[#FECDD3] px-2.5 py-1 text-[11px] font-semibold text-[#8B1E2B]"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* INBOX & SUBSCRIBERS TAB */}
        {activeTab === 'inbox' && (
          <div className="grid gap-8 lg:grid-cols-[1.35fr_0.85fr]">
            <section className="rounded-2xl border border-[#E8DFD3] bg-white p-5">
              <h2 className="mb-4 font-serif text-xl font-semibold">
                Contact Us Inquiries ({data.inquiries.length})
              </h2>
              {data.inquiries.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#78716C]">
                  No contact inquiries received yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.inquiries.map((inq) => (
                    <div
                      key={inq.id}
                      className="rounded-xl border border-[#EFEAE2] bg-[#FAF7F2] p-4 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold text-[#1C1917]">
                          {inq.fullName}{' '}
                          <span className="font-normal text-[#8B1E2B]">
                            ({inq.topic})
                          </span>
                        </p>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-[#78716C]">
                            {inq.inquiryRef} · {formatDate(inq.createdAt)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteInboxItem('inquiry', inq.id)
                            }
                            className="text-[11px] font-semibold text-[#8B1E2B] hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      <p className="mt-1 text-[#57534E]">
                        {inq.email}
                        {inq.phone ? ` · ${inq.phone}` : ''}
                      </p>
                      <p className="mt-2 leading-relaxed text-[#292524]">
                        {inq.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-[#E8DFD3] bg-white p-5">
              <h2 className="mb-4 font-serif text-xl font-semibold">
                Newsletter Subscribers ({data.subscribers.length})
              </h2>
              {data.subscribers.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#78716C]">
                  No newsletter subscribers yet.
                </p>
              ) : (
                <div className="divide-y divide-[#F0EAE2]">
                  {data.subscribers.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-medium text-[#1C1917]">{sub.email}</p>
                        <p className="text-[11px] text-[#78716C]">
                          {formatDate(sub.createdAt)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteInboxItem('subscriber', sub.id)}
                        className="text-[11px] font-semibold text-[#8B1E2B] hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {isProductModalOpen && (
        <AdminProductModal
          product={modalProduct}
          categories={data.categories}
          onClose={() => setIsProductModalOpen(false)}
          onSaved={refreshAll}
        />
      )}
    </div>
  )
}
