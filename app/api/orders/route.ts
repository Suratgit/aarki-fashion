import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import {
  cancelDatabaseOrder,
  listUserOrders,
  placeDatabaseOrder,
  verifyRazorpaySignature,
} from '@/lib/orders'
import { NO_STORE_HEADERS } from '@/lib/supabase/db-helpers'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { authenticated: false, storage: 'local', orders: [] },
      { headers: NO_STORE_HEADERS }
    )
  }

  const result = await listUserOrders(user.id)
  if (!result.ok) {
    if (result.schemaMissing) {
      return NextResponse.json(
        {
          authenticated: true,
          storage: 'local',
          schemaMissing: true,
          orders: [],
        },
        { headers: NO_STORE_HEADERS }
      )
    }
    return NextResponse.json(
      { error: result.error },
      { status: 500, headers: NO_STORE_HEADERS }
    )
  }

  return NextResponse.json(
    {
      authenticated: true,
      storage: 'database',
      orders: result.data,
    },
    { headers: NO_STORE_HEADERS }
  )
}

type OrderRequestBody = {
  customerName?: string
  phone?: string
  pincode?: string
  address?: string
  paymentMethod?: string
  razorpayOrderId?: string
  razorpayPaymentId?: string
  razorpaySignature?: string
  items?: Array<{
    productId: string
    quantity: number
    swatch?: string
  }>
}

export async function POST(request: Request) {
  let body: OrderRequestBody
  try {
    body = (await request.json()) as OrderRequestBody
  } catch {
    return NextResponse.json(
      { error: 'Invalid order payload.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const customerName = (body.customerName ?? '').trim()
  const phone = (body.phone ?? '').replace(/\D/g, '')
  const pincode = (body.pincode ?? '').trim()
  const address = (body.address ?? '').trim()
  const paymentMethod = (body.paymentMethod ?? 'Cash on Delivery').trim()
  const items = Array.isArray(body.items) ? body.items : []

  if (customerName.length < 2) {
    return NextResponse.json(
      { error: 'Please enter your full name.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }
  if (phone.length !== 10) {
    return NextResponse.json(
      { error: 'Please enter a valid 10-digit mobile number.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }
  if (!/^\d{6}$/.test(pincode)) {
    return NextResponse.json(
      { error: 'Please enter a valid 6-digit Indian pincode.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }
  if (address.length < 8) {
    return NextResponse.json(
      { error: 'Please enter your complete delivery address.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }
  if (items.length === 0) {
    return NextResponse.json(
      { error: 'Your shopping bag is empty.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  let paymentStatus: 'Pending' | 'Paid' = 'Pending'
  if (
    body.razorpayOrderId &&
    body.razorpayPaymentId &&
    body.razorpaySignature
  ) {
    const valid = verifyRazorpaySignature({
      orderId: body.razorpayOrderId,
      paymentId: body.razorpayPaymentId,
      signature: body.razorpaySignature,
    })
    if (!valid) {
      return NextResponse.json(
        { error: 'Payment signature verification failed.' },
        { status: 400, headers: NO_STORE_HEADERS }
      )
    }
    paymentStatus = 'Paid'
  }

  const user = await getCurrentUser()
  const result = await placeDatabaseOrder(user?.id ?? null, {
    customerName,
    customerEmail: user?.email ?? null,
    phone,
    pincode,
    address,
    paymentMethod,
    paymentStatus,
    razorpayOrderId: body.razorpayOrderId ?? null,
    razorpayPaymentId: body.razorpayPaymentId ?? null,
    items,
  })

  if (!result.ok) {
    if (result.schemaMissing) {
      return NextResponse.json(
        { storage: 'local', schemaMissing: true },
        { headers: NO_STORE_HEADERS }
      )
    }
    return NextResponse.json(
      { error: result.error },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  return NextResponse.json(
    {
      storage: 'database',
      order: result.data,
    },
    { status: 201, headers: NO_STORE_HEADERS }
  )
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { error: 'Authentication required.' },
      { status: 401, headers: NO_STORE_HEADERS }
    )
  }

  let body: { orderNumber?: string; action?: string }
  try {
    body = (await request.json()) as { orderNumber?: string; action?: string }
  } catch {
    return NextResponse.json(
      { error: 'Invalid request body.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const orderNumber = (body.orderNumber ?? '').trim()
  if (!orderNumber || body.action !== 'cancel') {
    return NextResponse.json(
      { error: 'Valid orderNumber and cancel action are required.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const result = await cancelDatabaseOrder(orderNumber)
  if (!result.ok) {
    if (result.schemaMissing) {
      return NextResponse.json(
        { storage: 'local', schemaMissing: true },
        { headers: NO_STORE_HEADERS }
      )
    }
    return NextResponse.json(
      { error: result.error },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  return NextResponse.json(
    { storage: 'database', cancelled: result.data },
    { headers: NO_STORE_HEADERS }
  )
}
