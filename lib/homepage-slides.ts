import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import type { HeroSlide } from '@/app/data/storefront'
import { query } from './db'
import { getSupabaseConfig } from './supabase/config'
import { createSupabasePublicClient } from './supabase/public'

type HomepageSlideRow = {
  id: string | number
  eyebrow: string | null
  title: string
  description: string | null
  primary_button_label: string
  primary_button_url: string
  secondary_button_label: string | null
  secondary_button_url: string | null
  image_url: string | null
  mobile_image_url: string | null
  image_alt: string | null
  background_color: string
  sort_order: number
}

function mapSlideRow(row: HomepageSlideRow): HeroSlide {
  return {
    id: String(row.id),
    eyebrow: row.eyebrow,
    title: row.title,
    description: row.description,
    primaryButtonLabel: row.primary_button_label,
    primaryButtonUrl: row.primary_button_url,
    secondaryButtonLabel: row.secondary_button_label,
    secondaryButtonUrl: row.secondary_button_url,
    imageUrl: row.image_url,
    mobileImageUrl: row.mobile_image_url,
    imageAlt: row.image_alt,
    backgroundColor: row.background_color || '#2D3D35',
    sortOrder: row.sort_order ?? 0,
  }
}

/**
 * Loads active homepage slides from `public.homepage_slides` ordered by `sort_order`.
 * Returns `[]` if the database is not yet configured or has no active slides.
 */
export async function getActiveHomepageSlides(): Promise<HeroSlide[]> {
  'use cache'
  cacheLife('minutes')
  cacheTag('catalog')
  const databaseUrl = process.env.DATABASE_URL?.trim()
  if (databaseUrl && !databaseUrl.includes('YOUR_DB_PASSWORD')) {
    try {
      const result = await query<HomepageSlideRow>(
        `SELECT
           id,
           eyebrow,
           title,
           description,
           primary_button_label,
           primary_button_url,
           secondary_button_label,
           secondary_button_url,
           image_url,
           mobile_image_url,
           image_alt,
           background_color,
           sort_order
         FROM public.homepage_slides
         WHERE is_active = TRUE
         ORDER BY sort_order ASC, id ASC`
      )

      if (result.rows.length > 0) {
        return result.rows.map(mapSlideRow)
      }
    } catch {
      // Fall through to Supabase REST or static defaults if table isn't created yet.
    }
  }

  if (getSupabaseConfig()) {
    try {
      const supabase = createSupabasePublicClient()
      const { data, error } = await supabase
        .from('homepage_slides')
        .select(
          'id, eyebrow, title, description, primary_button_label, primary_button_url, secondary_button_label, secondary_button_url, image_url, mobile_image_url, image_alt, background_color, sort_order'
        )
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
        .order('id', { ascending: true })

      if (!error && data && data.length > 0) {
        return (data as HomepageSlideRow[]).map(mapSlideRow)
      }
    } catch {
      // Fall back cleanly to default slides.
    }
  }

  return []
}
