'use client'

import Link from 'next/link'
import { useState } from 'react'
import type { HeroSlide } from '@/app/data/storefront'
import { useAuthUser } from '@/app/hooks/use-auth-user'

const TRUST_BADGES = [
  'Thousands of Happy Customers',
  //'92.5 Certified Silver',
  '15-Day Easy Returns',
]

type HomeHeroProps = {
  slides?: HeroSlide[]
  isLoading?: boolean
}

/** Full-width editorial hero banner carousel powered by `public.homepage_slides`. */
export function HomeHero({ slides = [], isLoading = false }: HomeHeroProps) {
  const activeSlides = slides
  const [activeIndex, setActiveIndex] = useState(0)
  const { user } = useAuthUser()

  const safeIndex = activeIndex < activeSlides.length ? activeIndex : 0
  const slide = activeSlides[safeIndex]
  const hasMultipleSlides = activeSlides.length > 1

  const handlePrev = () => {
    setActiveIndex((prev) =>
      prev <= 0 ? activeSlides.length - 1 : prev - 1
    )
  }

  const handleNext = () => {
    setActiveIndex((prev) =>
      prev >= activeSlides.length - 1 ? 0 : prev + 1
    )
  }

  const desktopOrFallbackImage = slide
    ? slide.imageUrl ?? slide.mobileImageUrl
    : null
  const secondaryLabel =
    slide && slide.secondaryButtonUrl === '/login' && user
      ? `Hi, ${user.username}`
      : slide?.secondaryButtonLabel

  return (
    <section aria-label="Featured collections">
      {!slide && isLoading && (
        <div
          aria-hidden="true"
          className="flex min-h-96 w-full animate-pulse items-center bg-linear-to-r from-[#2D081D] via-[#4D1032] to-[#2D081D] px-6 py-14 sm:min-h-[460px] sm:px-10 lg:min-h-[540px]"
        >
          <div className="mx-auto w-full max-w-7xl space-y-4">
            <div className="h-6 w-40 rounded-full bg-white/15" />
            <div className="h-12 w-72 rounded-lg bg-white/15 sm:w-96" />
            <div className="h-4 w-64 rounded bg-white/10 sm:w-80" />
            <div className="h-11 w-44 rounded-lg bg-[#E5C687]/35" />
          </div>
        </div>
      )}
      {slide && (
        <div
          className="relative flex min-h-96 w-full flex-col justify-between overflow-hidden transition-colors duration-500 sm:min-h-115 lg:min-h-135"
          style={{ backgroundColor: slide.backgroundColor }}
        >
        {/* Full-width edge-to-edge hero image when image_url / mobile_image_url is set */}
        {desktopOrFallbackImage && (
          <>
            <picture className="pointer-events-none absolute inset-0 h-full w-full">
              {slide.mobileImageUrl && (
                <source
                  media="(max-width: 767px)"
                  srcSet={slide.mobileImageUrl}
                />
              )}
              <img
                src={desktopOrFallbackImage}
                alt={slide.imageAlt ?? slide.title}
                className="h-full w-full object-cover object-center"
              />
            </picture>
            {/* Dark gradient overlay for crisp text legibility */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-linear-to-r from-black/75 via-black/45 to-black/15 sm:via-black/35 sm:to-transparent"
            />
          </>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 rounded-2xl border border-[#E5C687]/30 sm:inset-5"
        />

        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 items-center px-6 py-14 sm:px-10 sm:py-20">
          <div className="max-w-xl space-y-5 text-[#FAF7F2]">
            {slide.eyebrow && (
              <span className="inline-flex items-center gap-2 rounded-full border border-[#E5C687]/50 bg-black/25 px-3.5 py-1 text-[11px] font-medium tracking-[0.2em] text-[#F5DFA9] uppercase backdrop-blur-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E5C687]" />
                {slide.eyebrow}
              </span>
            )}

            <h1 className="font-serif text-4xl leading-[1.08] font-semibold tracking-tight text-white drop-shadow-xs sm:text-5xl lg:text-6xl">
              {slide.title}
            </h1>

            {slide.description && (
              <p className="max-w-lg text-sm leading-relaxed text-[#F5EDE2]/90 drop-shadow-xs sm:text-base">
                {slide.description}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                href={slide.primaryButtonUrl || '#'}
                className="inline-flex items-center justify-center rounded-lg bg-[#E5C687] px-6 py-3 text-xs font-semibold tracking-[0.18em] text-[#1C1917] uppercase shadow-sm transition hover:bg-[#D8B673]"
              >
                {slide.primaryButtonLabel}
              </Link>

              {secondaryLabel && slide.secondaryButtonUrl && (
                <Link
                  href={slide.secondaryButtonUrl}
                  className="inline-flex items-center justify-center rounded-lg border border-[#FAF7F2]/45 bg-black/20 px-5 py-3 text-xs font-semibold tracking-[0.16em] text-[#FAF7F2] uppercase backdrop-blur-xs transition hover:border-[#E5C687] hover:text-[#E5C687]"
                >
                  {secondaryLabel}
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Carousel controls */}
        {hasMultipleSlides && (
          <div className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-6 pb-6 sm:px-10">
            <div className="flex items-center gap-2">
              {activeSlides.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Show slide ${idx + 1}: ${item.title}`}
                  aria-pressed={idx === safeIndex}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-2 rounded-full transition-all ${
                    idx === safeIndex
                      ? 'w-8 bg-[#E5C687]'
                      : 'w-2 bg-white/40 hover:bg-white/70'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous slide"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/35 bg-black/25 text-white backdrop-blur-xs transition hover:border-[#E5C687] hover:text-[#E5C687]"
              >
                ←
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next slide"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/35 bg-black/25 text-white backdrop-blur-xs transition hover:border-[#E5C687] hover:text-[#E5C687]"
              >
                →
              </button>
            </div>
          </div>
        )}
        </div>
      )}

      {/* Brand trust bar */}
      <div className="border-b border-[#E8DFD3] bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-3 px-4 py-4 text-center sm:px-6 lg:grid-cols-4">
          {TRUST_BADGES.map((badge) => (
            <div
              key={badge}
              className="flex items-center justify-center gap-2 text-xs font-medium tracking-[0.08em] text-[#44403C]"
            >
              <span className="text-[#C59B4F]" aria-hidden="true">
                ✦
              </span>
              <span>{badge}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
