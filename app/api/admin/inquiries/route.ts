import { NextResponse } from 'next/server'
import { requireAdminApi } from '@/lib/admin'
import { NO_STORE_HEADERS } from '@/lib/supabase/db-helpers'

export async function DELETE(request: Request) {
  const auth = await requireAdminApi()
  if (!auth.ok) return auth.response

  const { searchParams } = new URL(request.url)
  const type = searchParams.get('type')
  const id = Number(searchParams.get('id'))

  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json(
      { error: 'Valid record id is required.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const table =
    type === 'subscriber'
      ? 'newsletter_subscribers'
      : type === 'inquiry'
        ? 'contact_inquiries'
        : null

  if (!table) {
    return NextResponse.json(
      { error: 'Specify type=inquiry or type=subscriber.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const { error } = await auth.supabase.from(table).delete().eq('id', id)
  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS })
}
