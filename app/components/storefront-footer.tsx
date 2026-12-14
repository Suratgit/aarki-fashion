'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { buildWhatsAppUrl } from '@/app/data/whatsapp'
import { BrandLogo } from './brand-logo'

/** Luxury storefront footer with newsletter subscription and account/policy links. */
export function StorefrontFooter() {
  const [email, setEmail] = useState('')
  const [subscribed, setSubscribed] = useState(false)
  const [isSubscribing, setIsSubscribing] = useState(false)
  const [subscribeError, setSubscribeError] = useState<string | null>(null)

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault()
    if (isSubscribing) return
    const cleanEmail = email.trim()
    if (!cleanEmail) return

    setSubscribeError(null)
    setIsSubscribing(true)
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail }),
      })
      const payload = (await res.json()) as { error?: string }
      setIsSubscribing(false)
      if (!res.ok) {
        setSubscribeError(payload.error ?? 'Could not subscribe right now.')
        return
      }
      setSubscribed(true)
      setEmail('')
    } catch {
      setIsSubscribing(false)
      setSubscribeError('Network error. Please try again.')
    }
  }

  return (
    <footer className="border-t border-[#E8DFD3] bg-[#1C1917] text-[#E7E5E4]">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.2fr_0.8fr_0.8fr_1fr]">
        <div className="space-y-3">
          <Link href="/" className="shrink-0 focus:outline-none">
            <BrandLogo variant="dark" />
          </Link>
          <p className="max-w-xs text-xs leading-relaxed text-[#A8A29E]">
            Celebrating modern Indian artistry across Antique Kemp, Zircon,
            Kundan, and 92.5 Hallmarked Silver jewellery.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold tracking-[0.18em] text-[#E5C687] uppercase">
            Collections
          </h3>
          <ul className="mt-3 space-y-2 text-xs text-[#D6D3D1]">
            <li>
              <Link href="/#collections" className="hover:text-white">
                Antique Jewellery
              </Link>
            </li>
            <li>
              <Link href="/#collections" className="hover:text-white">
                Zircon Collection
              </Link>
            </li>
            <li>
              <Link href="/#collections" className="hover:text-white">
                Kundan Bridal Edit
              </Link>
            </li>

          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold tracking-[0.18em] text-[#E5C687] uppercase">
            Member Care
          </h3>
          <ul className="mt-3 space-y-2 text-xs text-[#D6D3D1]">
            <li>
              <Link href="/account" className="hover:text-white">
                My Account &amp; Addresses
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-white">
                Account Sign In
              </Link>
            </li>
            <li>
              <Link href="/orders" className="hover:text-white">
                Placed Orders
              </Link>
            </li>
            <li>
              <Link href="/forgot-password" className="hover:text-white">
                Forgot Password
              </Link>
            </li>
            <li>
              <Link href="/#boutiques" className="hover:text-white">
                Store Locator
              </Link>
            </li>
            <li>
              <Link href="/about-us" className="hover:text-white">
                About Us
              </Link>
            </li>
            <li>
              <Link href="/contact-us" className="hover:text-white">
                Contact Us
              </Link>
            </li>
            <li>
              <a
                href={buildWhatsAppUrl(
                  'Hello Aarki Fashion! I would like assistance from your styling concierge.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#4ADE80] hover:text-white"
              >
                WhatsApp Concierge
              </a>
            </li>
            <li>
              <Link href="/customer-care" className="hover:text-white">
                Customer Care &amp; FAQ
              </Link>
            </li>
            <li>
              <Link href="/refund-policy" className="hover:text-white">
                15-Day Easy Returns
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold tracking-[0.18em] text-[#E5C687] uppercase">
            Join Our Insider Club
          </h3>
          <p className="mt-3 text-xs text-[#A8A29E]">
            Receive early access to festive launches &amp; exclusive member
            privileges.
          </p>
          {subscribed ? (
            <p className="mt-3 rounded-lg border border-[#E5C687]/40 bg-white/5 px-3 py-2 text-xs text-[#E5C687]">
              Thank you for subscribing to our seasonal edit.
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              <form onSubmit={handleSubscribe} className="flex gap-2">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  aria-label="Email address for newsletter"
                  className="w-full rounded-lg border border-[#44403C] bg-[#292524] px-3 py-2 text-xs text-white placeholder:text-[#78716C] focus:border-[#E5C687] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isSubscribing}
                  className="shrink-0 rounded-lg bg-[#8B1E2B] px-3.5 py-2 text-xs font-semibold tracking-[0.12em] text-white uppercase transition hover:bg-[#A32635] disabled:opacity-60"
                >
                  {isSubscribing ? '...' : 'Join'}
                </button>
              </form>
              {subscribeError && (
                <p className="text-[11px] text-[#FCA5A5]">{subscribeError}</p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-[#292524] px-4 py-4">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 text-[11px] text-[#78716C] sm:flex-row sm:px-6">
          <p>© 2026 Aarki Fashions. Crafted with care.</p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link href="/shipping-policy" className="hover:text-white">
              Shipping Policy
            </Link>
            <Link href="/refund-policy" className="hover:text-white">
              Refund Policy
            </Link>
            <Link href="/privacy-policy" className="hover:text-white">
              Privacy Policy
            </Link>
            <Link href="/terms-and-conditions" className="hover:text-white">
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
