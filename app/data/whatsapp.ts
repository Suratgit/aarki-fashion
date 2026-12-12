import type { ProductItem } from './storefront'

export type WhatsAppBagLine = {
  name: string
  sku: string
  quantity: number
  price: number
}

/** Extracts digits from NEXT_PUBLIC_WHATSAPP_NUMBER, auto-prefixing 91 for 10-digit Indian numbers. */
export function getWhatsAppNumber(): string | null {
  const raw = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim()
  if (!raw || /x/i.test(raw)) return null
  const digits = raw.replace(/\D/g, '')
  if (digits.length === 10) return `91${digits}`
  return digits.length >= 11 ? digits : null
}

/** Returns true when a real WhatsApp recipient number is configured in env. */
export function isWhatsAppConfigured(): boolean {
  return getWhatsAppNumber() !== null
}

/** Builds a free WhatsApp Click-to-Chat URL (`wa.me`) with URL-encoded prefilled message. */
export function buildWhatsAppUrl(message: string): string {
  const phone = getWhatsAppNumber()
  const encoded = encodeURIComponent(message.trim())
  return phone
    ? `https://wa.me/${phone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`
}

export function buildProductWhatsAppMessage(product: ProductItem): string {
  return [
    'Hello Aarki Fashion!',
    `I am interested in *${product.name}* (SKU: ${product.sku}).`,
    `Finish: ${product.finish} · Price: Rs ${product.price.toLocaleString('en-IN')}.`,
    'Could you share availability and styling details?',
  ].join('\n')
}

export function buildBagWhatsAppMessage(
  items: WhatsAppBagLine[],
  total: number
): string {
  const lines = items.map(
    (item, idx) =>
      `${idx + 1}. ${item.name} (${item.sku}) × ${item.quantity} — Rs ${(
        item.price * item.quantity
      ).toLocaleString('en-IN')}`
  )
  return [
    'Hello Aarki Fashion! I would like to place an order from my bag:',
    ...lines,
    `Estimated Total: Rs ${total.toLocaleString('en-IN')}`,
  ].join('\n')
}

export function buildOrderWhatsAppMessage(order: {
  orderNumber: string
  customerName: string
  total: number
  pincode: string
}): string {
  return [
    'Hello Aarki Fashion!',
    `I have placed Order *#${order.orderNumber}* (${order.customerName}, Pincode ${order.pincode}).`,
    `Order Total: Rs ${order.total.toLocaleString('en-IN')}.`,
    'Please share dispatch updates.',
  ].join('\n')
}
