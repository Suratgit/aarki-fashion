import type { Metadata } from 'next'
import Link from 'next/link'
import { ContactInquiryForm } from '@/app/components/contact-inquiry-form'
import { StorefrontFooter } from '@/app/components/storefront-footer'
import { StorefrontHeader } from '@/app/components/storefront-header'

export const metadata: Metadata = {
  title: 'Contact Us',
  description:
    'Visit Aarki Fashion studios in Surat (L.P. Savani Road) and Vadodara (Diwalipura), or message our concierge for bridal styling and order support.',
}

const STUDIO_LOCATIONS = [
  {
    id: 'surat',
    badge: 'Flagship Studio',
    city: 'Surat, Gujarat',
    title: 'Aarki Fashion — Surat Studio',
    address:
      'E-302, Shreepad Antillia, Near Raj Corner, L.P. Savani Road, Surat - 395009',
    landmark: 'Near Raj Corner · L.P. Savani Road',
    hours: 'Monday – Sunday · 10:30 AM – 8:30 PM',
    services: 'Bridal Kundan Trials · Antique Kemp · Custom Trousseau Sets',
    mapsUrl:
      'https://www.google.com/maps/search/?api=1&query=E-302%2C+Shreepad+Antillia%2C+Near+Raj+Corner%2C+L.P.+Savani+Road%2C+Surat+395009',
  },
  {
    id: 'vadodara',
    badge: 'Boutique Atelier',
    city: 'Vadodara, Gujarat',
    title: 'Aarki Fashion — Vadodara Studio',
    address:
      'Vatika bunglows, Near D-Mart, Vishram Nagar, Kalyan Nagar, Diwalipura, Vadodara, Gujarat 390007',
    landmark: 'Near D-Mart · Vishram Nagar, Diwalipura',
    hours: 'Monday – Sunday · 10:30 AM – 8:30 PM',
    services: 'Zircon Collection · 92.5 Hallmarked Silver · Festive Styling',
    mapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Vatika+bunglows%2C+Near+D-Mart%2C+Vishram+Nagar%2C+Kalyan+Nagar%2C+Diwalipura%2C+Vadodara%2C+Gujarat+390007',
  },
] as const

const SUPPORT_CARDS = [
  {
    title: 'Bridal Concierge',
    description:
      'Book a guided preview for Muhurtham Kemp sets, bridal chokers, and coordinated sangeet silhouettes.',
  },
  {
    title: 'Order & Delivery Help',
    description:
      'Free pan-India shipping above Rs 499 with protective velvet box packaging and easy 15-day exchanges.',
  },
  {
    title: 'Corporate & Gifting',
    description:
      'Curated festive boxes for wedding return favours, family celebrations, and milestone gifting.',
  },
] as const

/** Professional Contact Us page showcasing Surat & Vadodara studio addresses and interactive inquiry form. */
export default function ContactUsPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-[#FAF7F2] text-[#1C1917]">
      <StorefrontHeader activeRoute="home" />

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
            <span className="font-medium text-[#1C1917]">Contact Us</span>
          </nav>
        </div>

        {/* Hero Banner */}
        <section className="relative overflow-hidden bg-linear-to-r from-[#2D081D] via-[#681242] to-[#3B0B24] text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 rounded-2xl border border-[#C59B4F]/25 sm:inset-5"
          />

          <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <div className="max-w-2xl space-y-4">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#E5C687]/40 bg-white/10 px-3.5 py-1 text-[10px] font-semibold tracking-[0.22em] text-[#F5DFA9] uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E5C687]" />
                Visit Our Studios · Gujarat
              </span>
              <h1 className="font-serif text-4xl leading-[1.08] font-semibold tracking-tight sm:text-5xl">
                We&apos;d Love to Welcome You at Aarki Fashion
              </h1>
              <p className="text-sm leading-relaxed text-white/85 sm:text-base">
                Walk into our Surat or Vadodara studios to try our Antique Kemp,
                Bridal Kundan, Zircon, and 92.5 Silver collections in person, or
                reach out below for personalised styling assistance.
              </p>
            </div>
          </div>
        </section>

        {/* Addresses + Inquiry Form */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="grid items-start gap-8 lg:grid-cols-[0.95fr_1.05fr]">
            {/* Studio Address Cards */}
            <div className="space-y-5">
              <div>
                <span className="text-[11px] font-semibold tracking-[0.22em] text-[#8B1E2B] uppercase">
                  Studio Addresses
                </span>
                <h2 className="mt-1.5 font-serif text-3xl font-semibold text-[#1C1917]">
                  Our Gujarat Studios
                </h2>
              </div>

              {STUDIO_LOCATIONS.map((studio) => (
                <article
                  key={studio.id}
                  className="rounded-2xl border border-[#E8DFD3] bg-white p-6 transition hover:border-[#C59B4F]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold tracking-[0.18em] text-[#8B1E2B] uppercase">
                      {studio.city}
                    </span>
                    <span className="rounded-full border border-[#E8DFD3] bg-[#FAF7F2] px-3 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-[#57534E] uppercase">
                      {studio.badge}
                    </span>
                  </div>

                  <h3 className="mt-2.5 font-serif text-2xl font-semibold text-[#1C1917]">
                    {studio.title}
                  </h3>

                  <address className="mt-2.5 text-sm leading-relaxed font-medium text-[#292524] not-italic">
                    {studio.address}
                  </address>

                  <div className="mt-4 space-y-1.5 border-t border-[#F0EAE2] pt-3.5 text-xs text-[#57534E]">
                    <p>
                      <span className="font-semibold text-[#1C1917]">
                        Landmark:{' '}
                      </span>
                      {studio.landmark}
                    </p>
                    <p>
                      <span className="font-semibold text-[#1C1917]">
                        Hours:{' '}
                      </span>
                      {studio.hours}
                    </p>
                    <p>
                      <span className="font-semibold text-[#1C1917]">
                        Specialties:{' '}
                      </span>
                      {studio.services}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2.5">
                    <a
                      href={studio.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#8B1E2B] px-4 py-2 text-xs font-semibold tracking-[0.12em] text-white uppercase transition hover:bg-[#6E1520]"
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.8}
                        className="h-3.5 w-3.5"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"
                        />
                      </svg>
                      <span>View on Google Maps</span>
                    </a>
                    <Link
                      href="/collections/all?sort_by=created-descending"
                      className="inline-flex items-center rounded-lg border border-[#DDD3C5] bg-[#FAF7F2] px-4 py-2 text-xs font-semibold tracking-[0.12em] text-[#1C1917] uppercase transition hover:border-[#8B1E2B] hover:text-[#8B1E2B]"
                    >
                      Browse Catalog
                    </Link>
                  </div>
                </article>
              ))}
            </div>

            {/* Interactive Contact Inquiry Form */}
            <ContactInquiryForm />
          </div>
        </section>

        {/* Concierge Support Strip */}
        <section className="border-t border-[#E8DFD3] bg-white py-12 sm:py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid gap-5 md:grid-cols-3">
              {SUPPORT_CARDS.map((card) => (
                <div
                  key={card.title}
                  className="rounded-2xl border border-[#E8DFD3] bg-[#FAF7F2] p-6"
                >
                  <h3 className="font-serif text-xl font-semibold text-[#1C1917]">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#57534E] sm:text-sm">
                    {card.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <StorefrontFooter />
    </div>
  )
}
