import 'server-only'
import { query } from './db'
import { getSupabaseConfig } from './supabase/config'
import { createSupabaseServerClient } from './supabase/server'

export type AuthUser = {
  id: string
  username: string
  email: string
  fullName: string | null
}

/** Upserts a member profile row in Supabase PostgreSQL (`public.profiles`). */
export async function syncUserProfile(input: {
  id: string
  email: string
  username?: string
  fullName?: string | null
}): Promise<void> {
  if (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('YOUR_DB_PASSWORD')) {
    return
  }

  const fallbackUsername =
    input.username?.trim() ||
    `${input.email.split('@')[0] || 'member'}_${input.id.slice(0, 6)}`

  try {
    await query(
      `INSERT INTO public.profiles (id, username, email, full_name)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO UPDATE
       SET
         email = EXCLUDED.email,
         username = COALESCE(NULLIF(public.profiles.username, ''), EXCLUDED.username),
         full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
         updated_at = NOW()`,
      [input.id, fallbackUsername, input.email, input.fullName?.trim() || null]
    )
  } catch {
    // Profile trigger or missing schema should not block login callback flow.
  }
}

/** Resolves the currently authenticated Supabase user and PostgreSQL profile. */
export async function getCurrentUser(): Promise<AuthUser | null> {
  if (!getSupabaseConfig()) {
    return null
  }

  try {
    const supabase = await createSupabaseServerClient()
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    if (error || !user) {
      return null
    }

    const metaUsername =
      typeof user.user_metadata?.username === 'string'
        ? user.user_metadata.username
        : null
    const metaFullName =
      typeof user.user_metadata?.full_name === 'string'
        ? user.user_metadata.full_name
        : null

    if (
      process.env.DATABASE_URL &&
      !process.env.DATABASE_URL.includes('YOUR_DB_PASSWORD')
    ) {
      try {
        const result = await query<{
          username: string
          email: string
          full_name: string | null
        }>(
          `SELECT username, email, full_name
           FROM public.profiles
           WHERE id = $1
           LIMIT 1`,
          [user.id]
        )
        const profile = result.rows[0]
        if (profile) {
          return {
            id: user.id,
            username: profile.username,
            email: profile.email,
            fullName: profile.full_name,
          }
        }
      } catch {
        // Fallback to Supabase Auth metadata if profiles table is not initialized yet.
      }
    }

    return {
      id: user.id,
      username: metaUsername ?? user.email ?? 'Member',
      email: user.email ?? '',
      fullName: metaFullName,
    }
  } catch {
    return null
  }
}
