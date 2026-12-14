import Link from 'next/link'
import type { ReactNode } from 'react'
import { StorefrontFooter } from './storefront-footer'
import { StorefrontHeader } from './storefront-header'

export type PolicySection = {
  heading: string
  body: ReactNode
}

type PolicyPageLayoutProps = {
  eyebrow: string
  title: string
  subtitle: string
  lastUpdated?: string
  sections: PolicySection[]
}

const POLICY_LINKS = [
  { href: '/customer-care', label: 'Customer Care & FAQ' },
  { href: '/shipping-policy', label: 'Shipping Policy' },
  { href: '/refund-policy', label: 'Refund & Return Policy' },
  { href: '/privacy-policy', label: 'Privacy Policy' },
  { href: '/terms-and-conditions', label: 'Terms & Conditions' },
]

/** Shared editorial layout for Aarki Fashion legal, policy, and customer care pages. */
export function PolicyPageLayout({
  eyebrow,
  title,
  subtitle,
  lastUpdated = 'December 2026',
  sections,
}: PolicyPageLayoutProps) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-[#FAF7F2] text-[#1C1917]">
      <StorefrontHeader activeRoute="home" />

      <main className="flex-1">
        {/* Breadcrumb */}
        <div className="border-b border-[#EFEAE2] bg-white">
          <nav
            aria-label="Breadcrumb"
            className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-3 text-xs text-[#78716C] sm:px-6"
          >
            <Link href="/" className="hover:text-[#8B1E2B]">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-[#1C1917]">{title}</span>
          </nav>
        </div>

        {/* Hero */}
        <section className="relative overflow-hidden bg-linear-to-r from-[#2D081D] via-[#681242] to-[#3B0B24] text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 rounded-2xl border border-[#C59B4F]/25 sm:inset-5"
          />
          <div className="relative mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#E5C687]/40 bg-white/10 px-3.5 py-1 text-[10px] font-semibold tracking-[0.22em] text-[#F5DFA9] uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-[#E5C687]" />
              {eyebrow}
            </span>
            <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
              {title}
            </h1>
            <p className="mt-2 max-w-2xl text-xs leading-relaxed text-white/80 sm:text-sm">
              {subtitle}
            </p>
            <p className="mt-3 text-[11px] font-medium text-[#F5DFA9]">
              Last updated: {lastUpdated}
            </p>
          </div>
        </section>

        {/* Body */}
        <section className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_260px]">
          <div className="space-y-6 rounded-2xl border border-[#E8DFD3] bg-white p-6 sm:p-8">
            {sections.map((section) => (
              <div
                key={section.heading}
                className="border-b border-[#F2ECE3] pb-6 last:border-b-0 last:pb-0"
              >
                <h2 className="font-serif text-xl font-semibold text-[#1C1917] sm:text-2xl">
                  {section.heading}
                </h2>
                <div className="mt-2.5 space-y-2.5 text-xs leading-relaxed text-[#44403C] sm:text-sm">
                  {section.body}
                </div>
              </div>
            ))}
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-[#E8DFD3] bg-white p-5">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8B1E2B] uppercase">
                Help &amp; Policies
              </p>
              <ul className="mt-3 space-y-2 text-xs">
                {POLICY_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="block rounded-lg px-2.5 py-1.5 font-medium text-[#44403C] transition hover:bg-[#FAF7F2] hover:text-[#8B1E2B]"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#E8DFD3] bg-white p-5 text-xs">
              <p className="font-semibold text-[#1C1917]">Need assistance?</p>
              <p className="mt-1 leading-relaxed text-[#57534E]">
                Our Surat &amp; Vadodara boutique team is happy to help with
                orders, sizing, or returns.
              </p>
              <Link
                href="/contact-us"
                className="mt-3 inline-block rounded-lg bg-[#8B1E2B] px-4 py-2 text-[11px] font-semibold tracking-[0.12em] text-white uppercase transition hover:bg-[#6E1520]"
              >
                Contact Us
              </Link>
            </div>
          </aside>
        </section>
      </main>

      <StorefrontFooter />
    </div>
  )
}
