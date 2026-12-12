import { NextResponse } from 'next/server'
import { loadAdminDashboardData, requireAdminApi } from '@/lib/admin'
import { NO_STORE_HEADERS } from '@/lib/supabase/db-helpers'

export async function GET() {
  const auth = await requireAdminApi()
  if (!auth.ok) return auth.response

  const data = await loadAdminDashboardData(auth.supabase)
  return NextResponse.json(data, { headers: NO_STORE_HEADERS })
}
