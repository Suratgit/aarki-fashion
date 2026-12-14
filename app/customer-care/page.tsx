import type { Metadata } from 'next'
import Link from 'next/link'
import { PolicyPageLayout } from '@/app/components/policy-page-layout'

export const metadata: Metadata = {
  title: 'Customer Care & FAQ',
  description:
    'Jewellery care guide, order tracking, return help, and frequently asked questions at Aarki Fashion.',
}

export default function CustomerCarePage() {
  return (
    <PolicyPageLayout
      eyebrow="Concierge & Support"
      title="Customer Care & FAQ"
      subtitle="Everything you need to know about caring for your jewellery, tracking orders, and reaching our boutique team."
      sections={[
        {
          heading: '1. Jewellery Care Guide',
          body: (
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                Keep Antique Kemp, Kundan, and Zircon pieces away from direct
                perfume, hairspray, and water.
              </li>
              <li>
                Store each piece individually in the provided airtight pouch or
                soft-lined box after wiping with a dry cotton cloth.
              </li>
            </ul>
          ),
        },
        {
          heading: '2. Quick Self-Service',
          body: (
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Link
                href="/orders"
                className="rounded-lg border border-[#DDD3C5] bg-[#FAF7F2] px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:border-[#8B1E2B] hover:text-[#8B1E2B]"
              >
                Track Placed Orders →
              </Link>
              <Link
                href="/account"
                className="rounded-lg border border-[#DDD3C5] bg-[#FAF7F2] px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:border-[#8B1E2B] hover:text-[#8B1E2B]"
              >
                Manage Saved Addresses →
              </Link>
              <Link
                href="/contact-us"
                className="rounded-lg border border-[#DDD3C5] bg-[#FAF7F2] px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:border-[#8B1E2B] hover:text-[#8B1E2B]"
              >
                Send an Inquiry →
              </Link>
            </div>
          ),
        },
        {
          heading: '3. Boutique Locations',
          body: (
            <div className="space-y-2">
              <p>
                <strong>Surat Flagship:</strong> E-302, Shreepad Antillia, Near
                Raj Corner, L.P. Savani Road, Surat - 395009
              </p>
              <p>
                <strong>Vadodara Boutique:</strong> Vatika Bunglows, Near
                D-Mart, Vishram Nagar, Kalyan Nagar, Diwalipura, Vadodara,
                Gujarat 390007
              </p>
            </div>
          ),
        },
      ]}
    />
  )
}
