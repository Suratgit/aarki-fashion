'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import type { SavedAddress } from '@/app/data/addresses'
import {
  buildBagWhatsAppMessage,
  buildOrderWhatsAppMessage,
  buildWhatsAppUrl,
} from '@/app/data/whatsapp'
import { useAuthUser } from '@/app/hooks/use-auth-user'
import { useAddresses } from './addresses-provider'
import {
  FREE_SHIPPING_THRESHOLD,
  useBag,
} from './bag-provider'
import { useOrders } from './orders-provider'
import { WhatsAppIcon } from './whatsapp-widget'

type DrawerView = 'bag' | 'checkout' | 'confirmed'

type ConfirmedOrder = {
  orderNumber: string
  itemCount: number
  total: number
  customerName: string
  pincode: string
  paymentMethod: string
}

type RazorpaySuccessResponse = {
  razorpay_order_id: string
  razorpay_payment_id: string
  razorpay_signature: string
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void
    }
  }
}

function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false)
  if (window.Razorpay) return Promise.resolve(true)
  return new Promise((resolve) => {
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => resolve(Boolean(window.Razorpay))
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

/** Slide-over shopping bag drawer with quantity controls, free-shipping progress, and checkout preview. */
export function BagDrawer() {
  const {
    items,
    totalBagCount,
    subtotal,
    totalMrp,
    totalSavings,
    shippingFee,
    estimatedTotal,
    amountToFreeShipping,
    freeShippingUnlocked,
    isBagOpen,
    closeBag,
    updateQuantity,
    removeItem,
    clearBag,
  } = useBag()

  const router = useRouter()
  const { user } = useAuthUser()
  const { addresses, defaultAddress } = useAddresses()
  const { placeOrder } = useOrders()

  const [view, setView] = useState<DrawerView>('bag')
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    null
  )
  const [customerName, setCustomerName] = useState('')
  const [phone, setPhone] = useState('')
  const [pincode, setPincode] = useState('')
  const [address, setAddress] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'upi'>('cod')
  const [razorpayEnabled, setRazorpayEnabled] = useState(false)
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrder | null>(
    null
  )

  useEffect(() => {
    if (!isBagOpen) return
    let cancelled = false
    fetch('/api/payments/razorpay', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { enabled?: boolean } | null) => {
        if (!cancelled) {
          setRazorpayEnabled(Boolean(data?.enabled))
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [isBagOpen])

  useEffect(() => {
    if (!isBagOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeBag()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isBagOpen, closeBag])

  if (!isBagOpen) return null

  const shippingProgress = Math.min(
    100,
    Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100)
  )

  const activeView: DrawerView =
    items.length > 0 && view === 'confirmed' ? 'bag' : view

  const applySavedAddress = (addr: SavedAddress) => {
    setSelectedAddressId(addr.id)
    setCustomerName(addr.recipientName)
    setPhone(addr.phone)
    setPincode(addr.pincode)
    setAddress(`${addr.addressLine}, ${addr.city}, ${addr.state}`)
  }

  const handleOpenCheckout = () => {
    if (defaultAddress && !customerName && !address) {
      applySavedAddress(defaultAddress)
    } else if (!customerName && user) {
      setCustomerName(user.fullName || user.username)
    }
    setFormError(null)
    setView('checkout')
  }

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault()
    if (isSubmittingOrder) return

    const cleanName = customerName.trim()
    const cleanPhone = phone.replace(/\D/g, '')
    const cleanPincode = pincode.trim()
    const cleanAddress = address.trim()

    if (cleanName.length < 2) {
      setFormError('Please enter your full name.')
      return
    }
    if (cleanPhone.length !== 10) {
      setFormError('Please enter a valid 10-digit mobile number.')
      return
    }
    if (!/^\d{6}$/.test(cleanPincode)) {
      setFormError('Please enter a valid 6-digit Indian pincode.')
      return
    }
    if (cleanAddress.length < 8) {
      setFormError('Please enter your complete delivery address.')
      return
    }

    const orderItemsSnapshot = items.map((item) => ({
      id: item.id,
      slug: item.slug,
      categorySlug: item.categorySlug,
      categoryName: item.categoryName,
      sku: item.sku,
      name: item.name,
      finish: item.finish,
      price: item.price,
      mrp: item.mrp,
      imageUrl: item.imageUrl,
      swatch: item.swatch,
      quantity: item.quantity,
    }))

    const finalizeOrder = async (paymentDetails?: {
      label: string
      razorpayOrderId?: string
      razorpayPaymentId?: string
      razorpaySignature?: string
    }) => {
      const resolvedPayment =
        paymentDetails?.label ??
        (paymentMethod === 'cod' ? 'Cash on Delivery' : 'UPI / Card on Dispatch')

      const result = await placeOrder({
        customerName: cleanName,
        customerEmail: user?.email ?? null,
        phone: cleanPhone,
        pincode: cleanPincode,
        address: cleanAddress,
        paymentMethod: resolvedPayment,
        subtotal,
        shippingFee,
        totalSavings,
        total: estimatedTotal,
        itemCount: totalBagCount,
        items: orderItemsSnapshot,
        razorpayOrderId: paymentDetails?.razorpayOrderId,
        razorpayPaymentId: paymentDetails?.razorpayPaymentId,
        razorpaySignature: paymentDetails?.razorpaySignature,
      })

      setIsSubmittingOrder(false)
      if (!result.ok) {
        setFormError(result.error)
        return
      }

      setConfirmedOrder({
        orderNumber: result.orderNumber,
        itemCount: totalBagCount,
        total: result.total,
        customerName: cleanName,
        pincode: cleanPincode,
        paymentMethod: resolvedPayment,
      })
      setFormError(null)
      clearBag()
      setView('confirmed')
      router.refresh()
    }

    setFormError(null)
    setIsSubmittingOrder(true)

    if (paymentMethod === 'upi') {
      try {
        const [scriptLoaded, orderRes] = await Promise.all([
          loadRazorpayCheckoutScript(),
          fetch('/api/payments/razorpay', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ amount: estimatedTotal }),
          }),
        ])
        const orderPayload = (await orderRes
          .json()
          .catch(() => ({}))) as {
          keyId?: string
          orderId?: string
          amount?: number
          currency?: string
          error?: string
        }

        if (!orderRes.ok || !orderPayload.keyId || !orderPayload.orderId) {
          setIsSubmittingOrder(false)
          setFormError(
            orderPayload.error ??
              'Online payment gateway is unavailable on this server right now. Please restart the server if keys were just updated, or select Cash on Delivery.'
          )
          return
        }

        if (!scriptLoaded || !window.Razorpay) {
          setIsSubmittingOrder(false)
          setFormError(
            'Unable to load Razorpay Checkout script. Please check your internet connection or disable any script/ad blocker and try again.'
          )
          return
        }

        const rz = new window.Razorpay({
          key: orderPayload.keyId,
          amount: orderPayload.amount,
          currency: orderPayload.currency ?? 'INR',
          name: 'Aarki Fashion',
          description: `Jewellery Order (${totalBagCount} items)`,
          order_id: orderPayload.orderId,
          prefill: {
            name: "Test Customer",
            email: "test@example.com",
            contact: "9999999999"
          },
          theme: { color: '#8B1E2B' },
          modal: {
            ondismiss: () => setIsSubmittingOrder(false),
          },
          handler: (response: RazorpaySuccessResponse) => {
            void finalizeOrder({
              label: 'Razorpay Online (Paid)',
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            })
          },
        })
        rz.open()
        return
      } catch {
        setIsSubmittingOrder(false)
        setFormError('Network error while launching payment checkout.')
        return
      }
    }

    await finalizeOrder()
  }

  const handleClose = () => {
    if (view === 'confirmed') {
      setView('bag')
      setConfirmedOrder(null)
    } else if (view === 'checkout' && items.length === 0) {
      setView('bag')
    }
    closeBag()
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs"
      onClick={handleClose}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col bg-white text-[#1C1917] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EFEAE2] px-5 py-4">
          <div className="flex items-center gap-2.5">
            {activeView === 'checkout' && (
              <button
                type="button"
                onClick={() => {
                  setFormError(null)
                  setView('bag')
                }}
                aria-label="Back to bag"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#57534E] hover:bg-[#FAF7F2] hover:text-[#1C1917]"
              >
                ←
              </button>
            )}
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
                {activeView === 'checkout'
                  ? 'Express Checkout'
                  : activeView === 'confirmed'
                    ? 'Order Request Confirmed'
                    : 'Your Shopping Bag'}
              </h2>
              {activeView === 'bag' && (
                <p className="text-[11px] text-[#78716C]">
                  {totalBagCount} {totalBagCount === 1 ? 'piece' : 'pieces'}{' '}
                  selected
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close shopping bag"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E8DFD3] text-sm text-[#57534E] transition hover:border-[#8B1E2B] hover:text-[#8B1E2B]"
          >
            ✕
          </button>
        </div>

        {/* Free shipping progress strip */}
        {activeView === 'bag' && items.length > 0 && (
          <div className="border-b border-[#EFEAE2] bg-[#FAF7F2] px-5 py-3">
            <div className="flex items-center justify-between text-xs">
              <span
                className={`font-medium ${
                  freeShippingUnlocked ? 'text-[#166534]' : 'text-[#44403C]'
                }`}
              >
                {freeShippingUnlocked
                  ? '✓ Free Shipping anywhere in India unlocked!'
                  : `Add ₹${amountToFreeShipping.toLocaleString('en-IN')} more for FREE shipping`}
              </span>
              <span className="text-[11px] font-semibold text-[#8B1E2B]">
                {shippingProgress}%
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E8DFD3]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  freeShippingUnlocked ? 'bg-[#166534]' : 'bg-[#8B1E2B]'
                }`}
                style={{ width: `${shippingProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Drawer Body */}
        {activeView === 'confirmed' && confirmedOrder ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#ECFDF3] text-2xl text-[#166534] ring-1 ring-[#BBF7D0]">
              ✓
            </div>
            <p className="mt-4 text-[11px] font-semibold tracking-[0.2em] text-[#8B1E2B] uppercase">
              Order Ref #{confirmedOrder.orderNumber}
            </p>
            <h3 className="mt-1.5 font-serif text-2xl font-semibold text-[#1C1917]">
              Thank you, {confirmedOrder.customerName}!
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
              Your request for {confirmedOrder.itemCount}{' '}
              {confirmedOrder.itemCount === 1 ? 'jewellery piece' : 'jewellery pieces'}{' '}
              totalling{' '}
              <span className="font-semibold text-[#1C1917]">
                ₹{confirmedOrder.total.toLocaleString('en-IN')}
              </span>{' '}
              via {confirmedOrder.paymentMethod} for pincode{' '}
              <span className="font-semibold text-[#1C1917]">
                {confirmedOrder.pincode}
              </span>{' '}
              has been recorded.
            </p>
            <div className="mt-6 flex w-full flex-col gap-2.5">
              <Link
                href="/orders"
                onClick={handleClose}
                className="w-full rounded-lg bg-[#8B1E2B] px-5 py-3 text-center text-xs font-semibold tracking-[0.16em] text-white uppercase transition hover:bg-[#6E1520]"
              >
                View Placed Orders
              </Link>
              <a
                href={buildWhatsAppUrl(
                  buildOrderWhatsAppMessage({
                    orderNumber: confirmedOrder.orderNumber,
                    customerName: confirmedOrder.customerName,
                    total: confirmedOrder.total,
                    pincode: confirmedOrder.pincode,
                  })
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#128C7E]/40 bg-[#ECFDF5] px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#065F46] uppercase transition hover:border-[#128C7E] hover:bg-[#D1FAE5]"
              >
                <WhatsAppIcon className="h-4 w-4 text-[#16A34A]" />
                <span>Share Order on WhatsApp</span>
              </a>
              <Link
                href="/collections/all?sort_by=created-descending"
                onClick={handleClose}
                className="w-full rounded-lg border border-[#DDD3C5] bg-white px-5 py-2.5 text-center text-xs font-semibold tracking-[0.14em] text-[#44403C] uppercase transition hover:border-[#8B1E2B] hover:text-[#8B1E2B]"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        ) : activeView === 'checkout' && items.length > 0 ? (
          <form
            onSubmit={handlePlaceOrder}
            className="flex flex-1 flex-col justify-between overflow-y-auto px-5 py-4"
          >
            <div className="space-y-4">
              <div className="rounded-xl border border-[#E8DFD3] bg-[#FAF7F2] px-4 py-3 text-xs">
                <div className="flex items-center justify-between text-[#57534E]">
                  <span>
                    Order Summary ({totalBagCount}{' '}
                    {totalBagCount === 1 ? 'item' : 'items'})
                  </span>
                  <span className="font-semibold text-[#1C1917]">
                    ₹{estimatedTotal.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {addresses.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold tracking-[0.12em] text-[#44403C] uppercase">
                      Saved Addresses
                    </span>
                    <Link
                      href="/account"
                      onClick={handleClose}
                      className="font-semibold text-[#8B1E2B] hover:underline"
                    >
                      Manage →
                    </Link>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {addresses.map((addr) => {
                      const active = selectedAddressId === addr.id
                      return (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => applySavedAddress(addr)}
                          className={`rounded-lg border px-3 py-1.5 text-left text-[11px] transition ${
                            active
                              ? 'border-[#8B1E2B] bg-[#FDF3F4] text-[#8B1E2B]'
                              : 'border-[#DDD3C5] bg-[#FAF7F2] text-[#292524] hover:border-[#8B1E2B]'
                          }`}
                        >
                          <span className="font-semibold">{addr.label}</span> ·{' '}
                          <span>{addr.pincode}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="bag-checkout-name"
                    className="mb-1 block text-[11px] font-semibold tracking-[0.12em] text-[#44403C] uppercase"
                  >
                    Full Name
                  </label>
                  <input
                    id="bag-checkout-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Ananya Sharma"
                    className="w-full rounded-lg border border-[#DDD3C5] bg-white px-3 py-2.5 text-xs text-[#1C1917] focus:border-[#8B1E2B] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="bag-checkout-phone"
                      className="mb-1 block text-[11px] font-semibold tracking-[0.12em] text-[#44403C] uppercase"
                    >
                      Mobile Number
                    </label>
                    <input
                      id="bag-checkout-phone"
                      type="tel"
                      required
                      maxLength={10}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit number"
                      className="w-full rounded-lg border border-[#DDD3C5] bg-white px-3 py-2.5 text-xs text-[#1C1917] focus:border-[#8B1E2B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="bag-checkout-pincode"
                      className="mb-1 block text-[11px] font-semibold tracking-[0.12em] text-[#44403C] uppercase"
                    >
                      Pincode
                    </label>
                    <input
                      id="bag-checkout-pincode"
                      type="text"
                      inputMode="numeric"
                      required
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="395007"
                      className="w-full rounded-lg border border-[#DDD3C5] bg-white px-3 py-2.5 text-xs text-[#1C1917] focus:border-[#8B1E2B] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="bag-checkout-address"
                    className="mb-1 block text-[11px] font-semibold tracking-[0.12em] text-[#44403C] uppercase"
                  >
                    Delivery Address
                  </label>
                  <textarea
                    id="bag-checkout-address"
                    rows={3}
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House / Flat No., Building, Street, City"
                    className="w-full rounded-lg border border-[#DDD3C5] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#8B1E2B] focus:outline-none"
                  />
                </div>

                <div>
                  <span className="mb-1.5 block text-[11px] font-semibold tracking-[0.12em] text-[#44403C] uppercase">
                    Payment Preference
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('cod')}
                      className={`rounded-lg border px-3 py-2.5 text-left text-xs transition ${
                        paymentMethod === 'cod'
                          ? 'border-[#8B1E2B] bg-[#FDF3F4] font-semibold text-[#8B1E2B]'
                          : 'border-[#DDD3C5] bg-white text-[#44403C]'
                      }`}
                    >
                      Cash on Delivery
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('upi')}
                      className={`rounded-lg border px-3 py-2.5 text-left text-xs transition ${
                        paymentMethod === 'upi'
                          ? 'border-[#8B1E2B] bg-[#FDF3F4] font-semibold text-[#8B1E2B]'
                          : 'border-[#DDD3C5] bg-white text-[#44403C]'
                      }`}
                    >
                      Pay Online (UPI / Card)
                      {!razorpayEnabled && (
                        <span className="mt-0.5 block text-[10px] font-normal text-[#78716C]">
                          Requires live gateway config
                        </span>
                      )}
                    </button>
                  </div>
                </div>

                {formError && (
                  <p className="rounded-lg bg-[#FDF3F4] px-3 py-2 text-xs font-medium text-[#8B1E2B]">
                    {formError}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 border-t border-[#EFEAE2] pt-4">
              <button
                type="submit"
                disabled={isSubmittingOrder}
                className="w-full rounded-lg bg-[#8B1E2B] px-5 py-3 text-xs font-semibold tracking-[0.16em] text-white uppercase transition hover:bg-[#6E1520] disabled:opacity-60"
              >
                {isSubmittingOrder
                  ? 'Processing Order...'
                  : paymentMethod === 'upi'
                    ? `Pay & Place Order · ₹${estimatedTotal.toLocaleString('en-IN')}`
                    : `Place Order · ₹${estimatedTotal.toLocaleString('en-IN')}`}
              </button>
            </div>
          </form>
        ) : items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#E8DFD3] bg-[#FAF7F2] text-[#8B1E2B]">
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
            <h3 className="mt-4 font-serif text-2xl font-semibold text-[#1C1917]">
              Your shopping bag is empty
            </h3>
            <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#78716C]">
              Explore handcrafted Antique Kemp, Zircon, Kundan, and 92.5 Silver
              pieces to add them to your bag.
            </p>
            <Link
              href="/collections/all?sort_by=created-descending"
              onClick={handleClose}
              className="mt-6 rounded-lg bg-[#8B1E2B] px-6 py-3 text-xs font-semibold tracking-[0.16em] text-white uppercase transition hover:bg-[#6E1520]"
            >
              Explore Collections
            </Link>
          </div>
        ) : (
          <>
            {/* Items list */}
            <div className="flex-1 divide-y divide-[#F0EAE2] overflow-y-auto px-5 py-2">
              {items.map((item) => {
                const productUrl = `/collections/${item.categorySlug}/products/${item.slug}`
                const maxQty = Math.max(1, item.stockQuantity || item.quantity)
                const hasDiscount = item.mrp !== null && item.mrp > item.price

                return (
                  <div key={item.id} className="flex gap-3.5 py-4">
                    <Link
                      href={productUrl}
                      onClick={handleClose}
                      className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E8DFD3] bg-[#FAF7F2] p-1.5"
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
                          className="h-6 w-6 rounded-full ring-2 ring-[#E8DFD3]"
                          style={{ backgroundColor: item.swatch }}
                        />
                      )}
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={productUrl}
                            onClick={handleClose}
                            className="line-clamp-2 font-serif text-base leading-snug font-semibold text-[#1C1917] hover:text-[#8B1E2B]"
                          >
                            {item.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            aria-label={`Remove ${item.name} from bag`}
                            className="shrink-0 text-[11px] font-medium text-[#78716C] hover:text-[#8B1E2B]"
                          >
                            Remove
                          </button>
                        </div>

                        <p className="mt-0.5 text-[11px] text-[#78716C]">
                          {item.finish} · SKU: {item.sku}
                        </p>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center rounded-lg border border-[#DDD3C5] bg-[#FAF7F2]">
                          <button
                            type="button"
                            aria-label={`Decrease quantity of ${item.name}`}
                            onClick={() =>
                              updateQuantity(item.id, item.quantity - 1)
                            }
                            className="px-2.5 py-1 text-xs font-semibold text-[#1C1917] hover:text-[#8B1E2B]"
                          >
                            −
                          </button>
                          <span className="min-w-6 text-center text-xs font-semibold text-[#1C1917]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label={`Increase quantity of ${item.name}`}
                            disabled={item.quantity >= maxQty}
                            onClick={() =>
                              updateQuantity(item.id, item.quantity + 1)
                            }
                            className="px-2.5 py-1 text-xs font-semibold text-[#1C1917] hover:text-[#8B1E2B] disabled:opacity-40"
                          >
                            +
                          </button>
                        </div>

                        <div className="text-right">
                          <span className="text-sm font-bold text-[#1C1917]">
                            ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                          </span>
                          {hasDiscount && item.mrp !== null && (
                            <span className="ml-1.5 text-[11px] text-[#A8A29E] line-through">
                              ₹{(item.mrp * item.quantity).toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Totals & Actions Footer */}
            <div className="border-t border-[#E8DFD3] bg-[#FCFBF9] px-5 py-4">
              <div className="space-y-1.5 text-xs text-[#57534E]">
                <div className="flex items-center justify-between">
                  <span>{totalSavings > 0 ? 'Total MRP' : 'Subtotal'}</span>
                  <span className="font-medium text-[#1C1917]">
                    ₹{(totalSavings > 0 ? totalMrp : subtotal).toLocaleString('en-IN')}
                  </span>
                </div>
                {totalSavings > 0 && (
                  <div className="flex items-center justify-between text-[#166534]">
                    <span>Discount on MRP</span>
                    <span className="font-semibold">
                      -₹{totalSavings.toLocaleString('en-IN')}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span>Shipping</span>
                  <span
                    className={
                      shippingFee === 0
                        ? 'font-semibold text-[#166534]'
                        : 'font-medium text-[#1C1917]'
                    }
                  >
                    {shippingFee === 0 ? 'FREE' : `₹${shippingFee}`}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-[#EFEAE2] pt-2 text-sm font-bold text-[#1C1917]">
                  <span>Estimated Total</span>
                  <span>₹{estimatedTotal.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <button
                  type="button"
                  onClick={handleOpenCheckout}
                  className="w-full rounded-lg bg-[#8B1E2B] px-5 py-3 text-xs font-semibold tracking-[0.16em] text-white uppercase transition hover:bg-[#6E1520]"
                >
                  Proceed to Checkout
                </button>
                <a
                  href={buildWhatsAppUrl(
                    buildBagWhatsAppMessage(items, estimatedTotal)
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#128C7E]/40 bg-[#ECFDF5] px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#065F46] uppercase transition hover:border-[#128C7E] hover:bg-[#D1FAE5]"
                >
                  <WhatsAppIcon className="h-4 w-4 text-[#16A34A]" />
                  <span>Order via WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full rounded-lg border border-[#DDD3C5] bg-white px-5 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#44403C] uppercase transition hover:border-[#8B1E2B] hover:text-[#8B1E2B]"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
