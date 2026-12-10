'use server'

import { revalidatePath } from 'next/cache'
import { syncUserProfile } from '@/lib/auth'
import { query } from '@/lib/db'
import { getSiteUrl, getSupabaseConfig } from '@/lib/supabase/config'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export type LoginState = {
  status: 'idle' | 'error' | 'success'
  message?: string
  username?: string
  email?: string
  fullName?: string | null
  fieldErrors?: {
    username?: string
    password?: string
  }
}

export type RegisterState = {
  status: 'idle' | 'error' | 'success'
  message?: string
  requiresEmailVerification?: boolean
  username?: string
  email?: string
  fullName?: string
  fieldErrors?: {
    fullName?: string
    username?: string
    email?: string
    password?: string
    confirmPassword?: string
  }
}

export type ForgotPasswordState = {
  status: 'idle' | 'error' | 'success'
  message?: string
  identifier?: string
  fieldErrors?: {
    identifier?: string
  }
}

export type ResetPasswordState = {
  status: 'idle' | 'error' | 'success'
  message?: string
  fieldErrors?: {
    password?: string
    confirmPassword?: string
  }
}

function isPostgresConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim()
  return Boolean(url && !url.includes('YOUR_DB_PASSWORD'))
}

async function resolveEmailByIdentifier(
  identifier: string
): Promise<{ email: string | null; username?: string; dbError?: string }> {
  if (identifier.includes('@')) {
    return { email: identifier }
  }

  if (!isPostgresConfigured()) {
    return {
      email: null,
      dbError:
        'Username sign-in requires DATABASE_URL in .env.local. You can sign in using your email address instead.',
    }
  }

  try {
    const result = await query<{ email: string; username: string }>(
      `SELECT email, username
       FROM public.profiles
       WHERE LOWER(username) = LOWER($1)
       LIMIT 1`,
      [identifier]
    )
    const row = result.rows[0]
    return row ? { email: row.email, username: row.username } : { email: null }
  } catch {
    return {
      email: null,
      dbError:
        'Could not look up username in PostgreSQL. Verify DATABASE_URL and run "npm run db:setup".',
    }
  }
}

export async function loginAction(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const rawUsername = formData.get('username')
  const rawPassword = formData.get('password')

  const identifier = typeof rawUsername === 'string' ? rawUsername.trim() : ''
  const password = typeof rawPassword === 'string' ? rawPassword : ''

  const fieldErrors: LoginState['fieldErrors'] = {}

  if (!identifier) {
    fieldErrors.username = 'Username or email is required.'
  } else if (identifier.length < 3) {
    fieldErrors.username = 'Must be at least 3 characters.'
  }

  if (!password) {
    fieldErrors.password = 'Password is required.'
  } else if (password.length < 6) {
    fieldErrors.password = 'Password must be at least 6 characters.'
  }

  if (fieldErrors.username || fieldErrors.password) {
    return {
      status: 'error',
      message: 'Please fix the highlighted fields.',
      username: identifier,
      fieldErrors,
    }
  }

  if (!getSupabaseConfig()) {
    return {
      status: 'error',
      message:
        'Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.',
      username: identifier,
    }
  }

  const resolved = await resolveEmailByIdentifier(identifier)
  if (resolved.dbError) {
    return {
      status: 'error',
      message: resolved.dbError,
      username: identifier,
    }
  }

  if (!resolved.email) {
    return {
      status: 'error',
      message: 'Invalid username or password.',
      username: identifier,
    }
  }

  try {
    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase.auth.signInWithPassword({
      email: resolved.email,
      password,
    })

    if (error || !data.user) {
      const msg = error?.message.toLowerCase().includes('email not confirmed')
        ? 'Please confirm your email address before signing in.'
        : 'Invalid username or password.'
      return {
        status: 'error',
        message: msg,
        username: identifier,
      }
    }

    const displayUsername =
      resolved.username ??
      (typeof data.user.user_metadata?.username === 'string'
        ? data.user.user_metadata.username
        : data.user.email ?? identifier)

    await syncUserProfile({
      id: data.user.id,
      email: data.user.email ?? resolved.email,
      username: displayUsername,
      fullName:
        typeof data.user.user_metadata?.full_name === 'string'
          ? data.user.user_metadata.full_name
          : null,
    })

    revalidatePath('/login')

    return {
      status: 'success',
      message: `Signed in as ${displayUsername}.`,
      username: displayUsername,
      email: data.user.email ?? resolved.email,
      fullName:
        typeof data.user.user_metadata?.full_name === 'string'
          ? data.user.user_metadata.full_name
          : null,
    }
  } catch {
    return {
      status: 'error',
      message: 'Unable to sign in right now. Please try again.',
      username: identifier,
    }
  }
}

export async function registerAction(
  _prevState: RegisterState,
  formData: FormData
): Promise<RegisterState> {
  const fullName = String(formData.get('fullName') ?? '').trim()
  const username = String(formData.get('username') ?? '').trim()
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')
  const confirmPassword = String(formData.get('confirmPassword') ?? '')

  const fieldErrors: RegisterState['fieldErrors'] = {}

  if (fullName && fullName.length < 2) {
    fieldErrors.fullName = 'Name must be at least 2 characters.'
  }
  if (!username) {
    fieldErrors.username = 'Username is required.'
  } else if (!/^[a-zA-Z0-9_]{3,32}$/.test(username)) {
    fieldErrors.username =
      'Use 3–32 letters, numbers, or underscores only.'
  }
  if (!email) {
    fieldErrors.email = 'Email is required.'
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fieldErrors.email = 'Enter a valid email address.'
  }
  if (!password) {
    fieldErrors.password = 'Password is required.'
  } else if (password.length < 6) {
    fieldErrors.password = 'Password must be at least 6 characters.'
  }
  if (confirmPassword !== password) {
    fieldErrors.confirmPassword = 'Passwords do not match.'
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      status: 'error',
      message: 'Please fix the highlighted fields.',
      fullName,
      username,
      email,
      fieldErrors,
    }
  }

  if (!getSupabaseConfig()) {
    return {
      status: 'error',
      message:
        'Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.',
      fullName,
      username,
      email,
    }
  }

  if (isPostgresConfigured()) {
    try {
      const existing = await query<{ username: string; email: string }>(
        `SELECT username, email
         FROM public.profiles
         WHERE LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($2)
         LIMIT 1`,
        [username, email]
      )

      if (existing.rows[0]) {
        const taken = existing.rows[0]
        const duplicateErrors: RegisterState['fieldErrors'] = {}
        if (taken.username.toLowerCase() === username.toLowerCase()) {
          duplicateErrors.username = 'This username is already taken.'
        }
        if (taken.email.toLowerCase() === email.toLowerCase()) {
          duplicateErrors.email = 'An account with this email already exists.'
        }
        return {
          status: 'error',
          message: 'Account details are already in use.',
          fullName,
          username,
          email,
          fieldErrors: duplicateErrors,
        }
      }
    } catch {
      // Allow Supabase Auth signup to proceed even if schema hasn't been pushed yet.
    }
  }

  try {
    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username,
          full_name: fullName || null,
        },
        emailRedirectTo: `${getSiteUrl()}/auth/callback?next=/login`,
      },
    })

    if (error) {
      const isDuplicate = error.message.toLowerCase().includes('already registered')
      return {
        status: 'error',
        message: isDuplicate
          ? 'An account with this email already exists.'
          : error.message,
        fullName,
        username,
        email,
        fieldErrors: isDuplicate
          ? { email: 'An account with this email already exists.' }
          : undefined,
      }
    }

    if (data.user?.identities && data.user.identities.length === 0) {
      return {
        status: 'error',
        message: 'An account with this email already exists.',
        fullName,
        username,
        email,
        fieldErrors: { email: 'An account with this email already exists.' },
      }
    }

    if (data.user) {
      await syncUserProfile({
        id: data.user.id,
        email,
        username,
        fullName: fullName || null,
      })
    }

    const requiresEmailVerification = !data.session
    revalidatePath('/login')
    revalidatePath('/register')

    return {
      status: 'success',
      requiresEmailVerification,
      message: requiresEmailVerification
        ? `We sent a confirmation link to ${email}. Verify your email, then sign in.`
        : `Account created and signed in as ${username}.`,
      username,
      email,
      fullName,
    }
  } catch {
    return {
      status: 'error',
      message: 'Unable to create your account right now. Please try again.',
      fullName,
      username,
      email,
    }
  }
}

export async function logoutAction(): Promise<void> {
  if (getSupabaseConfig()) {
    try {
      const supabase = await createSupabaseServerClient()
      await supabase.auth.signOut()
    } catch {
      // Ignore sign-out errors if Supabase config is incomplete.
    }
  }
  revalidatePath('/login')
}

export async function forgotPasswordAction(
  _prevState: ForgotPasswordState,
  formData: FormData
): Promise<ForgotPasswordState> {
  const rawIdentifier = formData.get('identifier')
  const identifier =
    typeof rawIdentifier === 'string' ? rawIdentifier.trim() : ''

  if (!identifier) {
    return {
      status: 'error',
      message: 'Please enter your username or email.',
      fieldErrors: {
        identifier: 'Username or email is required.',
      },
    }
  }

  if (identifier.length < 3) {
    return {
      status: 'error',
      message: 'Please enter a valid username or email.',
      identifier,
      fieldErrors: {
        identifier: 'Must be at least 3 characters.',
      },
    }
  }

  if (!getSupabaseConfig()) {
    return {
      status: 'error',
      message:
        'Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.',
      identifier,
    }
  }

  const resolved = await resolveEmailByIdentifier(identifier)
  if (resolved.dbError) {
    return {
      status: 'error',
      message: resolved.dbError,
      identifier,
    }
  }

  try {
    if (resolved.email) {
      const supabase = await createSupabaseServerClient()
      const { error } = await supabase.auth.resetPasswordForEmail(
        resolved.email,
        {
          redirectTo: `${getSiteUrl()}/auth/callback?next=/reset-password`,
        }
      )
      if (error) {
        const isRateLimit =
          error.status === 429 ||
          error.message.toLowerCase().includes('rate limit')
        return {
          status: 'error',
          message: isRateLimit
            ? 'Email sending limit reached on Supabase’s built-in mailer (2 emails/hour). Please wait before retrying, or enable Custom SMTP in Supabase Authentication settings.'
            : error.message,
          identifier,
        }
      }
    }

    return {
      status: 'success',
      message: `If an account matches "${identifier}", a password reset link has been sent to the associated email.`,
      identifier,
    }
  } catch {
    return {
      status: 'error',
      message: 'Unable to send reset instructions right now. Please try again.',
      identifier,
    }
  }
}

export async function resetPasswordAction(
  _prevState: ResetPasswordState,
  formData: FormData
): Promise<ResetPasswordState> {
  const password = String(formData.get('password') ?? '')
  const confirmPassword = String(formData.get('confirmPassword') ?? '')

  const fieldErrors: ResetPasswordState['fieldErrors'] = {}
  if (!password || password.length < 6) {
    fieldErrors.password = 'Password must be at least 6 characters.'
  }
  if (confirmPassword !== password) {
    fieldErrors.confirmPassword = 'Passwords do not match.'
  }

  if (fieldErrors.password || fieldErrors.confirmPassword) {
    return {
      status: 'error',
      message: 'Please fix the highlighted fields.',
      fieldErrors,
    }
  }

  if (!getSupabaseConfig()) {
    return {
      status: 'error',
      message:
        'Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.',
    }
  }

  try {
    const supabase = await createSupabaseServerClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return {
        status: 'error',
        message:
          'Your recovery session is missing or expired. Please request a new reset link.',
      }
    }

    const { error } = await supabase.auth.updateUser({ password })
    if (error) {
      return {
        status: 'error',
        message: error.message,
      }
    }

    return {
      status: 'success',
      message: 'Your password has been updated. You can now sign in.',
    }
  } catch {
    return {
      status: 'error',
      message: 'Unable to update password right now. Please try again.',
    }
  }
}
