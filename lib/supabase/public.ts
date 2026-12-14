import { createClient } from '@supabase/supabase-js'
import { getSupabaseConfig } from './config'

/**
 * Cookie-free public Supabase client for reading public storefront catalog tables
 * (`categories`, `products`, `product_images`, `homepage_slides`, `nav_menu_items`)
 * safely inside Next.js `'use cache'` functions.
 */
export function createSupabasePublicClient() {
  const config = getSupabaseConfig()
  if (!config) {
    throw new Error(
      'Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.'
    )
  }

  return createClient(config.url, config.anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  })
}
