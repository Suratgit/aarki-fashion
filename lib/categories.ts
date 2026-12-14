import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import {
  mergeCategoryWithStatic,
  SHOP_CATEGORIES,
  type CategoryItem,
} from '@/app/data/storefront'
import { query } from './db'
import { getSupabaseConfig } from './supabase/config'
import { createSupabasePublicClient } from './supabase/public'

type CategoryRow = {
  id: string | number
  name: string
  slug: string
  image_url: string | null
  sort_order: number
}

/**
 * Loads active product categories from `public.categories` ordered by `sort_order`,
 * merged with static storefront styling and falling back to `SHOP_CATEGORIES`.
 */
export async function getActiveCategories(): Promise<CategoryItem[]> {
  'use cache'
  cacheLife('minutes')
  cacheTag('catalog')
  const databaseUrl = process.env.DATABASE_URL?.trim()
  if (databaseUrl && !databaseUrl.includes('YOUR_DB_PASSWORD')) {
    try {
      const result = await query<CategoryRow>(
        `SELECT id, name, slug, image_url, sort_order
         FROM public.categories
         WHERE is_active = TRUE
         ORDER BY sort_order ASC, id ASC`
      )

      if (result.rows.length > 0) {
        return result.rows.map(mergeCategoryWithStatic)
      }
    } catch {
      // Fall through to Supabase REST or static defaults if table isn't created yet.
    }
  }

  if (getSupabaseConfig()) {
    try {
      const supabase = createSupabasePublicClient()
      const { data, error } = await supabase
        .from('categories')
        .select('id, name, slug, image_url, sort_order')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
        .order('id', { ascending: true })

      if (!error && data && data.length > 0) {
        return (data as CategoryRow[]).map(mergeCategoryWithStatic)
      }
    } catch {
      // Fall back cleanly to static categories.
    }
  }

  return SHOP_CATEGORIES
}
