import type { Metadata } from 'next'
import { PolicyPageLayout } from '@/app/components/policy-page-layout'

export const metadata: Metadata = {
  title: 'Shipping Policy',
  description:
    'Free shipping across India above Rs 499, dispatch timelines, and delivery tracking at Aarki Fashion.',
}

export default function ShippingPolicyPage() {
  return (
    <PolicyPageLayout
      eyebrow="Delivery & Dispatch"
      title="Shipping & Delivery Policy"
      subtitle="Pan-India insured jewellery delivery from our Surat & Vadodara ateliers."
      sections={[
        {
          heading: '1. Shipping Charges',
          body: (
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Orders ₹499 and above:</strong> Free standard shipping
                anywhere in India.
              </li>
              <li>
                <strong>Orders below ₹499:</strong> Flat ₹49 standard shipping
                fee.
              </li>
            </ul>
          ),
        },
        {
          heading: '2. Dispatch & Delivery Timelines',
          body: (
            <p>
              In-stock jewellery is quality-checked, cushioned in protective
              pouches, and dispatched within <strong>24–48 business hours</strong>
              . Standard delivery takes <strong>3–7 business days</strong>{' '}
              depending on your pincode.
            </p>
          ),
        },
        {
          heading: '3. Order Tracking',
          body: (
            <p>
              Signed-in members can view live order status (Confirmed,
              Preparing, Shipped, Delivered) anytime from the{' '}
              <strong>Placed Orders</strong> page.
            </p>
          ),
        },
      ]}
    />
  )
}
