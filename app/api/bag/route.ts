import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { NO_STORE_HEADERS } from '@/lib/supabase/db-helpers'
import { listUserBag, replaceUserBag } from '@/lib/user-collections'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { authenticated: false, storage: 'local', items: [] },
      { headers: NO_STORE_HEADERS }
    )
  }

  const res = await listUserBag(user.id)
  if (!res.ok) {
    if (res.schemaMissing) {
      return NextResponse.json(
        { authenticated: true, storage: 'local', schemaMissing: true, items: [] },
        { headers: NO_STORE_HEADERS }
      )
    }
    return NextResponse.json(
      { error: res.error },
      { status: 500, headers: NO_STORE_HEADERS }
    )
  }

  return NextResponse.json(
    { authenticated: true, storage: 'database', items: res.data },
    { headers: NO_STORE_HEADERS }
  )
}

export async function PUT(request: Request) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { storage: 'local' },
      { status: 401, headers: NO_STORE_HEADERS }
    )
  }

  let body: { items?: Array<{ id: string; quantity: number; [k: string]: unknown }> }
  try {
    body = (await request.json()) as {
      items?: Array<{ id: string; quantity: number; [k: string]: unknown }>
    }
  } catch {
    return NextResponse.json(
      { error: 'Invalid bag payload.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const items = Array.isArray(body.items) ? body.items : []
  const res = await replaceUserBag(user.id, items)
  if (!res.ok) {
    if (res.schemaMissing) {
      return NextResponse.json(
        { storage: 'local', schemaMissing: true },
        { headers: NO_STORE_HEADERS }
      )
    }
    return NextResponse.json(
      { error: res.error },
      { status: 500, headers: NO_STORE_HEADERS }
    )
  }

  return NextResponse.json(
    { storage: 'database', synced: true },
    { headers: NO_STORE_HEADERS }
  )
}
