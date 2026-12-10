import type { Metadata } from 'next'
import { AuthCard } from '@/app/components/auth-card'
import { RegisterForm } from '@/app/components/register-form'

export const metadata: Metadata = {
  title: 'Create Account',
  description: 'Create an Aarki Fashion member account.',
}

export default function RegisterPage() {
  return (
    <AuthCard
      eyebrow="Join Aarki"
      title="Create Account"
      subtitle="Save wishlists, track orders, and enjoy festive member rewards."
    >
      <RegisterForm />
    </AuthCard>
  )
}
