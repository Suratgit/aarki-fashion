'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

/** Slim top-of-screen gold-and-diamond navigation progress bar shown during page transitions. */
export function RouteProgressBar() {
  const pathname = usePathname()
  const [visible, setVisible] = useState(false)
  const prevPathnameRef = useRef(pathname)
  const timeoutRef = useRef<number | null>(null)

  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current)
      const hideTimer = window.setTimeout(() => setVisible(false), 180)
      return () => window.clearTimeout(hideTimer)
    }
    return undefined
  }, [pathname])

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }

      const target = event.target as HTMLElement | null
      const anchor = target?.closest('a')
      if (!anchor) return
      if (anchor.target === '_blank' || anchor.hasAttribute('download')) return

      const rawHref = anchor.getAttribute('href')
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
        return
      }

      try {
        const nextUrl = new URL(anchor.href, window.location.origin)
        if (nextUrl.origin !== window.location.origin) return
        if (
          nextUrl.pathname === window.location.pathname &&
          nextUrl.search === window.location.search
        ) {
          return
        }

        setVisible(true)
        if (timeoutRef.current) window.clearTimeout(timeoutRef.current)
        timeoutRef.current = window.setTimeout(() => setVisible(false), 8000)
      } catch {
        // Ignore malformed links.
      }
    }

    document.addEventListener('click', handleClick, true)
    return () => {
      document.removeEventListener('click', handleClick, true)
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current)
    }
  }, [])

  if (!visible) return null

  return (
    <div
      role="progressbar"
      aria-label="Loading page"
      className="pointer-events-none fixed inset-x-0 top-0 z-50"
    >
      <div className="relative h-1 w-full overflow-hidden bg-[#2D081D]/40">
        <div
          className="aarki-progress-shimmer h-full w-2/5"
          style={{
            background:
              'linear-gradient(90deg, transparent, #C59B4F, #FFF3D1, #E5C687, #8B1E2B, transparent)',
          }}
        />
      </div>
      <div className="mx-auto mt-2 flex w-fit items-center gap-2 rounded-full border border-[#E5C687]/60 bg-[#2D081D]/95 px-3.5 py-1 text-[11px] font-semibold tracking-[0.14em] text-[#F5DFA9] uppercase shadow-md backdrop-blur-xs">
        <span className="aarki-gem-sparkle text-[#FFF3D1]">◆</span>
        <span>Curating Aarki Atelier...</span>
      </div>
    </div>
  )
}
