import { NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { getSupabaseConfig } from '@/lib/supabase/config'
import {
  isMissingTableError,
  isPostgresReady,
  NO_STORE_HEADERS,
} from '@/lib/supabase/db-helpers'
import { createSupabaseServerClient } from '@/lib/supabase/server'

type ContactPayload = {
  fullName?: string
  email?: string
  phone?: string
  topic?: string
  message?: string
}

export async function POST(request: Request) {
  let body: ContactPayload
  try {
    body = (await request.json()) as ContactPayload
  } catch {
    return NextResponse.json(
      { error: 'Invalid inquiry request.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const fullName = (body.fullName ?? '').trim()
  const email = (body.email ?? '').trim()
  const phone = (body.phone ?? '').replace(/\D/g, '')
  const topic = (body.topic ?? 'General Inquiry').trim() || 'General Inquiry'
  const message = (body.message ?? '').trim()

  if (fullName.length < 2) {
    return NextResponse.json(
      { error: 'Please enter your full name.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: 'Please enter a valid email address.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }
  if (phone && phone.length !== 10) {
    return NextResponse.json(
      { error: 'Please enter a valid 10-digit mobile number or leave it blank.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }
  if (message.length < 10) {
    return NextResponse.json(
      { error: 'Please share a brief message (at least 10 characters).' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const inquiryRef = `INQ-${Date.now().toString().slice(-6)}`

  if (isPostgresReady()) {
    try {
      await query(
        `INSERT INTO public.contact_inquiries (inquiry_ref, full_name, email, phone, topic, message)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [inquiryRef, fullName, email, phone || null, topic, message]
      )
      return NextResponse.json(
        { ok: true, savedToDb: true, inquiryRef },
        { status: 201, headers: NO_STORE_HEADERS }
      )
    } catch (error) {
      if (!isMissingTableError(error, 'contact_inquiries')) {
        return NextResponse.json(
          { error: 'Could not submit inquiry right now.' },
          { status: 500, headers: NO_STORE_HEADERS }
        )
      }
    }
  }

  if (getSupabaseConfig()) {
    try {
      const supabase = await createSupabaseServerClient()
      const { error } = await supabase.from('contact_inquiries').insert({
        inquiry_ref: inquiryRef,
        full_name: fullName,
        email,
        phone: phone || null,
        topic,
        message,
      })

      if (!error) {
        return NextResponse.json(
          { ok: true, savedToDb: true, inquiryRef },
          { status: 201, headers: NO_STORE_HEADERS }
        )
      }
      if (!isMissingTableError(error, 'contact_inquiries')) {
        return NextResponse.json(
          { error: error.message },
          { status: 500, headers: NO_STORE_HEADERS }
        )
      }
    } catch {
      // Fall through cleanly if table is not created yet.
    }
  }

  return NextResponse.json(
    { ok: true, savedToDb: false, inquiryRef },
    { status: 200, headers: NO_STORE_HEADERS }
  )
}
