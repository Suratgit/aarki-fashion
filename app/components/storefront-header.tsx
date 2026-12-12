'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { logoutAction } from '@/app/actions'
import { notifyAuthChanged, useAuthUser } from '@/app/hooks/use-auth-user'
import { useBag } from './bag-provider'
import { BrandLogo } from './brand-logo'
import { useNavMenu } from './nav-menu-provider'
import { useOrders } from './orders-provider'
import { useWishlist } from './wishlist-provider'

const SHIPPING_CITIES = ['Surat', 'Bengaluru', 'Mumbai', 'Hyderabad', 'Chennai']

const SOCIAL_LINKS = [
  {
    id: 'facebook',
    label: 'Facebook',
    href: 'https://www.facebook.com',
    icon: (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
        <path d="M13.5 9H16V6h-2.5C11.57 6 10 7.57 10 9.5V11H8v3h2v6h3v-6h2.4l.6-3H13v-1.5c0-.28.22-.5.5-.5Z" />
      </svg>
    ),
  },
  {
    id: 'instagram',
    label: 'Instagram',
    href: 'https://www.instagram.com',
    icon: (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        className="h-4 w-4"
      >
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    id: 'youtube',
    label: 'YouTube',
    href: 'https://www.youtube.com',
    icon: (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
        <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.75 12 4.75 12 4.75s-5.93 0-7.64.49a2.75 2.75 0 0 0-1.94 1.95C2 8.91 2 12 2 12s0 3.09.42 4.81a2.75 2.75 0 0 0 1.94 1.95c1.71.49 7.64.49 7.64.49s5.93 0 7.64-.49a2.75 2.75 0 0 0 1.94-1.95C22 15.09 22 12 22 12s0-3.09-.42-4.81ZM10 15V9l5.2 3L10 15Z" />
      </svg>
    ),
  },
  {
    id: 'pinterest',
    label: 'Pinterest',
    href: 'https://www.pinterest.com',
    icon: (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
        <path d="M12.2 3C7.3 3 4.5 6.2 4.5 9.8c0 1.7.9 3.7 2.4 4.4.2.1.4 0 .5-.2l.4-1.5c0-.2 0-.3-.1-.5-.5-.6-.8-1.4-.8-2.3 0-2.9 2.2-5.4 5.6-5.4 3 0 4.8 1.8 4.8 4.4 0 3.2-1.6 5.5-3.8 5.5-1.2 0-2.1-1-1.8-2.2.3-1.4 1-2.9 1-3.9 0-.9-.5-1.7-1.5-1.7-1.2 0-2.1 1.2-2.1 2.9 0 1 .4 1.7.4 1.7L8.1 17c-.3 1.4-.1 3.2 0 3.5.1.1.2.1.3 0 .1-.2 1.6-2 2-3.4.1-.5.8-2.8.8-2.8.4.8 1.6 1.4 2.8 1.4 3.7 0 6.3-3.4 6.3-7.6C20.3 5.2 16.9 3 12.2 3Z" />
      </svg>
    ),
  },
]

type StorefrontHeaderProps = {
  wishlistCount?: number
  bagCount?: number
  activeRoute?: 'home' | 'login'
}

/** Luxury e-commerce header with full-width hover mega-menu matching Kushal's style. */
export function StorefrontHeader({
  wishlistCount,
  bagCount,
  activeRoute = 'home',
}: StorefrontHeaderProps) {
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [expandedMobileMenuId, setExpandedMobileMenuId] = useState<string | null>(
    null
  )
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const [cityIndex, setCityIndex] = useState(0)
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoggingOut, startLogout] = useTransition()
  const router = useRouter()
  const { user, setUser } = useAuthUser()
  const navItems = useNavMenu()
  const { orderCount } = useOrders()
  const { totalBagCount, openBag } = useBag()
  const { wishlistCount: storedWishlistCount, openWishlist } = useWishlist()
  const resolvedWishlistCount = wishlistCount ?? storedWishlistCount
  const resolvedBagCount = bagCount ?? totalBagCount
  const accountMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!accountMenuOpen) return
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target as Node)
      ) {
        setAccountMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [accountMenuOpen])

  const activeMenu = navItems.find(
    (item) => item.id === activeMenuId && item.columns?.length
  )
  const megaMenuGridCols =
    activeMenu?.columns?.length === 1
      ? 'grid-cols-1'
      : activeMenu?.columns?.length === 2
        ? 'grid-cols-2'
        : activeMenu?.columns?.length === 4
          ? 'grid-cols-4'
          : 'grid-cols-3'

  return (
    <header
      className="sticky top-0 z-40 w-full bg-white shadow-[0_1px_0_0_#ECE7DF]"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          setActiveMenuId(null)
          setMobileOpen(false)
          setAccountMenuOpen(false)
        }
      }}
    >
      {/* Top royal plum & champagne-gold announcement bar */}
      <div className="border-b border-[#C59B4F]/40 bg-linear-to-r from-[#2D081D] via-[#681242] to-[#2D081D] text-[#FAF7F2]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2 text-[11px] sm:px-6">
          <div className="hidden items-center gap-2 sm:flex">
            {SOCIAL_LINKS.map((item) => (
              <a
                key={item.id}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={item.label}
                title={item.label}
                className="flex h-5.5 w-5.5 items-center justify-center rounded-full border border-[#E5C687]/45 text-[#F5DFA9] transition hover:border-[#E5C687] hover:bg-[#E5C687] hover:text-[#2D081D]"
              >
                {item.icon}
              </a>
            ))}
          </div>

          <p className="mx-auto flex items-center justify-center gap-1.5 text-center font-medium tracking-[0.04em]">
            <span className="text-[#E5C687]" aria-hidden="true">
              ✦
            </span>
            <span>
              Free Shipping Anywhere in India for orders above{' '}
              <span className="ml-0.5 rounded-full bg-[#E5C687]/15 px-2 py-0.5 font-semibold text-[#F5DFA9] ring-1 ring-[#E5C687]/35">
                Rs 499
              </span>
            </span>
          </p>

          <Link
            href="/#boutiques"
            className="hidden items-center gap-1.5 font-medium whitespace-nowrap text-[#F5DFA9] transition hover:text-white hover:underline sm:inline-flex"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              className="h-3.5 w-3.5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"
              />
            </svg>
            <span>Locate Stores</span>
          </Link>
        </div>
      </div>

      {/* Main brand + search + actions row */}
      <div className="border-b border-[#EFEAE3]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:gap-4 sm:px-6 sm:py-2.5">
          <div className="flex items-center gap-2.5 sm:gap-3 lg:gap-5">
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E8DFD3] text-[#1C1917] md:hidden"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d={
                    mobileOpen
                      ? 'M6 18 18 6M6 6l12 12'
                      : 'M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5'
                  }
                />
              </svg>
            </button>

            <Link href="/" className="shrink-0 focus:outline-none">
              <BrandLogo variant="light" />
            </Link>

            <div className="hidden items-center gap-3 text-xs text-[#44403C] xl:flex">
              <Link
                href="/#boutiques"
                className="inline-flex items-center gap-1.5 font-medium hover:text-[#C81E42]"
              >
                <span className="h-2 w-2 rounded-full bg-[#D96B82]" />
                <span>1330 Stores Nearby</span>
              </Link>
              <button
                type="button"
                onClick={() =>
                  setCityIndex((prev) => (prev + 1) % SHIPPING_CITIES.length)
                }
                title="Click to switch delivery city"
                className="inline-flex items-center gap-1 text-[#57534E] hover:text-[#C81E42]"
              >
                <span>Shipping to</span>
                <span className="font-medium text-[#1C1917] underline decoration-dashed underline-offset-4">
                  {SHIPPING_CITIES[cityIndex]}
                </span>
              </button>
            </div>
          </div>

          <div className="flex flex-1 items-center justify-end gap-3 sm:gap-4">
            {/* Search bar */}
            <form
              action="/collections/all"
              method="GET"
              onSubmit={(e) => {
                e.preventDefault()
                const q = searchQuery.trim()
                router.push(
                  q
                    ? `/collections/all?q=${encodeURIComponent(q)}&sort_by=created-descending`
                    : '/collections/all?sort_by=created-descending'
                )
              }}
              className="hidden w-full max-w-xs items-center rounded-lg border border-[#E5E0D8] bg-[#FAF9F7] px-3 py-2 focus-within:border-[#C81E42] focus-within:bg-white md:flex lg:max-w-sm"
            >
              <button
                type="submit"
                aria-label="Submit search"
                className="mr-2.5 shrink-0 text-[#78716C] transition hover:text-[#C81E42]"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.7}
                  className="h-4.5 w-4.5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                  />
                </svg>
              </button>
              <input
                type="search"
                name="q"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for Necklaces, Jhumkas, Kadas..."
                aria-label="Search jewellery"
                className="w-full bg-transparent text-xs text-[#1C1917] placeholder:text-[#78716C] focus:outline-none"
              />
            </form>

            {/* Wishlist, Account, Bag */}
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={openWishlist}
                aria-label={`Wishlist (${resolvedWishlistCount} items)`}
                title="Wishlist"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-[#44403C] transition hover:bg-[#FAF7F2] hover:text-[#C81E42]"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.6}
                  className="h-5 w-5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
                  />
                </svg>
                {resolvedWishlistCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#C81E42] text-[9px] font-semibold text-white">
                    {resolvedWishlistCount}
                  </span>
                )}
              </button>

              {user ? (
                <div ref={accountMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setAccountMenuOpen((prev) => !prev)}
                    aria-expanded={accountMenuOpen}
                    aria-haspopup="menu"
                    title={`Signed in as ${user.username}`}
                    className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold transition ${
                      activeRoute === 'login'
                        ? 'bg-[#C81E42] text-white'
                        : 'border border-[#E5C687]/80 bg-[#FAF7F2] text-[#8B1E2B] hover:border-[#C81E42]'
                    }`}
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.7}
                      className="h-4 w-4 shrink-0"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
                      />
                    </svg>
                    <span className="max-w-16 truncate sm:max-w-28">{user.username}</span>
                    <span aria-hidden="true" className="text-[10px]">
                      ▾
                    </span>
                  </button>

                  {accountMenuOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 z-50 mt-2 w-52 overflow-hidden rounded-xl border border-[#E8DFD3] bg-white py-1.5 shadow-lg"
                    >
                      <div className="border-b border-[#F0EAE2] px-3.5 py-2.5">
                        <p className="text-[10px] font-semibold tracking-[0.14em] text-[#8B1E2B] uppercase">
                          Signed in
                        </p>
                        <p className="truncate text-xs font-semibold text-[#1C1917]">
                          {user.username}
                        </p>
                        {user.email && (
                          <p className="truncate text-[11px] text-[#78716C]">
                            {user.email}
                          </p>
                        )}
                      </div>

                      <Link
                        href="/account"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="block px-3.5 py-2 text-xs font-medium text-[#292524] transition hover:bg-[#FAF7F2] hover:text-[#C81E42]"
                      >
                        My Account &amp; Addresses
                      </Link>
                      <Link
                        href="/orders"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center justify-between px-3.5 py-2 text-xs font-medium text-[#292524] transition hover:bg-[#FAF7F2] hover:text-[#C81E42]"
                      >
                        <span>Placed Orders</span>
                        {orderCount > 0 && (
                          <span className="rounded-full bg-[#FDF3F4] px-2 py-0.5 text-[10px] font-semibold text-[#8B1E2B]">
                            {orderCount}
                          </span>
                        )}
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        disabled={isLoggingOut}
                        onClick={() => {
                          startLogout(async () => {
                            await logoutAction()
                            setUser(null)
                            setAccountMenuOpen(false)
                            notifyAuthChanged()
                            router.refresh()
                          })
                        }}
                        className="block w-full px-3.5 py-2 text-left text-xs font-medium text-[#8B1E2B] transition hover:bg-[#FDF3F4] disabled:opacity-60"
                      >
                        {isLoggingOut ? 'Signing out...' : 'Sign Out'}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  href="/login"
                  aria-label="Account sign in"
                  title="Sign In"
                  className={`relative inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition ${
                    activeRoute === 'login'
                      ? 'bg-[#C81E42] text-white'
                      : 'text-[#44403C] hover:bg-[#FAF7F2] hover:text-[#C81E42]'
                  }`}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.6}
                    className="h-5 w-5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
                    />
                  </svg>
                  <span className="hidden lg:inline">Sign In</span>
                </Link>
              )}

              <button
                type="button"
                onClick={openBag}
                aria-label={`Shopping bag (${resolvedBagCount} items)`}
                title="Shopping bag"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-[#44403C] transition hover:bg-[#FAF7F2] hover:text-[#C81E42]"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.6}
                  className="h-5 w-5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z"
                  />
                </svg>
                <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#C81E42] text-[9px] font-semibold text-white">
                  {resolvedBagCount}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Desktop horizontal navigation + full-width hover mega-menu */}
      <div
        className="relative hidden bg-white md:block"
        onMouseLeave={() => setActiveMenuId(null)}
      >
        <nav aria-label="Jewellery categories" className="mx-auto max-w-7xl px-6">
          <ul className="flex flex-wrap items-center gap-x-7 gap-y-1 text-[13px] font-medium text-[#292524]">
            {navItems.map((item) => {
              const isOpen = activeMenuId === item.id
              return (
                <li
                  key={item.id}
                  onMouseEnter={() => setActiveMenuId(item.id)}
                >
                  <Link
                    href={item.href}
                    onFocus={() => setActiveMenuId(item.id)}
                    onClick={() => setActiveMenuId(null)}
                    className={`relative inline-block py-3 transition ${
                      isOpen ? 'text-[#C81E42]' : 'hover:text-[#C81E42]'
                    }`}
                  >
                    {item.label}
                    {isOpen && item.columns && (
                      <span
                        aria-hidden="true"
                        className="absolute right-0 bottom-0 left-0 h-0.5 bg-[#C81E42]"
                      />
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* Full-width mega-menu panel */}
        {activeMenu?.columns && (
          <div className="absolute top-full right-0 left-0 z-50 border-t border-[#EFEAE3] bg-white shadow-[0_24px_48px_-18px_rgba(0,0,0,0.16)]">
            <div
              className={`mx-auto grid max-w-6xl gap-10 px-6 py-8 ${megaMenuGridCols}`}
            >
              {activeMenu.columns.map((column) => (
                <div key={column.heading}>
                  <p className="mb-3.5 text-[11px] font-semibold tracking-[0.12em] text-[#78716C] uppercase">
                    {column.heading}
                  </p>
                  <ul className="space-y-2.5">
                    {column.items.map((link) => (
                      <li key={link.label}>
                        <Link
                          href={link.href}
                          onClick={() => setActiveMenuId(null)}
                          className="text-[13px] text-[#292524] transition hover:text-[#C81E42]"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="max-h-[75vh] overflow-y-auto border-t border-[#EFEAE3] bg-white px-4 py-4 md:hidden"
        >
          <form
            action="/collections/all"
            method="GET"
            onSubmit={(e) => {
              e.preventDefault()
              const q = searchQuery.trim()
              setMobileOpen(false)
              router.push(
                q
                  ? `/collections/all?q=${encodeURIComponent(q)}&sort_by=created-descending`
                  : '/collections/all?sort_by=created-descending'
              )
            }}
            className="mb-3 flex items-center rounded-lg border border-[#E5E0D8] bg-[#FAF9F7] px-3 py-2"
          >
            <input
              type="search"
              name="q"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Necklaces, Jhumkas, Kadas..."
              aria-label="Search jewellery"
              className="w-full bg-transparent text-xs text-[#1C1917] placeholder:text-[#78716C] focus:outline-none"
            />
            <button
              type="submit"
              className="ml-2 text-xs font-semibold text-[#8B1E2B]"
            >
              Go
            </button>
          </form>

          <ul className="space-y-1.5">
            {navItems.map((item) => {
              const hasSubmenu = Boolean(item.columns && item.columns.length > 0)
              const expanded = expandedMobileMenuId === item.id

              return (
                <li key={item.id}>
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="flex-1 rounded-lg px-3 py-2 text-sm font-medium text-[#292524] hover:bg-[#FAF7F2] hover:text-[#C81E42]"
                    >
                      {item.label}
                    </Link>

                    {hasSubmenu && (
                      <button
                        type="button"
                        aria-expanded={expanded}
                        aria-label={`Toggle ${item.label} submenu`}
                        onClick={() =>
                          setExpandedMobileMenuId((prev) =>
                            prev === item.id ? null : item.id
                          )
                        }
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8DFD3] text-xs font-semibold text-[#57534E]"
                      >
                        {expanded ? '−' : '+'}
                      </button>
                    )}
                  </div>

                  {hasSubmenu && expanded && item.columns && (
                    <div className="mt-1 mb-2 ml-3 space-y-3 border-l border-[#E8DFD3] pl-3.5">
                      {item.columns.map((column) => (
                        <div key={column.heading}>
                          <p className="mb-1 text-[10px] font-semibold tracking-[0.14em] text-[#78716C] uppercase">
                            {column.heading}
                          </p>
                          <ul className="space-y-1">
                            {column.items.map((link) => (
                              <li key={link.label}>
                                <Link
                                  href={link.href}
                                  onClick={() => setMobileOpen(false)}
                                  className="block py-1 text-xs text-[#44403C] hover:text-[#C81E42]"
                                >
                                  {link.label}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}
                </li>
              )
            })}
            <li className="border-t border-[#EFEAE3] pt-2">
              {user ? (
                <div className="flex items-center gap-2">
                  <Link
                    href="/orders"
                    onClick={() => setMobileOpen(false)}
                    className="flex flex-1 items-center justify-between rounded-lg bg-[#FAF7F2] px-3 py-2 text-sm font-medium text-[#8B1E2B]"
                  >
                    <span>Placed Orders</span>
                    {orderCount > 0 && (
                      <span className="rounded-full bg-[#8B1E2B] px-2 py-0.5 text-[10px] font-semibold text-white">
                        {orderCount}
                      </span>
                    )}
                  </Link>
                  <Link
                    href="/account"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg border border-[#E8DFD3] px-3 py-2 text-sm font-medium text-[#292524]"
                  >
                    {user.username}
                  </Link>
                </div>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-lg border border-[#E8DFD3] bg-[#FAF7F2] px-3 py-2 text-center text-sm font-medium text-[#8B1E2B]"
                >
                  Sign In
                </Link>
              )}
            </li>
          </ul>
        </nav>
      )}
    </header>
  )
}
