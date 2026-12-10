'use client'

import Link from 'next/link'
import { useActionState, useEffect } from 'react'
import { registerAction, type RegisterState } from '@/app/actions'
import { notifyAuthChanged } from '@/app/hooks/use-auth-user'
import {
  authInputClassName,
  FormErrorBanner,
  primaryButtonClassName,
} from './form-ui'
import { PasswordField } from './password-field'

const initialState: RegisterState = {
  status: 'idle',
}

/** Boutique registration form creating a new user and session in PostgreSQL. */
export function RegisterForm() {
  const [state, formAction, pending] = useActionState(
    registerAction,
    initialState
  )

  useEffect(() => {
    if (
      state.status === 'success' &&
      !state.requiresEmailVerification &&
      state.username
    ) {
      notifyAuthChanged({
        username: state.username,
        email: state.email ?? '',
        fullName: state.fullName ?? null,
      })
    }
  }, [
    state.status,
    state.requiresEmailVerification,
    state.username,
    state.email,
    state.fullName,
  ])

  if (state.status === 'success') {
    const needsVerify = Boolean(state.requiresEmailVerification)

    return (
      <div className="space-y-5">
        <div
          role="status"
          className="rounded-xl border border-[#E5C687]/60 bg-[#FAF7F2] p-5 text-sm text-[#1C1917]"
        >
          <p className="text-[11px] font-semibold tracking-[0.18em] text-[#8B1E2B] uppercase">
            {needsVerify ? 'Verify Your Email' : 'Account Created'}
          </p>
          <p className="mt-1 font-serif text-2xl font-semibold text-[#1C1917]">
            {needsVerify ? 'Check your inbox' : `Welcome, ${state.username}`}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
            {state.message}
          </p>
        </div>

        <Link
          href={needsVerify ? '/login' : '/'}
          className={primaryButtonClassName}
        >
          {needsVerify ? 'Go to Sign In' : 'Explore Collections'}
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
          htmlFor="fullName"
          className="block text-xs font-semibold tracking-[0.1em] text-[#44403C] uppercase"
        >
          Full name
        </label>
        <input
          id="fullName"
          name="fullName"
          type="text"
          autoComplete="name"
          defaultValue={state.fullName ?? ''}
          aria-invalid={Boolean(errors?.fullName)}
          aria-describedby={errors?.fullName ? 'fullName-error' : undefined}
          placeholder="Optional"
          className={authInputClassName}
        />
        {errors?.fullName && (
          <p id="fullName-error" className="text-xs text-[#8B1E2B]">
            {errors.fullName}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="username"
          className="block text-xs font-semibold tracking-[0.1em] text-[#44403C] uppercase"
        >
          Username
        </label>
        <input
          id="username"
          name="username"
          type="text"
          autoComplete="username"
          required
          defaultValue={state.username ?? ''}
          aria-invalid={Boolean(errors?.username)}
          aria-describedby={errors?.username ? 'reg-username-error' : undefined}
          placeholder="Choose a username"
          className={authInputClassName}
        />
        {errors?.username && (
          <p id="reg-username-error" className="text-xs text-[#8B1E2B]">
            {errors.username}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="email"
          className="block text-xs font-semibold tracking-[0.1em] text-[#44403C] uppercase"
        >
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.email ?? ''}
          aria-invalid={Boolean(errors?.email)}
          aria-describedby={errors?.email ? 'reg-email-error' : undefined}
          placeholder="you@example.com"
          className={authInputClassName}
        />
        {errors?.email && (
          <p id="reg-email-error" className="text-xs text-[#8B1E2B]">
            {errors.email}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="reg-password"
          className="block text-xs font-semibold tracking-[0.1em] text-[#44403C] uppercase"
        >
          Password
        </label>
        <PasswordField
          id="reg-password"
          name="password"
          autoComplete="new-password"
          placeholder="At least 6 characters"
          error={errors?.password}
          errorId="reg-password-error"
        />
        {errors?.password && (
          <p id="reg-password-error" className="text-xs text-[#8B1E2B]">
            {errors.password}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="reg-confirm"
          className="block text-xs font-semibold tracking-[0.1em] text-[#44403C] uppercase"
        >
          Confirm password
        </label>
        <PasswordField
          id="reg-confirm"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          error={errors?.confirmPassword}
          errorId="reg-confirm-error"
        />
        {errors?.confirmPassword && (
          <p id="reg-confirm-error" className="text-xs text-[#8B1E2B]">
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
          {pending ? 'Creating account...' : 'Create Account'}
        </button>
      </div>

      <p className="pt-2 text-center text-xs text-[#57534E]">
        Already have an account?{' '}
        <Link
          href="/login"
          className="font-semibold text-[#8B1E2B] underline-offset-4 transition hover:text-[#6E1520] hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  )
}
