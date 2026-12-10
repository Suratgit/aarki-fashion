import { Suspense } from 'react'
import type { Metadata } from 'next'
import { connection } from 'next/server'
import { AuthCard } from '@/app/components/auth-card'
import { LoginForm } from '@/app/components/login-form'
import { getCurrentUser } from '@/lib/auth'

export const metadata: Metadata = {
  title: 'Sign In',
  description: 'Sign in with your username and password to continue.',
}

async function LoginSessionContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  await connection()
  const [{ error }, user] = await Promise.all([searchParams, getCurrentUser()])

  const callbackError =
    error === 'auth_callback_failed'
      ? 'Your verification link is invalid or expired. Please try again.'
      : undefined

  return (
    <LoginForm
      initialUser={
        user ? { username: user.username, fullName: user.fullName } : null
      }
      callbackError={callbackError}
    />
  )
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  return (
    <AuthCard
      eyebrow="Member Access"
      title="Welcome Back"
      subtitle="Sign in with your username and password to continue."
    >
      <Suspense fallback={<LoginForm />}>
        <LoginSessionContent searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  )
}
