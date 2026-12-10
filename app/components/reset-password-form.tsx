'use client'

import Link from 'next/link'
import { useActionState, useEffect, useState } from 'react'
import {
  resetPasswordAction,
  type ResetPasswordState,
} from '@/app/actions'
import { getSupabaseConfig } from '@/lib/supabase/config'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'
import { FormErrorBanner, primaryButtonClassName } from './form-ui'
import { PasswordField } from './password-field'

const initialState: ResetPasswordState = {
  status: 'idle',
}

type ResetPasswordFormProps = {
  hasSession: boolean
  errorCode?: string
}

/** Form to set a new password while authenticated in a Supabase recovery session. */
export function ResetPasswordForm({
  hasSession,
  errorCode,
}: ResetPasswordFormProps) {
  const [state, formAction, pending] = useActionState(
    resetPasswordAction,
    initialState
  )
  const [clientHasSession, setClientHasSession] = useState(hasSession)

  useEffect(() => {
    if (hasSession || !getSupabaseConfig()) {
      return
    }

    const supabase = createSupabaseBrowserClient()

    const hash = window.location.hash
    if (hash.includes('access_token=') && hash.includes('refresh_token=')) {
      const params = new URLSearchParams(hash.slice(1))
      const accessToken = params.get('access_token')
      const refreshToken = params.get('refresh_token')
      if (accessToken && refreshToken) {
        void supabase.auth
          .setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          })
          .then(({ data }) => {
            if (data.session) {
              setClientHasSession(true)
              window.history.replaceState(null, '', window.location.pathname)
            }
          })
      }
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (
        (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') &&
        session
      ) {
        setClientHasSession(true)
      }
    })

    return () => subscription.unsubscribe()
  }, [hasSession])

  const sessionReady = hasSession || clientHasSession

  if (!sessionReady) {
    const message =
      errorCode === 'recovery_link_invalid'
        ? 'This reset link has expired, was already used, or was opened in a different browser. Please request a new reset link.'
        : 'Your password reset link is missing, invalid, or expired.'

    return (
      <div className="space-y-4">
        <FormErrorBanner message={message} />
        <Link href="/forgot-password" className={primaryButtonClassName}>
          Request a New Reset Link
        </Link>
      </div>
    )
  }

  if (state.status === 'success') {
    return (
      <div className="space-y-5">
        <div
          role="status"
          className="rounded-xl border border-[#E5C687]/60 bg-[#FAF7F2] p-5 text-sm text-[#1C1917]"
        >
          <p className="text-[11px] font-semibold tracking-[0.18em] text-[#8B1E2B] uppercase">
            Password Updated
          </p>
          <p className="mt-1 font-serif text-2xl font-semibold text-[#1C1917]">
            All set
          </p>
          <p className="mt-1.5 text-xs text-[#57534E]">{state.message}</p>
        </div>

        <Link href="/login" className={primaryButtonClassName}>
          Sign In with New Password
        </Link>
      </div>
    )
  }

  const errors = state.fieldErrors

  return (
    <form action={formAction} noValidate className="space-y-4">
      {state.status === 'error' && state.message && (
        <FormErrorBanner message={state.message} />
      )}

      <div className="space-y-1.5">
        <label
          htmlFor="new-password"
          className="block text-xs font-semibold tracking-[0.1em] text-[#44403C] uppercase"
        >
          New password
        </label>
        <PasswordField
          id="new-password"
          name="password"
          autoComplete="new-password"
          placeholder="At least 6 characters"
          error={errors?.password}
          errorId="new-password-error"
        />
        {errors?.password && (
          <p id="new-password-error" className="text-xs text-[#8B1E2B]">
            {errors.password}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="confirm-new-password"
          className="block text-xs font-semibold tracking-[0.1em] text-[#44403C] uppercase"
        >
          Confirm new password
        </label>
        <PasswordField
          id="confirm-new-password"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Re-enter your new password"
          error={errors?.confirmPassword}
          errorId="confirm-new-password-error"
        />
        {errors?.confirmPassword && (
          <p id="confirm-new-password-error" className="text-xs text-[#8B1E2B]">
            {errors.confirmPassword}
          </p>
        )}
      </div>

      <div className="pt-1">
        <button
          type="submit"
          disabled={pending}
          className={primaryButtonClassName}
        >
          {pending ? 'Updating password...' : 'Update Password'}
        </button>
      </div>
    </form>
  )
}
