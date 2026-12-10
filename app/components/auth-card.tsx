import type { ReactNode } from 'react'
import { StorefrontHeader } from './storefront-header'

type AuthCardProps = {
  eyebrow?: string
  title: string
  subtitle: string
  children: ReactNode
}

/** Boutique split-screen authentication shell inspired by luxury Indian jewellery storefronts. */
export function AuthCard({
  eyebrow = 'Member Access',
  title,
  subtitle,
  children,
}: AuthCardProps) {
  return (
    <div className="flex flex-1 flex-col bg-[#FAF7F2] font-sans text-[#1C1917]">
      <StorefrontHeader activeRoute="login" />

      <div className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <main className="grid w-full max-w-5xl overflow-hidden rounded-2xl border border-[#E8DFD3] bg-white shadow-[0_20px_60px_-28px_rgba(28,25,23,0.22)] md:grid-cols-[1.05fr_1fr]">
          {/* Editorial luxury jewellery showcase panel */}
          <aside className="relative hidden flex-col justify-between overflow-hidden bg-linear-to-br from-[#5B1019] via-[#7A1824] to-[#460B12] p-10 text-[#FAF7F2] md:flex">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-4 rounded-xl border border-[#C59B4F]/35"
            />
            <svg
              aria-hidden="true"
              viewBox="0 0 400 400"
              fill="none"
              className="pointer-events-none absolute -right-24 -bottom-24 h-96 w-96 text-[#E5C687]/15"
            >
              <circle cx="200" cy="200" r="170" stroke="currentColor" strokeWidth="1" />
              <circle
                cx="200"
                cy="200"
                r="138"
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="4 6"
              />
              <circle cx="200" cy="200" r="98" stroke="currentColor" strokeWidth="1" />
              <path
                d="M200 30 L220 180 L370 200 L220 220 L200 370 L180 220 L30 200 L180 180 Z"
                stroke="currentColor"
                strokeWidth="0.9"
              />
            </svg>

            <div className="relative z-10 space-y-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#E5C687]/35 bg-white/5 px-3 py-1 text-[10px] font-medium tracking-[0.22em] text-[#E5C687] uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E5C687]" />
                The Festive Edit
              </span>
            </div>

            <div className="relative z-10 my-auto py-8">
              <div className="mb-5 flex items-center gap-3 text-[#E5C687]">
                <span className="h-px w-8 bg-[#E5C687]/60" />
                <span className="text-[11px] font-medium tracking-[0.24em] uppercase">
                  Heritage Craftsmanship
                </span>
              </div>
              <h2 className="font-serif text-4xl leading-tight font-semibold tracking-tight text-white">
                Timeless radiance for every celebration.
              </h2>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#F5EDE2]/80">
                Sign in to curate bridal wishlists, track boutique orders, and
                unlock early previews of our Antique, Kundan, and Zircon
                collections.
              </p>
            </div>

            <div className="relative z-10 grid grid-cols-3 gap-3 border-t border-[#E5C687]/20 pt-5 text-left">
              <div>
                <p className="font-serif text-lg font-semibold text-[#E5C687]">
                  92.5
                </p>
                <p className="text-[10px] tracking-[0.14em] text-[#F5EDE2]/75 uppercase">
                  Certified Silver
                </p>
              </div>
              <div>
                <p className="font-serif text-lg font-semibold text-[#E5C687]">
                  100+
                </p>
                <p className="text-[10px] tracking-[0.14em] text-[#F5EDE2]/75 uppercase">
                  Boutiques
                </p>
              </div>
              <div>
                <p className="font-serif text-lg font-semibold text-[#E5C687]">
                  15 Days
                </p>
                <p className="text-[10px] tracking-[0.14em] text-[#F5EDE2]/75 uppercase">
                  Easy Returns
                </p>
              </div>
            </div>
          </aside>

          {/* Form panel */}
          <section className="flex flex-col justify-center p-7 sm:p-10">
            <div className="mb-6 space-y-1.5">
              <p className="text-[11px] font-semibold tracking-[0.22em] text-[#8B1E2B] uppercase">
                {eyebrow}
              </p>
              <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#1C1917]">
                {title}
              </h1>
              <p className="text-sm text-[#57534E]">{subtitle}</p>
            </div>

            {children}

            <div className="mt-7 border-t border-[#EFE8DE] pt-4 text-center text-[11px] text-[#78716C]">
              Protected boutique access · Need help? Contact{' '}
              <span className="font-medium text-[#8B1E2B]">
                Concierge Support
              </span>
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}
