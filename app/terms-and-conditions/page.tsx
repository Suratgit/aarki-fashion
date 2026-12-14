import type { Metadata } from 'next'
import { PolicyPageLayout } from '@/app/components/policy-page-layout'

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  description:
    'Terms of use, pricing, order acceptance, and intellectual property terms for Aarki Fashion.',
}

export default function TermsAndConditionsPage() {
  return (
    <PolicyPageLayout
      eyebrow="Legal Terms"
      title="Terms & Conditions"
      subtitle="Please review the terms governing your use of the Aarki Fashion website and purchases."
      sections={[
        {
          heading: '1. General Use',
          body: (
            <p>
              By accessing or placing an order on Aarki Fashion, you agree to
              comply with these Terms &amp; Conditions. We reserve the right to
              update product availability, pricing, and policies at any time.
            </p>
          ),
        },
        {
          heading: '2. Product Craftsmanship & Pricing',
          body: (
            <p>
              Our Antique Kemp, Kundan, Zircon, and 92.5 Silver pieces are
              handcrafted. Slight variations in stone shade or finish are
              natural hallmarks of artisanal jewellery. All prices are listed in
              Indian Rupees (INR).
            </p>
          ),
        },
        {
          heading: '3. Orders & Payments',
          body: (
            <p>
              Orders are confirmed once stock is verified and payment is
              completed (for online Razorpay orders) or upon Cash on Delivery
              confirmation. We reserve the right to cancel orders in case of
              pricing errors or stock unavailability, with a full refund for
              prepaid orders.
            </p>
          ),
        },
        {
          heading: '4. Governing Law',
          body: (
            <p>
              These terms are governed by the laws of India, with jurisdiction
              in Surat, Gujarat.
            </p>
          ),
        },
      ]}
    />
  )
}
