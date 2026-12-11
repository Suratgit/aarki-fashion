'use client'

import { createContext, useContext, type ReactNode } from 'react'
import {
  HEADER_NAV_ITEMS,
  type HeaderNavItem,
} from '@/app/data/nav-menu'

const NavMenuContext = createContext<HeaderNavItem[]>(HEADER_NAV_ITEMS)

/** Provides dynamic header navigation and mega-menu columns from Supabase to storefront headers. */
export function NavMenuProvider({
  items,
  children,
}: {
  items: HeaderNavItem[]
  children: ReactNode
}) {
  return (
    <NavMenuContext.Provider value={items.length > 0 ? items : HEADER_NAV_ITEMS}>
      {children}
    </NavMenuContext.Provider>
  )
}

/** Reads the active storefront navigation items with static fallback. */
export function useNavMenu(): HeaderNavItem[] {
  return useContext(NavMenuContext)
}
