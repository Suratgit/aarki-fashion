import type { Metadata } from 'next'
import { PolicyPageLayout } from '@/app/components/policy-page-layout'

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'Learn how Aarki Fashion collects, uses, and protects your personal information and payment data.',
}

export default function PrivacyPolicyPage() {
  return (
    <PolicyPageLayout
      eyebrow="Legal & Privacy"
      title="Privacy Policy"
      subtitle="How Aarki Fashion collects, stores, and safeguards your personal information when you browse or shop with us."
      sections={[
        {
          heading: '1. Information We Collect',
          body: (
            <p>
              When you register, place an order, or submit a contact inquiry on
              Aarki Fashion, we collect your name, email address, phone number,
              delivery address, and pincode solely to fulfill your orders and
              provide customer support.
            </p>
          ),
        },
        {
          heading: '2. Payment Security',
          body: (
            <p>
              Online payments (UPI, Cards, NetBanking) are processed securely
              through Razorpay. Aarki Fashion does not store your card numbers,
              CVV, or UPI PINs on our servers.
            </p>
          ),
        },
        {
          heading: '3. How We Use Your Data',
          body: (
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Processing and delivering your jewellery orders.</li>
              <li>Sending order confirmations, shipping updates, and invoices.</li>
              <li>Saving your wishlist, shopping bag, and delivery addresses.</li>
              <li>Responding to customer care inquiries and return requests.</li>
            </ul>
          ),
        },
        {
          heading: '4. Data Protection & Contact',
          body: (
            <p>
              Your account data is protected with encrypted authentication and
              Row Level Security. For privacy requests or data deletion, reach
              us via our Contact Us page or visit our Surat boutique at E-302,
              Shreepad Antillia, L.P. Savani Road, Surat - 395009.
            </p>
          ),
        },
      ]}
    />
  )
}
