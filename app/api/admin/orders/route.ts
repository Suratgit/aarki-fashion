import { NextResponse } from 'next/server'
import type { OrderStatus } from '@/app/components/orders-provider'
import {
  ADMIN_ORDER_STATUSES,
  ADMIN_PAYMENT_STATUSES,
  type AdminPaymentStatus,
} from '@/app/data/admin-types'
import { requireAdminApi } from '@/lib/admin'
import { NO_STORE_HEADERS } from '@/lib/supabase/db-helpers'

type UpdateOrderBody = {
  orderId?: number
  status?: OrderStatus
  paymentStatus?: AdminPaymentStatus
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi()
  if (!auth.ok) return auth.response

  let body: UpdateOrderBody
  try {
    body = (await request.json()) as UpdateOrderBody
  } catch {
    return NextResponse.json(
      { error: 'Invalid request payload.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const orderId = Number(body.orderId)
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return NextResponse.json(
      { error: 'Valid orderId is required.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  if (body.status !== undefined) {
    if (!ADMIN_ORDER_STATUSES.includes(body.status)) {
      return NextResponse.json(
        { error: 'Unsupported order status.' },
        { status: 400, headers: NO_STORE_HEADERS }
      )
    }

    const { error } = await auth.supabase.rpc('admin_update_order_status', {
      p_order_id: orderId,
      p_status: body.status,
    })

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400, headers: NO_STORE_HEADERS }
      )
    }
  }

  if (body.paymentStatus !== undefined) {
    if (!ADMIN_PAYMENT_STATUSES.includes(body.paymentStatus)) {
      return NextResponse.json(
        { error: 'Unsupported payment status.' },
        { status: 400, headers: NO_STORE_HEADERS }
      )
    }

    const { error } = await auth.supabase
      .from('orders')
      .update({
        payment_status: body.paymentStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('id', orderId)

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400, headers: NO_STORE_HEADERS }
      )
    }
  }

  return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS })
}
