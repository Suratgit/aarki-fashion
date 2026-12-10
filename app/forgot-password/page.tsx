import type { Metadata } from 'next'
import { AuthCard } from '@/app/components/auth-card'
import { ForgotPasswordForm } from '@/app/components/forgot-password-form'

export const metadata: Metadata = {
  title: 'Forgot Password',
  description: 'Request password reset instructions for your account.',
}

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      eyebrow="Account Recovery"
      title="Forgot Password"
      subtitle="Enter your username or email and we will send reset instructions."
    >
      <ForgotPasswordForm />
    </AuthCard>
  )
}
