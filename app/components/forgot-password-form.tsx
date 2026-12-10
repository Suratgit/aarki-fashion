'use client'

import Link from 'next/link'
import { useActionState, useState } from 'react'
import {
  forgotPasswordAction,
  type ForgotPasswordState,
} from '@/app/actions'
import {
  authInputClassName,
  FormErrorBanner,
  primaryButtonClassName,
  secondaryButtonClassName,
} from './form-ui'

const initialState: ForgotPasswordState = {
  status: 'idle',
}

/** Interactive forgot-password form styled for the boutique storefront. */
export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(
    forgotPasswordAction,
    initialState
  )
  const [resetView, setResetView] = useState(false)

  const isSubmitted = state.status === 'success' && !resetView
  const identifierError = state.fieldErrors?.identifier

  if (isSubmitted) {
    return (
      <div className="space-y-5">
        <div
          role="status"
          className="rounded-xl border border-[#E5C687]/60 bg-[#FAF7F2] p-5 text-sm text-[#1C1917]"
        >
          <p className="text-[11px] font-semibold tracking-[0.18em] text-[#8B1E2B] uppercase">
            Recovery Sent
          </p>
          <p className="mt-1 font-serif text-2xl font-semibold text-[#1C1917]">
            Check your inbox
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
            {state.message}
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          <Link href="/login" className={primaryButtonClassName}>
            Back to Sign In
          </Link>
          <button
            type="button"
            onClick={() => setResetView(true)}
            className={secondaryButtonClassName}
          >
            Try another username or email
          </button>
        </div>
      </div>
    )
  }

  return (
    <form
      action={formAction}
      onSubmit={() => setResetView(false)}
      noValidate
      className="space-y-4"
    >
      {state.status === 'error' && state.message && (
        <FormErrorBanner message={state.message} />
      )}

      <div className="space-y-1.5">
        <label
          htmlFor="identifier"
          className="block text-xs font-semibold tracking-widest text-[#44403C] uppercase"
        >
          Username or email
        </label>
        <input
          id="identifier"
          name="identifier"
          type="text"
          autoComplete="username"
          required
          defaultValue={state.identifier ?? ''}
          aria-invalid={Boolean(identifierError)}
          aria-describedby={identifierError ? 'identifier-error' : undefined}
          placeholder="Enter your username or email"
          className={authInputClassName}
        />
        {identifierError && (
          <p id="identifier-error" className="text-xs text-[#8B1E2B]">
            {identifierError}
          </p>
        )}
      </div>

      <div className="pt-1">
        <button
          type="submit"
          disabled={pending}
          className={primaryButtonClassName}
        >
          {pending ? 'Sending instructions...' : 'Send Reset Instructions'}
        </button>
      </div>

      <div className="pt-2 text-center">
        <Link
          href="/login"
          className="text-xs font-medium text-[#8B1E2B] underline-offset-4 transition hover:text-[#6E1520] hover:underline"
        >
          ← Back to sign in
        </Link>
      </div>
    </form>
  )
}
