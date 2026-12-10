import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'

/** Returns the authenticated user's public profile fields from Supabase + PostgreSQL. */
export async function GET() {
  const user = await getCurrentUser()

  return NextResponse.json(
    {
      user: user
        ? {
            username: user.username,
            email: user.email,
            fullName: user.fullName,
          }
        : null,
    },
    {
      headers: {
        'Cache-Control': 'no-store',
      },
    }
  )
}
