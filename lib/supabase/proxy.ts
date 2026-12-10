import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { getSupabaseConfig } from './config'

/** Refreshes the Supabase Auth session cookie and forwards root auth callbacks. */
export async function updateSession(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl

  // If Supabase fell back to the root Site URL with an auth code/token_hash, route through /auth/callback.
  if (
    pathname === '/' &&
    (searchParams.has('code') ||
      (searchParams.has('token_hash') && searchParams.has('type')))
  ) {
    const callbackUrl = request.nextUrl.clone()
    callbackUrl.pathname = '/auth/callback'
    return NextResponse.redirect(callbackUrl)
  }

  let supabaseResponse = NextResponse.next({ request })

  const config = getSupabaseConfig()
  if (!config) {
    return supabaseResponse
  }

  const supabase = createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        )
        supabaseResponse = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        )
      },
    },
  })

  await supabase.auth.getUser()

  return supabaseResponse
}
