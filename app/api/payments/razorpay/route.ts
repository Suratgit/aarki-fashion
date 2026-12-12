import { NextResponse } from 'next/server'
import { NO_STORE_HEADERS } from '@/lib/supabase/db-helpers'

function getRazorpayConfig() {
  const keyId =
    process.env.RAZORPAY_KEY_ID?.trim() ||
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim()
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim()
  if (!keyId || !keySecret) return null
  return { keyId, keySecret }
}

export async function GET() {
  const config = getRazorpayConfig()
  return NextResponse.json(
    {
      enabled: Boolean(config),
      keyId: config?.keyId ?? null,
    },
    { headers: NO_STORE_HEADERS }
  )
}

export async function POST(request: Request) {
  const config = getRazorpayConfig()
  if (!config) {
    return NextResponse.json(
      {
        enabled: false,
        error:
          'Online Razorpay checkout is not configured yet (set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET).',
      },
      { status: 503, headers: NO_STORE_HEADERS }
    )
  }

  let body: { amount?: number; receipt?: string }
  try {
    body = (await request.json()) as { amount?: number; receipt?: string }
  } catch {
    return NextResponse.json(
      { error: 'Invalid request body.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const amountRupees = Number(body.amount ?? 0)
  if (!Number.isFinite(amountRupees) || amountRupees <= 0) {
    return NextResponse.json(
      { error: 'Order amount must be greater than zero.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const auth = Buffer.from(`${config.keyId}:${config.keySecret}`).toString(
    'base64'
  )

  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: Math.round(amountRupees * 100),
      currency: 'INR',
      receipt: body.receipt || `aarki_${Date.now()}`,
    }),
  })

  const payload = (await response.json()) as {
    id?: string
    amount?: number
    currency?: string
    error?: { description?: string }
  }

  if (!response.ok || !payload.id) {
    return NextResponse.json(
      {
        error:
          payload.error?.description ?? 'Failed to initialize Razorpay order.',
      },
      { status: 502, headers: NO_STORE_HEADERS }
    )
  }

  return NextResponse.json(
    {
      enabled: true,
      keyId: config.keyId,
      orderId: payload.id,
      amount: payload.amount,
      currency: payload.currency ?? 'INR',
    },
    { headers: NO_STORE_HEADERS }
  )
}
