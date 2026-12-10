'use client'

import Link from 'next/link'
import { useState } from 'react'
import { WEDDING_RITUALS } from '@/app/data/storefront'

/** Ritual-based bridal jewellery curation inspired by Kushal's Wedding Store. */
export function WeddingStoreSection() {
  const [selectedId, setSelectedId] = useState(WEDDING_RITUALS[0].id)
  const ritual =
    WEDDING_RITUALS.find((item) => item.id === selectedId) ?? WEDDING_RITUALS[0]

  return (
    <section id="wedding-store" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="overflow-hidden rounded-2xl border border-[#E8DFD3] bg-white shadow-sm">
        <div className="grid md:grid-cols-[1fr_1.15fr]">
          <div className="flex flex-col justify-between bg-[#FAF7F2] p-7 sm:p-10">
            <div>
              <span className="text-[11px] font-semibold tracking-[0.22em] text-[#8B1E2B] uppercase">
                The Wedding Store
              </span>
              <h2 className="mt-1.5 font-serif text-3xl font-semibold tracking-tight text-[#1C1917] sm:text-4xl">
                Curated by Wedding Ritual
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#57534E]">
                Select a celebration to discover curated Kundan, Kemp, and
                Zircon pairings tailored for brides and bridesmaids.
              </p>

              <div
                role="tablist"
                aria-label="Wedding rituals"
                className="mt-6 flex flex-wrap gap-2"
              >
                {WEDDING_RITUALS.map((item) => {
                  const active = item.id === ritual.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedId(item.id)}
                      className={`rounded-full px-4 py-2 text-xs font-semibold tracking-widest uppercase transition ${
                        active
                          ? 'bg-[#8B1E2B] text-white shadow-xs'
                          : 'border border-[#DDD3C5] bg-white text-[#44403C] hover:border-[#8B1E2B] hover:text-[#8B1E2B]'
                      }`}
                    >
                      {item.name}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="mt-8 flex items-center gap-3 border-t border-[#E8DFD3] pt-5 text-xs text-[#57534E]">
              <span className="font-semibold text-[#8B1E2B]">
                Complimentary Bridal Styling
              </span>
              <span aria-hidden="true">·</span>
              <span>Available online &amp; in 100+ boutiques</span>
            </div>
          </div>

          <div className="relative flex flex-col justify-between bg-linear-to-br from-[#5B1019] via-[#7A1824] to-[#430B12] p-7 text-[#FAF7F2] sm:p-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-4 rounded-xl border border-[#E5C687]/30"
            />
            <div className="relative z-10 flex items-center justify-between gap-4">
              <span className="rounded-full border border-[#E5C687]/40 bg-white/5 px-3 py-1 text-[10px] font-semibold tracking-[0.2em] text-[#E5C687] uppercase">
                {ritual.name} Edit
              </span>
              <span className="text-xs font-medium text-[#E5C687]">
                {ritual.highlight}
              </span>
            </div>

            <div className="relative z-10 my-6 space-y-3">
              <h3 className="font-serif text-3xl font-semibold text-white">
                {ritual.vibe}
              </h3>
              <p className="text-sm leading-relaxed text-[#F5EDE2]/85">
                {ritual.pairing}
              </p>
            </div>

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5C687]/20 pt-5">
              <div className="flex items-center gap-2">
                <span className="text-[11px] tracking-[0.14em] text-[#E5C687] uppercase">
                  Palette
                </span>
                {ritual.palette.map((hex) => (
                  <span
                    key={hex}
                    className="h-4 w-4 rounded-full ring-1 ring-white/50"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
              <Link
                href="#bestsellers"
                className="rounded-lg bg-[#E5C687] px-5 py-2.5 text-xs font-semibold tracking-[0.16em] text-[#1C1917] uppercase transition hover:bg-[#D8B673]"
              >
                Shop {ritual.name} Sets
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
