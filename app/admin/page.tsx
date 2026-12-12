import Link from 'next/link'
import { Suspense } from 'react'
import type { Metadata } from 'next'
import { connection } from 'next/server'
import { AdminDashboard } from '@/app/components/admin/admin-dashboard'
import { BrandLogo } from '@/app/components/brand-logo'
import { getAdminSession, loadAdminDashboardData } from '@/lib/admin'

export const metadata: Metadata = {
  title: 'Admin Dashboard',
  description:
    'Manage Aarki Fashion orders, jewellery catalog, categories, homepage slides, and customer inquiries.',
}

async function AdminGate() {
  await connection()
  const session = await getAdminSession()

  if (session.status === 'unconfigured') {
    return (
      <AdminNoticeCard
        eyebrow="Setup Required"
        title="Supabase Is Not Configured"
        description="Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your environment before opening the Admin Dashboard."
      />
    )
  }

  if (session.status === 'unauthenticated') {
    return (
      <AdminNoticeCard
        eyebrow="Admin Access"
        title="Sign In to Continue"
        description="Sign in with your authorized Aarki Fashion admin account to manage orders, products, categories, and customer inquiries."
        actionHref="/login"
        actionLabel="Sign In"
      />
    )
  }

  if (session.status === 'schema_missing') {
    return (
      <AdminNoticeCard
        eyebrow="One-Time Database Migration"
        title="Initialize Admin Permissions"
        description="Run db/admin-setup.sql in your Supabase SQL Editor, then grant admin access to your account:"
        sqlSnippet={`UPDATE public.profiles SET is_admin = TRUE WHERE LOWER(email) = LOWER('${session.user.email}');`}
      />
    )
  }

  if (session.status === 'forbidden') {
    return (
      <AdminNoticeCard
        eyebrow="Access Restricted"
        title="Admin Role Required"
        description={`You are currently signed in as ${session.user.email}, which does not have admin access yet. Run this SQL once in Supabase SQL Editor and refresh:`}
        sqlSnippet={`UPDATE public.profiles SET is_admin = TRUE WHERE LOWER(email) = LOWER('${session.user.email}');`}
      />
    )
  }

  const data = await loadAdminDashboardData(session.supabase)
  return (
    <AdminDashboard
      adminUsername={session.user.username}
      adminEmail={session.user.email}
      initialData={data}
    />
  )
}

function AdminNoticeCard({
  eyebrow,
  title,
  description,
  actionHref,
  actionLabel,
  sqlSnippet,
}: {
  eyebrow: string
  title: string
  description: string
  actionHref?: string
  actionLabel?: string
  sqlSnippet?: string
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF7F2] px-4 py-12 text-[#1C1917]">
      <div className="w-full max-w-lg rounded-2xl border border-[#E8DFD3] bg-white p-8 shadow-sm">
        <div className="mb-6 flex justify-center">
          <Link href="/">
            <BrandLogo />
          </Link>
        </div>

        <p className="text-center text-[11px] font-semibold tracking-[0.22em] text-[#8B1E2B] uppercase">
          {eyebrow}
        </p>
        <h1 className="mt-2 text-center font-serif text-3xl font-semibold">
          {title}
        </h1>
        <p className="mt-3 text-center text-xs leading-relaxed text-[#57534E] sm:text-sm">
          {description}
        </p>

        {sqlSnippet && (
          <pre className="mt-4 overflow-x-auto rounded-xl border border-[#E8DFD3] bg-[#FAF7F2] p-3 text-[11px] text-[#1C1917]">
            {sqlSnippet}
          </pre>
        )}

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {actionHref && actionLabel && (
            <Link
              href={actionHref}
              className="rounded-lg bg-[#8B1E2B] px-5 py-2.5 text-xs font-semibold tracking-[0.14em] text-white uppercase transition hover:bg-[#6E1520]"
            >
              {actionLabel}
            </Link>
          )}
          <Link
            href="/"
            className="rounded-lg border border-[#DDD3C5] px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#44403C] uppercase transition hover:border-[#8B1E2B] hover:text-[#8B1E2B]"
          >
            Back to Storefront
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] text-xs font-semibold tracking-[0.16em] text-[#8B1E2B] uppercase">
          Loading Admin Atelier...
        </div>
      }
    >
      <AdminGate />
    </Suspense>
  )
}
