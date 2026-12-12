import type { Metadata } from 'next'
import Link from 'next/link'
import { StorefrontFooter } from '@/app/components/storefront-footer'
import { StorefrontHeader } from '@/app/components/storefront-header'

export const metadata: Metadata = {
  title: 'About Us',
  description:
    'Discover the story, craftsmanship, and promise behind Aarki Fashion — handcrafted Antique Kemp, Kundan, Zircon, and 92.5 Silver jewellery.',
}

const BRAND_MILESTONES = [
  {
    value: '100+',  
    label: 'Boutique Studios',
    detail: 'Curated bridal & festive destinations across India.',
  },
  {
    value: 'Thousands of',
    label: 'Happy Shoppers',
    detail: 'Trusted for weddings, festivals, and everyday wear.',
  },
  {
    value: '15-Day',
    label: 'Easy Returns',
    detail: 'Simple doorstep exchanges with protective packaging.',
  },
  {
    value: '100%',
    label: 'Skin-Safe Polish',
    detail: 'Nickel-free, hypoallergenic finishes crafted for comfort.',
  },
] as const

const SIGNATURE_LINES = [
  {
    name: 'Antique Kemp & Temple',
    accent: '#9A6F2B',
    summary:
      'South Indian temple iconography plated in warm antique gold with ruby-emerald Kemp cabochons.',
    href: '/#collections',
  },
  {
    name: 'Bridal Kundan Edit',
    accent: '#8B1E2B',
    summary:
      'Heirloom chokers, rani haars, and maang tikkas set with luminous kundan stones and freshwater-look pearls.',
    href: '/#wedding-store',
  },
  {
    name: 'Cocktail Zircon',
    accent: '#64748B',
    summary:
      'Precision-faceted cubic zirconia in rhodium and rose-gold tones designed to catch evening light.',
    href: '/collections/all?sort_by=created-descending',
  },
  {
    name: '92.5 Hallmarked Silver',
    accent: '#475569',
    summary:
      'Handcrafted sterling silver oxidized jhumkas, anklets, and delicate everyday staples certified for purity.',
    href: '/#collections',
  },
] as const

const CRAFT_PILLARS = [
  {
    step: '01',
    title: 'Karigar Artistry',
    description:
      'Every motif begins on paper in our design studio before master artisans hand-cast, engrave, and set each stone for crisp heirloom detail.',
  },
  {
    step: '02',
    title: 'Featherlight Comfort',
    description:
      'Great celebration jewellery should feel effortless from morning Muhurtham to reception nights. We engineer weight-balanced backs and smooth skin-facing clasps.',
  },
  {
    step: '03',
    title: 'Curated Care & Packaging',
    description:
      'Your pieces arrive cushioned in moisture-guarded velvet pouches and gift-ready boxes alongside tarnish-protection care guidance.',
  },
] as const

/** Luxury editorial About Us page aligned with Aarki Fashion storefront design. */
export default function AboutUsPage() {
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
            <span className="font-medium text-[#1C1917]">About Us</span>
          </nav>
        </div>

        {/* Hero Banner */}
        <section className="relative overflow-hidden bg-linear-to-r from-[#2D081D] via-[#681242] to-[#3B0B24] text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 rounded-2xl border border-[#C59B4F]/25 sm:inset-5"
          />

          <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
            <div className="max-w-2xl space-y-5">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#E5C687]/40 bg-white/10 px-3.5 py-1 text-[10px] font-semibold tracking-[0.22em] text-[#F5DFA9] uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E5C687]" />
                Our Heritage &amp; Craft
              </span>

              <h1 className="font-serif text-4xl leading-[1.08] font-semibold tracking-tight sm:text-5xl">
                Timeless Indian Jewellery, Crafted for Today&apos;s Celebrations
              </h1>

              <p className="text-sm leading-relaxed text-white/85 sm:text-base">
                Aarki Fashion brings regal temple workmanship, luminous Bridal
                Kundan, sparkling Zircon, and 92.5 Hallmarked Silver together
                under one roof—crafted with the poise of fine jewellery and the
                versatility of your modern wardrobe.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/collections/all?sort_by=created-descending"
                  className="rounded-lg bg-[#E5C687] px-6 py-3 text-xs font-semibold tracking-[0.16em] text-[#1C1917] uppercase transition hover:bg-[#F1D8A4]"
                >
                  Explore Collections
                </Link>
                <Link
                  href="/#boutiques"
                  className="rounded-lg border border-white/35 bg-white/5 px-6 py-3 text-xs font-semibold tracking-[0.16em] text-white uppercase transition hover:bg-white/15"
                >
                  Locate Our Stores
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Brand Milestones */}
        <section className="border-b border-[#E8DFD3] bg-white">
          <div className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-4 py-10 sm:px-6 lg:grid-cols-4 lg:gap-6">
            {BRAND_MILESTONES.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-[#EFEAE2] bg-[#FAF7F2] p-5 text-center sm:p-6"
              >
                <p className="font-serif text-3xl font-semibold text-[#8B1E2B] sm:text-4xl">
                  {stat.value}
                </p>
                <p className="mt-1.5 text-xs font-semibold tracking-[0.14em] text-[#1C1917] uppercase">
                  {stat.label}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
                  {stat.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Story & Signature Lines */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="grid items-start gap-10 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="space-y-5">
              <div>
                <span className="text-[11px] font-semibold tracking-[0.22em] text-[#8B1E2B] uppercase">
                  The Aarki Story
                </span>
                <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#1C1917] sm:text-4xl">
                  Designed to Honour Tradition Without Waiting for a Locker Key
                </h2>
              </div>

              <p className="text-sm leading-relaxed text-[#44403C] sm:text-base">
                Every milestone deserves jewellery that looks and feels
                extraordinary. We founded Aarki Fashion with a clear belief:
                women shouldn&apos;t have to compromise between ornate heirloom
                aesthetics and effortless wearability.
              </p>

              <p className="text-sm leading-relaxed text-[#57534E]">
                From grand bridal trousseaus and festive puja mornings to sleek
                reception gowns and everyday workwear, our design atelier
                curates silhouettes across Antique Kemp, Kundan, Zircon, and
                pure 92.5 Silver. Each collection undergoes multi-stage finish
                checks for lasting sheen, secure clasps, and skin-friendly
                comfort.
              </p>

              <div className="rounded-2xl border border-[#E8DFD3] bg-white p-6">
                <p className="font-serif text-lg font-semibold italic text-[#8B1E2B]">
                  &ldquo;Jewellery is never just an accessory—it is the finishing
                  embrace of your happiest memories.&rdquo;
                </p>
                <p className="mt-2 text-xs font-medium tracking-[0.12em] text-[#78716C] uppercase">
                  Aarki Fashion Design Atelier
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E8DFD3] bg-white p-6 sm:p-8">
              <span className="text-[11px] font-semibold tracking-[0.22em] text-[#8B1E2B] uppercase">
                Signature Collections
              </span>
              <h3 className="mt-1.5 font-serif text-2xl font-semibold text-[#1C1917]">
                Four Craft Traditions Under One Roof
              </h3>

              <div className="mt-6 space-y-4">
                {SIGNATURE_LINES.map((line) => (
                  <Link
                    key={line.name}
                    href={line.href}
                    className="group block rounded-xl border border-[#EFEAE2] bg-[#FAF7F2] p-4 transition hover:border-[#C59B4F] hover:bg-white"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: line.accent }}
                        />
                        <h4 className="font-serif text-lg font-semibold text-[#1C1917] group-hover:text-[#8B1E2B]">
                          {line.name}
                        </h4>
                      </div>
                      <span className="text-xs font-semibold text-[#8B1E2B] transition group-hover:translate-x-0.5">
                        Explore →
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
                      {line.summary}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Craftsmanship Pillars */}
        <section className="border-t border-[#E8DFD3] bg-white py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-[11px] font-semibold tracking-[0.22em] text-[#8B1E2B] uppercase">
                Our Promise
              </span>
              <h2 className="mt-1.5 font-serif text-3xl font-semibold tracking-tight text-[#1C1917] sm:text-4xl">
                What Sets Every Piece Apart
              </h2>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {CRAFT_PILLARS.map((pillar) => (
                <article
                  key={pillar.step}
                  className="rounded-2xl border border-[#E8DFD3] bg-[#FAF7F2] p-6 sm:p-7"
                >
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#C59B4F]/60 bg-white font-serif text-sm font-semibold text-[#8B1E2B]">
                    {pillar.step}
                  </span>
                  <h3 className="mt-4 font-serif text-2xl font-semibold text-[#1C1917]">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#57534E] sm:text-sm">
                    {pillar.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-[#E8DFD3] bg-white p-7 sm:flex-row sm:items-center sm:p-10">
            <div className="max-w-xl">
              <span className="text-[11px] font-semibold tracking-[0.22em] text-[#8B1E2B] uppercase">
                Visit or Shop Online
              </span>
              <h2 className="mt-1.5 font-serif text-2xl font-semibold text-[#1C1917] sm:text-3xl">
                Find Your Next Signature Piece Today
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#57534E] sm:text-sm">
                Enjoy free pan-India shipping above Rs 499, curated bridal
                styling in over 100 boutiques, and effortless doorstep delivery.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/collections/all?sort_by=created-descending"
                className="rounded-lg bg-[#8B1E2B] px-5 py-3 text-xs font-semibold tracking-[0.15em] text-white uppercase transition hover:bg-[#6E1520]"
              >
                Shop All Jewellery
              </Link>
              <Link
                href="/#wedding-store"
                className="rounded-lg border border-[#DDD3C5] bg-[#FAF7F2] px-5 py-3 text-xs font-semibold tracking-[0.15em] text-[#1C1917] uppercase transition hover:border-[#8B1E2B] hover:text-[#8B1E2B]"
              >
                Bridal Store
              </Link>
            </div>
          </div>
        </section>
      </main>

      <StorefrontFooter />
    </div>
  )
}
