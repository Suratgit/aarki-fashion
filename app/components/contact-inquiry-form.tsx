'use client'

import { useState, type FormEvent } from 'react'
import { buildWhatsAppUrl } from '@/app/data/whatsapp'
import { useAuthUser } from '@/app/hooks/use-auth-user'
import { WhatsAppIcon } from './whatsapp-widget'

const INQUIRY_TOPICS = [
  'Bridal & Festive Styling',
  'Order & Shipping Support',
  'Surat Studio Appointment',
  'Vadodara Studio Appointment',
  'Bulk / Trousseau Gifting',
] as const

/** Client inquiry form for studio visits, bridal consultations, and customer support. */
export function ContactInquiryForm() {
  const { user } = useAuthUser()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [topic, setTopic] = useState<string>(INQUIRY_TOPICS[0])
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submittedRef, setSubmittedRef] = useState<string | null>(null)

  const resolvedName = fullName || user?.fullName || user?.username || ''
  const resolvedEmail = email || user?.email || ''

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return

    const cleanName = resolvedName.trim()
    const cleanEmail = resolvedEmail.trim()
    const cleanPhone = phone.replace(/\D/g, '')
    const cleanMessage = message.trim()

    if (cleanName.length < 2) {
      setError('Please enter your full name.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.')
      return
    }
    if (cleanPhone && cleanPhone.length !== 10) {
      setError('Please enter a valid 10-digit mobile number or leave it blank.')
      return
    }
    if (cleanMessage.length < 10) {
      setError('Please share a brief message (at least 10 characters).')
      return
    }

    setError(null)
    setIsSubmitting(true)

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          topic,
          message: cleanMessage,
        }),
      })
      const payload = (await res.json()) as {
        inquiryRef?: string
        error?: string
      }

      setIsSubmitting(false)
      if (!res.ok) {
        setError(payload.error ?? 'Could not submit inquiry right now.')
        return
      }

      setSubmittedRef(payload.inquiryRef ?? `INQ-${Date.now().toString().slice(-6)}`)
      setMessage('')
    } catch {
      setIsSubmitting(false)
      setError('Network error while submitting your inquiry. Please try again.')
    }
  }

  if (submittedRef) {
    return (
      <div className="rounded-2xl border border-[#E8DFD3] bg-white p-7 text-center sm:p-9">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#ECFDF3] text-xl text-[#166534] ring-1 ring-[#BBF7D0]">
          ✓
        </div>
        <p className="mt-4 text-[11px] font-semibold tracking-[0.2em] text-[#8B1E2B] uppercase">
          Inquiry Ref #{submittedRef}
        </p>
        <h3 className="mt-1.5 font-serif text-2xl font-semibold text-[#1C1917]">
          Thank you, {resolvedName.trim()}!
        </h3>
        <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-[#57534E] sm:text-sm">
          Your message regarding{' '}
          <span className="font-semibold text-[#1C1917]">{topic}</span> has
          been noted. Our studio concierge will follow up on{' '}
          <span className="font-semibold text-[#1C1917]">
            {resolvedEmail.trim()}
          </span>
          .
        </p>
        <button
          type="button"
          onClick={() => setSubmittedRef(null)}
          className="mt-6 rounded-lg border border-[#8B1E2B] bg-white px-5 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#8B1E2B] uppercase transition hover:bg-[#8B1E2B] hover:text-white"
        >
          Send Another Inquiry
        </button>
      </div>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[#E8DFD3] bg-white p-6 sm:p-8"
    >
      <span className="text-[11px] font-semibold tracking-[0.22em] text-[#8B1E2B] uppercase">
        Write to Us
      </span>
      <h2 className="mt-1.5 font-serif text-2xl font-semibold text-[#1C1917] sm:text-3xl">
        Book a Styling Visit or Send an Inquiry
      </h2>
      <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
        Looking for a bridal set availability check or custom appointment at our
        Surat or Vadodara studio? Leave your details below.
      </p>

      <div className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="contact-name"
              className="mb-1.5 block text-[11px] font-semibold tracking-[0.12em] text-[#44403C] uppercase"
            >
              Full Name
            </label>
            <input
              id="contact-name"
              type="text"
              required
              value={resolvedName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Meera Patel"
              className="w-full rounded-lg border border-[#DDD3C5] bg-[#FAF9F7] px-3.5 py-2.5 text-xs text-[#1C1917] focus:border-[#8B1E2B] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="contact-phone"
              className="mb-1.5 block text-[11px] font-semibold tracking-[0.12em] text-[#44403C] uppercase"
            >
              Mobile Number (Optional)
            </label>
            <input
              id="contact-phone"
              type="tel"
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit number"
              className="w-full rounded-lg border border-[#DDD3C5] bg-[#FAF9F7] px-3.5 py-2.5 text-xs text-[#1C1917] focus:border-[#8B1E2B] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="contact-email"
              className="mb-1.5 block text-[11px] font-semibold tracking-[0.12em] text-[#44403C] uppercase"
            >
              Email Address
            </label>
            <input
              id="contact-email"
              type="email"
              required
              value={resolvedEmail}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-[#DDD3C5] bg-[#FAF9F7] px-3.5 py-2.5 text-xs text-[#1C1917] focus:border-[#8B1E2B] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="contact-topic"
              className="mb-1.5 block text-[11px] font-semibold tracking-[0.12em] text-[#44403C] uppercase"
            >
              How Can We Help?
            </label>
            <select
              id="contact-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full rounded-lg border border-[#DDD3C5] bg-[#FAF9F7] px-3.5 py-2.5 text-xs text-[#1C1917] focus:border-[#8B1E2B] focus:bg-white focus:outline-none"
            >
              {INQUIRY_TOPICS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="contact-message"
            className="mb-1.5 block text-[11px] font-semibold tracking-[0.12em] text-[#44403C] uppercase"
          >
            Message
          </label>
          <textarea
            id="contact-message"
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share your preferred studio (Surat or Vadodara), jewellery collection, or order question..."
            className="w-full rounded-lg border border-[#DDD3C5] bg-[#FAF9F7] px-3.5 py-2.5 text-xs text-[#1C1917] focus:border-[#8B1E2B] focus:bg-white focus:outline-none"
          />
        </div>

        {error && (
          <p className="rounded-lg bg-[#FDF3F4] px-3.5 py-2 text-xs font-medium text-[#8B1E2B]">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-[#8B1E2B] px-6 py-3 text-xs font-semibold tracking-[0.16em] text-white uppercase transition hover:bg-[#6E1520] disabled:opacity-60 sm:w-auto"
          >
            {isSubmitting ? 'Submitting...' : 'Submit Inquiry'}
          </button>

          <a
            href={buildWhatsAppUrl(
              [
                `Hello Aarki Fashion! Topic: ${topic}.`,
                resolvedName.trim() ? `Name: ${resolvedName.trim()}` : null,
                message.trim() || 'Could we connect regarding this?',
              ]
                .filter(Boolean)
                .join('\n')
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#128C7E]/40 bg-[#ECFDF5] px-5 py-3 text-xs font-semibold tracking-[0.12em] text-[#065F46] uppercase transition hover:border-[#128C7E] hover:bg-[#D1FAE5] sm:w-auto"
          >
            <WhatsAppIcon className="h-4 w-4 text-[#16A34A]" />
            <span>Direct Message on WhatsApp</span>
          </a>
        </div>
      </div>
    </form>
  )
}
