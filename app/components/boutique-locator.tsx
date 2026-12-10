'use client'

import { useState } from 'react'
import { BOUTIQUE_CITIES, CUSTOMER_REVIEWS } from '@/app/data/storefront'

/** Store locator by city and verified customer testimonials. */
export function BoutiqueLocator() {
  const [selectedCity, setSelectedCity] = useState(BOUTIQUE_CITIES[0].city)
  const activeBoutique =
    BOUTIQUE_CITIES.find((b) => b.city === selectedCity) ?? BOUTIQUE_CITIES[0]

  return (
    <section
      id="boutiques"
      className="mx-auto max-w-6xl space-y-14 px-4 py-14 sm:px-6"
    >
      {/* Store Locator */}
      <div className="rounded-2xl border border-[#E8DFD3] bg-white p-7 sm:p-10">
        <div className="grid items-center gap-8 md:grid-cols-[1.15fr_0.85fr]">
          <div>
            <span className="text-[11px] font-semibold tracking-[0.22em] text-[#8B1E2B] uppercase">
              Experience In Person
            </span>
            <h2 className="mt-1.5 font-serif text-3xl font-semibold tracking-tight text-[#1C1917] sm:text-4xl">
              Visit Our 100+ Boutiques
            </h2>
            <p className="mt-2 max-w-lg text-sm text-[#57534E]">
              Try on bridal Kundan sets, antique Kemp harams, and 92.5 silver
              collections with our in-store stylists across India.
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              {BOUTIQUE_CITIES.map((item) => {
                const active = item.city === selectedCity
                return (
                  <button
                    key={item.city}
                    type="button"
                    onClick={() => setSelectedCity(item.city)}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-[#8B1E2B] text-white'
                        : 'border border-[#DDD3C5] bg-[#FAF7F2] text-[#44403C] hover:border-[#8B1E2B] hover:text-[#8B1E2B]'
                    }`}
                  >
                    {item.city}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="rounded-xl border border-[#E8DFD3] bg-[#FAF7F2] p-6">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold tracking-[0.18em] text-[#8B1E2B] uppercase">
                {activeBoutique.city}
              </span>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#57534E] ring-1 ring-[#E8DFD3]">
                {activeBoutique.storesCount} Stores
              </span>
            </div>
            <h3 className="mt-2 font-serif text-2xl font-semibold text-[#1C1917]">
              {activeBoutique.flagship}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
              {activeBoutique.address}
            </p>
            <p className="mt-3 text-xs font-medium text-[#1C1917]">
              {activeBoutique.hours}
            </p>
          </div>
        </div>
      </div>

      {/* Customer Reviews */}
      <div>
        <div className="mb-8 text-center">
          <span className="text-[11px] font-semibold tracking-[0.22em] text-[#8B1E2B] uppercase">
            Trusted By 20 Lakh+ Shoppers
          </span>
          <h2 className="mt-1.5 font-serif text-3xl font-semibold tracking-tight text-[#1C1917] sm:text-4xl">
            Stories &amp; Celebrations
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {CUSTOMER_REVIEWS.map((review) => (
            <blockquote
              key={review.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E8DFD3] bg-white p-6"
            >
              <div>
                <p className="text-xs tracking-[0.18em] text-[#C59B4F]">
                  ★★★★★
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[#44403C]">
                  “{review.quote}”
                </p>
              </div>
              <footer className="mt-5 border-t border-[#F0EAE1] pt-3.5 text-xs">
                <p className="font-semibold text-[#1C1917]">
                  {review.author} ·{' '}
                  <span className="font-normal text-[#78716C]">
                    {review.city}
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-[#8B1E2B]">
                  {review.item}
                </p>
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  )
}
