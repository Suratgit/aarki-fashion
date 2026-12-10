import { Suspense } from 'react'
import type { EmailOtpType } from '@supabase/supabase-js'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { AuthCard } from '@/app/components/auth-card'
import { ResetPasswordForm } from '@/app/components/reset-password-form'
import { getCurrentUser } from '@/lib/auth'
import { getSupabaseConfig } from '@/lib/supabase/config'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: 'Reset Password',
  description: 'Choose a new password for your account.',
}

async function ResetSessionLoader({
  searchParams,
}: {
  searchParams: Promise<{
    code?: string
    token_hash?: string
    type?: string
    error?: string
  }>
}) {
  await connection()
  const params = await searchParams

  if ((params.code || (params.token_hash && params.type)) && getSupabaseConfig()) {
    let exchangedOk = false
    try {
      const supabase = await createSupabaseServerClient()
      const res = params.code
        ? await supabase.auth.exchangeCodeForSession(params.code)
        : await supabase.auth.verifyOtp({
            token_hash: params.token_hash as string,
            type: params.type as EmailOtpType,
          })
      exchangedOk = !res.error && Boolean(res.data.user)
    } catch {
      exchangedOk = false
    }

    if (exchangedOk) {
      redirect('/reset-password')
    }

    return (
      <ResetPasswordForm
        hasSession={false}
        errorCode="recovery_link_invalid"
      />
    )
  }

  const user = await getCurrentUser()
  return (
    <ResetPasswordForm
      hasSession={Boolean(user)}
      errorCode={params.error}
    />
  )
}

export default function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{
    code?: string
    token_hash?: string
    type?: string
    error?: string
  }>
}) {
  return (
    <AuthCard
      eyebrow="Account Recovery"
      title="Set New Password"
      subtitle="Choose a new password for your account."
    >
      <Suspense fallback={<p className="text-xs text-[#57534E]">Loading…</p>}>
        <ResetSessionLoader searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  )
}
