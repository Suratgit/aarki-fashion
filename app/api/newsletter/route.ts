import { NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { getSupabaseConfig } from '@/lib/supabase/config'
import {
  isMissingTableError,
  isPostgresReady,
  NO_STORE_HEADERS,
} from '@/lib/supabase/db-helpers'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  let body: { email?: string }
  try {
    body = (await request.json()) as { email?: string }
  } catch {
    return NextResponse.json(
      { error: 'Invalid request body.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const email = (body.email ?? '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: 'Please enter a valid email address.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  if (isPostgresReady()) {
    try {
      await query(
        `INSERT INTO public.newsletter_subscribers (email)
         VALUES ($1)
         ON CONFLICT DO NOTHING`,
        [email]
      )
      return NextResponse.json(
        { ok: true, savedToDb: true },
        { status: 201, headers: NO_STORE_HEADERS }
      )
    } catch (error) {
      if (!isMissingTableError(error, 'newsletter_subscribers')) {
        return NextResponse.json(
          { error: 'Subscription failed. Please try again.' },
          { status: 500, headers: NO_STORE_HEADERS }
        )
      }
    }
  }

  if (getSupabaseConfig()) {
    try {
      const supabase = await createSupabaseServerClient()
      const { error } = await supabase
        .from('newsletter_subscribers')
        .insert({ email })

      // 23505 = already subscribed (unique index on lower(email)), treat as success.
      if (!error || error.code === '23505') {
        return NextResponse.json(
          { ok: true, savedToDb: true },
          { status: 201, headers: NO_STORE_HEADERS }
        )
      }

      if (!isMissingTableError(error, 'newsletter_subscribers')) {
        return NextResponse.json(
          { error: error.message },
          { status: 500, headers: NO_STORE_HEADERS }
        )
      }
    } catch {
      // Fall through cleanly if table is not created yet.
    }
  }

  return NextResponse.json(
    { ok: true, savedToDb: false },
    { status: 200, headers: NO_STORE_HEADERS }
  )
}
