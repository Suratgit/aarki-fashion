import 'server-only'
import { query, withTransaction } from './db'
import { getSupabaseConfig } from './supabase/config'
import { isMissingTableError, isPostgresReady } from './supabase/db-helpers'
import { createSupabaseServerClient } from './supabase/server'

type BagItemRecord = {
  id: string
  quantity: number
  [key: string]: unknown
}

type WishlistItemRecord = {
  id: string
  [key: string]: unknown
}

export type CollectionDbResult<T> =
  | { ok: true; data: T }
  | { ok: false; schemaMissing?: boolean; error: string }

/** Reads cloud-synced shopping bag items for `userId`. */
export async function listUserBag(
  userId: string
): Promise<CollectionDbResult<BagItemRecord[]>> {
  if (isPostgresReady()) {
    try {
      const res = await query<{ snapshot: BagItemRecord; quantity: number }>(
        `SELECT snapshot, quantity
         FROM public.user_bag_items
         WHERE user_id = $1
         ORDER BY updated_at DESC`,
        [userId]
      )
      return {
        ok: true,
        data: res.rows.map((r) => ({ ...r.snapshot, quantity: r.quantity })),
      }
    } catch (error) {
      if (isMissingTableError(error, 'user_bag_items')) {
        return { ok: false, schemaMissing: true, error: 'Table not ready.' }
      }
      return { ok: false, error: 'Failed to load bag.' }
    }
  }

  if (getSupabaseConfig()) {
    try {
      const supabase = await createSupabaseServerClient()
      const { data, error } = await supabase
        .from('user_bag_items')
        .select('snapshot, quantity')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })

      if (error) {
        if (isMissingTableError(error, 'user_bag_items')) {
          return { ok: false, schemaMissing: true, error: 'Table not ready.' }
        }
        return { ok: false, error: error.message }
      }

      return {
        ok: true,
        data: (
          (data ?? []) as Array<{ snapshot: BagItemRecord; quantity: number }>
        ).map((r) => ({ ...r.snapshot, quantity: r.quantity })),
      }
    } catch {
      return { ok: false, error: 'Failed to load bag.' }
    }
  }

  return { ok: false, schemaMissing: true, error: 'Database not configured.' }
}

/** Replaces cloud-synced shopping bag items for `userId`. */
export async function replaceUserBag(
  userId: string,
  items: BagItemRecord[]
): Promise<CollectionDbResult<boolean>> {
  if (isPostgresReady()) {
    try {
      await withTransaction(async (client) => {
        await client.query(
          `DELETE FROM public.user_bag_items WHERE user_id = $1`,
          [userId]
        )
        for (const item of items) {
          await client.query(
            `INSERT INTO public.user_bag_items (user_id, product_id, quantity, snapshot)
             VALUES ($1, $2, $3, $4::jsonb)`,
            [userId, item.id, item.quantity, JSON.stringify(item)]
          )
        }
      })
      return { ok: true, data: true }
    } catch (error) {
      if (isMissingTableError(error, 'user_bag_items')) {
        return { ok: false, schemaMissing: true, error: 'Table not ready.' }
      }
      return { ok: false, error: 'Failed to sync bag.' }
    }
  }

  if (getSupabaseConfig()) {
    try {
      const supabase = await createSupabaseServerClient()
      const { error: delError } = await supabase
        .from('user_bag_items')
        .delete()
        .eq('user_id', userId)
      if (delError) {
        if (isMissingTableError(delError, 'user_bag_items')) {
          return { ok: false, schemaMissing: true, error: 'Table not ready.' }
        }
        return { ok: false, error: delError.message }
      }

      if (items.length > 0) {
        const { error: insError } = await supabase
          .from('user_bag_items')
          .insert(
            items.map((item) => ({
              user_id: userId,
              product_id: item.id,
              quantity: item.quantity,
              snapshot: item,
              updated_at: new Date().toISOString(),
            }))
          )
        if (insError) {
          return { ok: false, error: insError.message }
        }
      }

      return { ok: true, data: true }
    } catch {
      return { ok: false, error: 'Failed to sync bag.' }
    }
  }

  return { ok: false, schemaMissing: true, error: 'Database not configured.' }
}

/** Reads cloud-synced wishlist items for `userId`. */
export async function listUserWishlist(
  userId: string
): Promise<CollectionDbResult<WishlistItemRecord[]>> {
  if (isPostgresReady()) {
    try {
      const res = await query<{ snapshot: WishlistItemRecord }>(
        `SELECT snapshot
         FROM public.user_wishlist_items
         WHERE user_id = $1
         ORDER BY created_at DESC`,
        [userId]
      )
      return { ok: true, data: res.rows.map((r) => r.snapshot) }
    } catch (error) {
      if (isMissingTableError(error, 'user_wishlist_items')) {
        return { ok: false, schemaMissing: true, error: 'Table not ready.' }
      }
      return { ok: false, error: 'Failed to load wishlist.' }
    }
  }

  if (getSupabaseConfig()) {
    try {
      const supabase = await createSupabaseServerClient()
      const { data, error } = await supabase
        .from('user_wishlist_items')
        .select('snapshot')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (error) {
        if (isMissingTableError(error, 'user_wishlist_items')) {
          return { ok: false, schemaMissing: true, error: 'Table not ready.' }
        }
        return { ok: false, error: error.message }
      }

      return {
        ok: true,
        data: ((data ?? []) as Array<{ snapshot: WishlistItemRecord }>).map(
          (r) => r.snapshot
        ),
      }
    } catch {
      return { ok: false, error: 'Failed to load wishlist.' }
    }
  }

  return { ok: false, schemaMissing: true, error: 'Database not configured.' }
}

/** Replaces cloud-synced wishlist items for `userId`. */
export async function replaceUserWishlist(
  userId: string,
  items: WishlistItemRecord[]
): Promise<CollectionDbResult<boolean>> {
  if (isPostgresReady()) {
    try {
      await withTransaction(async (client) => {
        await client.query(
          `DELETE FROM public.user_wishlist_items WHERE user_id = $1`,
          [userId]
        )
        for (const item of items) {
          await client.query(
            `INSERT INTO public.user_wishlist_items (user_id, product_id, snapshot)
             VALUES ($1, $2, $3::jsonb)`,
            [userId, item.id, JSON.stringify(item)]
          )
        }
      })
      return { ok: true, data: true }
    } catch (error) {
      if (isMissingTableError(error, 'user_wishlist_items')) {
        return { ok: false, schemaMissing: true, error: 'Table not ready.' }
      }
      return { ok: false, error: 'Failed to sync wishlist.' }
    }
  }

  if (getSupabaseConfig()) {
    try {
      const supabase = await createSupabaseServerClient()
      const { error: delError } = await supabase
        .from('user_wishlist_items')
        .delete()
        .eq('user_id', userId)
      if (delError) {
        if (isMissingTableError(delError, 'user_wishlist_items')) {
          return { ok: false, schemaMissing: true, error: 'Table not ready.' }
        }
        return { ok: false, error: delError.message }
      }

      if (items.length > 0) {
        const { error: insError } = await supabase
          .from('user_wishlist_items')
          .insert(
            items.map((item) => ({
              user_id: userId,
              product_id: item.id,
              snapshot: item,
            }))
          )
        if (insError) {
          return { ok: false, error: insError.message }
        }
      }

      return { ok: true, data: true }
    } catch {
      return { ok: false, error: 'Failed to sync wishlist.' }
    }
  }

  return { ok: false, schemaMissing: true, error: 'Database not configured.' }
}
