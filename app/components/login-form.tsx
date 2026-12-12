'use client'

import Link from 'next/link'
import { useActionState, useEffect, useState, useTransition } from 'react'
import {
  loginAction,
  logoutAction,
  type LoginState,
} from '@/app/actions'
import { notifyAuthChanged } from '@/app/hooks/use-auth-user'
import {
  authInputClassName,
  FormErrorBanner,
  primaryButtonClassName,
  secondaryButtonClassName,
} from './form-ui'
import { PasswordField } from './password-field'

const initialState: LoginState = {
  status: 'idle',
}

type LoginFormProps = {
  initialUser?: {
    username: string
    fullName: string | null
  } | null
  callbackError?: string
}

/** Interactive username/password login form backed by PostgreSQL sessions. */
export function LoginForm({
  initialUser = null,
  callbackError,
}: LoginFormProps) {
  const [state, formAction, pending] = useActionState(loginAction, initialState)
  const [signedOut, setSignedOut] = useState(false)
  const [isLoggingOut, startLogout] = useTransition()

  useEffect(() => {
    if (state.status === 'success' && state.username) {
      notifyAuthChanged({
        username: state.username,
        email: state.email ?? '',
        fullName: state.fullName ?? null,
      })
    }
  }, [state.status, state.username, state.email, state.fullName])

  const activeUsername =
    state.status === 'success'
      ? state.username
      : !signedOut && initialUser
        ? initialUser.username
        : null

  const isSignedIn = Boolean(activeUsername) && !signedOut

  if (isSignedIn && activeUsername) {
    return (
      <div className="space-y-5">
        <div
          role="status"
          className="rounded-xl border border-[#E5C687]/60 bg-[#FAF7F2] p-5 text-sm text-[#1C1917]"
        >
          <p className="text-[11px] font-semibold tracking-[0.18em] text-[#8B1E2B] uppercase">
            Boutique Member
          </p>
          <p className="mt-1 font-serif text-2xl font-semibold text-[#1C1917]">
            Welcome back, {activeUsername}
          </p>
          <p className="mt-1 text-xs text-[#57534E]">
            {state.status === 'success'
              ? state.message
              : 'Your session is active.'}
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#E8DFD3] pt-3.5 text-center text-[11px] font-medium text-[#44403C] sm:grid-cols-4">
            <Link
              href="/"
              className="rounded-lg bg-white px-2 py-2 ring-1 ring-[#E8DFD3] transition hover:border-[#8B1E2B] hover:text-[#8B1E2B]"
            >
              Shop Home
            </Link>
            <Link
              href="/account"
              className="rounded-lg bg-white px-2 py-2 font-semibold text-[#8B1E2B] ring-1 ring-[#8B1E2B]/40 transition hover:bg-[#FDF3F4]"
            >
              Saved Addresses
            </Link>
            <Link
              href="/orders"
              className="rounded-lg bg-white px-2 py-2 ring-1 ring-[#E8DFD3] transition hover:border-[#8B1E2B] hover:text-[#8B1E2B]"
            >
              Placed Orders
            </Link>
            <Link
              href="/#wedding-store"
              className="rounded-lg bg-white px-2 py-2 ring-1 ring-[#E8DFD3] transition hover:border-[#8B1E2B] hover:text-[#8B1E2B]"
            >
              Bridal Edit
            </Link>
          </div>
        </div>

        <button
          type="button"
          disabled={isLoggingOut}
          onClick={() => {
            startLogout(async () => {
              await logoutAction()
              setSignedOut(true)
              notifyAuthChanged(null)
            })
          }}
          className={secondaryButtonClassName}
        >
          {isLoggingOut ? 'Signing out...' : 'Sign out'}
        </button>
      </div>
    )
  }

  const usernameError = state.fieldErrors?.username
  const passwordError = state.fieldErrors?.password

  return (
    <form
      action={formAction}
      onSubmit={() => setSignedOut(false)}
      noValidate
      className="space-y-4"
    >
      {state.status === 'error' && state.message ? (
        <FormErrorBanner message={state.message} />
      ) : callbackError ? (
        <FormErrorBanner message={callbackError} />
      ) : null}

      <div className="space-y-1.5">
        <label
          htmlFor="username"
          className="block text-xs font-semibold tracking-[0.1em] text-[#44403C] uppercase"
        >
          Username or email
        </label>
        <input
          id="username"
          name="username"
          type="text"
          autoComplete="username"
          required
          defaultValue={state.username ?? ''}
          aria-invalid={Boolean(usernameError)}
          aria-describedby={usernameError ? 'username-error' : undefined}
          placeholder="Enter your username or email"
          className={authInputClassName}
        />
        {usernameError && (
          <p id="username-error" className="text-xs text-[#8B1E2B]">
            {usernameError}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="password"
            className="block text-xs font-semibold tracking-[0.1em] text-[#44403C] uppercase"
          >
            Password
          </label>
          <Link
            href="/forgot-password"
            className="text-xs font-medium text-[#8B1E2B] underline-offset-4 transition hover:text-[#6E1520] hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <PasswordField
          id="password"
          name="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          error={passwordError}
          errorId="password-error"
        />
        {passwordError && (
          <p id="password-error" className="text-xs text-[#8B1E2B]">
            {passwordError}
          </p>
        )}
      </div>

      <label className="flex cursor-pointer items-center gap-2.5 pt-0.5 text-xs text-[#57534E]">
        <input
          type="checkbox"
          name="remember"
          className="h-4 w-4 rounded border-[#D6CCBF] accent-[#8B1E2B]"
        />
        <span>Keep me signed in on this device</span>
      </label>

      <div className="pt-1">
        <button
          type="submit"
          disabled={pending}
          className={primaryButtonClassName}
        >
          {pending ? 'Signing in...' : 'Sign In'}
        </button>
      </div>

      <div className="space-y-1.5 pt-2 text-center text-xs text-[#57534E]">
        <p>
          New to Aarki Fashion?{' '}
          <Link
            href="/register"
            className="font-semibold text-[#8B1E2B] underline-offset-4 transition hover:text-[#6E1520] hover:underline"
          >
            Create an account
          </Link>
        </p>
        <p>
          <Link
            href="/orders"
            className="font-medium text-[#44403C] underline-offset-4 transition hover:text-[#8B1E2B] hover:underline"
          >
            View Placed Orders →
          </Link>
        </p>
      </div>
    </form>
  )
}
