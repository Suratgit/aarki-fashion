import type { EmailOtpType } from '@supabase/supabase-js'
import { NextResponse, type NextRequest } from 'next/server'
import { syncUserProfile } from '@/lib/auth'
import { createSupabaseServerClient } from '@/lib/supabase/server'

function isRecoverySession(
  accessToken: string | undefined,
  recoverySentAt: string | undefined,
  typeParam: string | null,
  nextParam: string | null
): boolean {
  if (typeParam === 'recovery' || nextParam === '/reset-password') {
    return true
  }

  if (accessToken) {
    try {
      const payload = JSON.parse(
        Buffer.from(accessToken.split('.')[1] ?? '', 'base64url').toString(
          'utf8'
        )
      ) as { amr?: Array<string | { method?: string }> }

      const methods = (payload.amr ?? []).map((entry) =>
        typeof entry === 'string' ? entry : entry.method ?? ''
      )
      if (methods.includes('recovery')) {
        return true
      }
      if (recoverySentAt && !methods.includes('password')) {
        const sentMs = Date.parse(recoverySentAt)
        if (!Number.isNaN(sentMs) && Date.now() - sentMs < 2 * 60 * 60 * 1000) {
          return true
        }
      }
    } catch {
      // Ignore malformed JWT payloads.
    }
  }

  return false
}

/** Exchanges Supabase PKCE codes or OTP token hashes for a session (verification & recovery). */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get('code')
  const tokenHash = searchParams.get('token_hash')
  const typeParam = searchParams.get('type')
  const nextParam = searchParams.get('next')

  const safeNext =
    nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')
      ? nextParam
      : null

  const isRecoveryHint =
    typeParam === 'recovery' || safeNext === '/reset-password'

  if (!code && !(tokenHash && typeParam)) {
    return NextResponse.redirect(
      isRecoveryHint
        ? `${origin}/reset-password`
        : `${origin}/login?error=auth_callback_failed`
    )
  }

  try {
    const supabase = await createSupabaseServerClient()
    const authResult = code
      ? await supabase.auth.exchangeCodeForSession(code)
      : await supabase.auth.verifyOtp({
          token_hash: tokenHash as string,
          type: typeParam as EmailOtpType,
        })

    const { data, error } = authResult

    if (!error && data.user) {
      await syncUserProfile({
        id: data.user.id,
        email: data.user.email ?? '',
        username:
          typeof data.user.user_metadata?.username === 'string'
            ? data.user.user_metadata.username
            : undefined,
        fullName:
          typeof data.user.user_metadata?.full_name === 'string'
            ? data.user.user_metadata.full_name
            : undefined,
      })

      const destination = isRecoverySession(
        data.session?.access_token,
        data.user.recovery_sent_at,
        typeParam,
        safeNext
      )
        ? '/reset-password'
        : safeNext ?? '/login'

      return NextResponse.redirect(`${origin}${destination}`)
    }
  } catch {
    // Fall through to error redirect below.
  }

  return NextResponse.redirect(
    isRecoveryHint
      ? `${origin}/reset-password?error=recovery_link_invalid`
      : `${origin}/login?error=auth_callback_failed`
  )
}
