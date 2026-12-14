import type { Metadata } from 'next'
import { PolicyPageLayout } from '@/app/components/policy-page-layout'

export const metadata: Metadata = {
  title: 'Refund & Return Policy',
  description:
    '15-day easy returns, order cancellations, and refund timelines for Aarki Fashion.',
}

export default function RefundPolicyPage() {
  return (
    <PolicyPageLayout
      eyebrow="15-Day Easy Returns"
      title="Refund, Return & Cancellation Policy"
      subtitle="Shop with confidence — easy cancellations before dispatch and 15-day returns on unused jewellery."
      sections={[
        {
          heading: '1. Order Cancellation',
          body: (
            <p>
              You can cancel your order directly from the{' '}
              <strong>Placed Orders</strong> page while its status is{' '}
              <em>Confirmed</em> or <em>Preparing</em>. Once an order is marked{' '}
              <em>Shipped</em>, it cannot be cancelled.
            </p>
          ),
        },
        {
          heading: '2. 15-Day Easy Returns',
          body: (
            <p>
              Unused jewellery in original packaging with intact tags may be
              returned or exchanged within <strong>15 days</strong> of delivery.
              For damaged or incorrect items, please share an unboxing photo
              via WhatsApp Concierge or Contact Us within 48 hours of delivery.
            </p>
          ),
        },
        {
          heading: '3. Refund Timelines',
          body: (
            <p>
              Approved refunds for prepaid Razorpay orders (UPI / Card) are
              credited back to your original payment method within{' '}
              <strong>5–7 business days</strong>.
            </p>
          ),
        },
      ]}
    />
  )
}
