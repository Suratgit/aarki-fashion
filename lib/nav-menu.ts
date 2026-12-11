import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { cacheLife, cacheTag } from 'next/cache'
import {
  HEADER_NAV_ITEMS,
  type HeaderNavItem,
  type MegaMenuColumn,
} from '@/app/data/nav-menu'
import { query } from './db'
import { getSupabaseConfig } from './supabase/config'

type NavMenuItemRow = {
  id: string | number
  slug: string
  label: string
  href: string
  sort_order: number
}

type NavSubmenuLinkRow = {
  id: string | number
  menu_item_id: string | number
  column_heading: string
  column_order: number
  label: string
  href: string
  sort_order: number
}

function buildNavMenuTree(
  menuRows: NavMenuItemRow[],
  linkRows: NavSubmenuLinkRow[]
): HeaderNavItem[] {
  const columnsByMenuId = new Map<
    string,
    Map<string, { order: number; items: Array<{ label: string; href: string }> }>
  >()

  for (const link of linkRows) {
    const menuKey = String(link.menu_item_id)
    let menuColumns = columnsByMenuId.get(menuKey)
    if (!menuColumns) {
      menuColumns = new Map()
      columnsByMenuId.set(menuKey, menuColumns)
    }

    const heading = link.column_heading.trim()
    let column = menuColumns.get(heading)
    if (!column) {
      column = {
        order: link.column_order ?? 0,
        items: [],
      }
      menuColumns.set(heading, column)
    }

    column.items.push({
      label: link.label,
      href: link.href,
    })
  }

  return menuRows.map((row) => {
    const menuKey = String(row.id)
    const columnMap = columnsByMenuId.get(menuKey)

    const columns: MegaMenuColumn[] | undefined =
      columnMap && columnMap.size > 0
        ? Array.from(columnMap.entries())
            .sort(([, a], [, b]) => a.order - b.order)
            .map(([heading, data]) => ({
              heading,
              items: data.items,
            }))
        : undefined

    return {
      id: row.slug,
      label: row.label,
      href: row.href,
      ...(columns ? { columns } : {}),
    }
  })
}

/**
 * Loads active header navigation items and multi-column submenus from Supabase
 * (`public.nav_menu_items` + `public.nav_submenu_links`), cached with `'use cache'`.
 * Falls back cleanly to `HEADER_NAV_ITEMS` when tables aren't populated yet.
 */
export async function getActiveNavMenu(): Promise<HeaderNavItem[]> {
  'use cache'
  cacheLife('minutes')
  cacheTag('nav-menu')

  const databaseUrl = process.env.DATABASE_URL?.trim()
  if (databaseUrl && !databaseUrl.includes('YOUR_DB_PASSWORD')) {
    try {
      const [menuResult, linksResult] = await Promise.all([
        query<NavMenuItemRow>(
          `SELECT id, slug, label, href, sort_order
           FROM public.nav_menu_items
           WHERE is_active = TRUE
           ORDER BY sort_order ASC, id ASC`
        ),
        query<NavSubmenuLinkRow>(
          `SELECT id, menu_item_id, column_heading, column_order, label, href, sort_order
           FROM public.nav_submenu_links
           WHERE is_active = TRUE
           ORDER BY column_order ASC, sort_order ASC, id ASC`
        ),
      ])

      if (menuResult.rows.length > 0) {
        return buildNavMenuTree(menuResult.rows, linksResult.rows)
      }
    } catch {
      // Fall through to public Supabase REST client or static defaults.
    }
  }

  const supabaseConfig = getSupabaseConfig()
  if (supabaseConfig) {
    try {
      const supabase = createClient(
        supabaseConfig.url,
        supabaseConfig.anonKey,
        {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
          },
        }
      )

      const [{ data: menuRows, error: menuError }, { data: linkRows, error: linkError }] =
        await Promise.all([
          supabase
            .from('nav_menu_items')
            .select('id, slug, label, href, sort_order')
            .eq('is_active', true)
            .order('sort_order', { ascending: true })
            .order('id', { ascending: true }),
          supabase
            .from('nav_submenu_links')
            .select(
              'id, menu_item_id, column_heading, column_order, label, href, sort_order'
            )
            .eq('is_active', true)
            .order('column_order', { ascending: true })
            .order('sort_order', { ascending: true })
            .order('id', { ascending: true }),
        ])

      if (!menuError && menuRows && menuRows.length > 0) {
        return buildNavMenuTree(
          menuRows as NavMenuItemRow[],
          !linkError && linkRows ? (linkRows as NavSubmenuLinkRow[]) : []
        )
      }
    } catch {
      // Fall back cleanly to static navigation items.
    }
  }

  return HEADER_NAV_ITEMS
}
