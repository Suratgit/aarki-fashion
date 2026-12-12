'use client'

import { useState } from 'react'
import {
  buildWhatsAppUrl,
  isWhatsAppConfigured,
} from '@/app/data/whatsapp'

const QUICK_PROMPTS = [
  {
    label: 'Bridal Styling',
    text: 'Hello Aarki Fashion! Looking for bridal Kemp or Kundan jewellery recommendations.',
  },
  {
    label: 'Price & Stock',
    text: 'Hello Aarki Fashion! Could you check availability and delivery time for a jewellery piece?',
  },
  {
    label: 'Order Support',
    text: 'Hello Aarki Fashion! I need an update on my order.',
  },
  {
    label: 'Studio Visit',
    text: 'Hello Aarki Fashion! I would like to book an appointment at your Surat or Vadodara studio.',
  },
] as const

/** Crisp WhatsApp phone-bubble glyph reused across WhatsApp CTAs. */
export function WhatsAppIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.76 14.07c-.24.68-1.4 1.29-1.95 1.37-.5.08-1.13.11-1.82-.11-.42-.14-.96-.32-1.65-.62-2.9-1.26-4.79-4.18-4.94-4.37-.14-.2-1.18-1.57-1.18-3 0-1.43.75-2.13 1.01-2.42.27-.29.58-.36.78-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.15.07.15.12.32.02.52-.1.2-.15.32-.29.49-.15.17-.3.38-.43.51-.15.14-.3.3-.13.59.17.29.76 1.26 1.64 2.04 1.13 1.01 2.08 1.32 2.38 1.47.29.15.46.12.63-.07.17-.2.73-.85.92-1.14.19-.29.39-.24.65-.14.27.1 1.68.79 1.97.94.29.15.48.22.55.34.07.12.07.7-.17 1.38Z" />
    </svg>
  )
}

/** Floating free WhatsApp Click-to-Chat widget positioned above mobile sticky bars. */
export function WhatsAppWidget() {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState<string>(QUICK_PROMPTS[0].text)
  const hasRecipientNumber = isWhatsAppConfigured()

  const chatHref = buildWhatsAppUrl(
    message.trim() || 'Hello Aarki Fashion! I have a question.'
  )

  return (
    <div className="fixed right-4 bottom-18 z-30 flex flex-col items-end gap-2 sm:right-5 sm:bottom-5">
      {open && (
        <div
          role="dialog"
          aria-label="WhatsApp Direct Message"
          className="w-[260px] overflow-hidden rounded-2xl border border-[#E8DFD3] bg-white shadow-xl sm:w-[280px]"
        >
          {/* Compact header */}
          <div className="flex items-center justify-between bg-linear-to-r from-[#128C7E] to-[#075E54] px-3.5 py-2.5 text-white">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15">
                <WhatsAppIcon className="h-4 w-4 text-white" />
              </span>
              <div>
                <p className="text-[11px] font-semibold tracking-wide">
                  Aarki Concierge
                </p>
                <p className="text-[9.5px] text-white/80">
                  Direct WhatsApp Chat
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close WhatsApp chat"
              className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] text-white/85 transition hover:bg-white/15 hover:text-white"
            >
              ✕
            </button>
          </div>

          {/* Compact body */}
          <div className="space-y-2.5 bg-[#FAF7F2] p-3">
            <div className="flex flex-wrap gap-1">
              {QUICK_PROMPTS.map((preset) => {
                const active = message === preset.text
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setMessage(preset.text)}
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                      active
                        ? 'bg-[#128C7E] text-white'
                        : 'border border-[#DDD3C5] bg-white text-[#44403C] hover:border-[#128C7E] hover:text-[#128C7E]'
                    }`}
                  >
                    {preset.label}
                  </button>
                )
              })}
            </div>

            <textarea
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              aria-label="WhatsApp message"
              placeholder="Write your message..."
              className="w-full rounded-lg border border-[#DDD3C5] bg-white p-2.5 text-[11px] leading-relaxed text-[#1C1917] focus:border-[#128C7E] focus:outline-none"
            />

            {!hasRecipientNumber && (
              <p className="rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-2 py-1 text-[9.5px] leading-snug text-[#92400E]">
                Set <code className="font-mono">NEXT_PUBLIC_WHATSAPP_NUMBER</code> in{' '}
                <code className="font-mono">.env.local</code> to route to your store number.
              </p>
            )}

            <a
              href={chatHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#25D366] px-3 py-2 text-[11px] font-semibold tracking-[0.08em] text-[#052E16] uppercase shadow-xs transition hover:bg-[#20BD5A]"
            >
              <WhatsAppIcon className="h-3.5 w-3.5" />
              <span>Send Message</span>
            </a>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Message us on WhatsApp"
        title="Chat on WhatsApp"
        className="flex h-11 w-11 items-center justify-center rounded-full bg-[#25D366] text-white shadow-md ring-2 ring-white/90 transition hover:scale-105 hover:bg-[#20BD5A]"
      >
        <WhatsAppIcon className="h-5 w-5" />
      </button>
    </div>
  )
}
