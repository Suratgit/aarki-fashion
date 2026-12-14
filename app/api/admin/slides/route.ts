import { revalidatePath, revalidateTag } from 'next/cache'
import { NextResponse } from 'next/server'
import { requireAdminApi } from '@/lib/admin'
import { NO_STORE_HEADERS } from '@/lib/supabase/db-helpers'

type SlidePayload = {
  id?: number
  eyebrow?: string | null
  title?: string
  description?: string | null
  primaryButtonLabel?: string
  primaryButtonUrl?: string
  secondaryButtonLabel?: string | null
  secondaryButtonUrl?: string | null
  imageUrl?: string | null
  mobileImageUrl?: string | null
  imageAlt?: string | null
  backgroundColor?: string
  sortOrder?: number
  isActive?: boolean
}

function buildSlideRow(body: SlidePayload) {
  const title = (body.title ?? '').trim()
  const primaryLabel = (body.primaryButtonLabel ?? '').trim()
  const primaryUrl = (body.primaryButtonUrl ?? '').trim()
  const secondaryLabel = body.secondaryButtonLabel?.trim() || null
  const secondaryUrl = body.secondaryButtonUrl?.trim() || null
  const bg = (body.backgroundColor ?? '#8B1E2B').trim()

  if (!title) return { error: 'Slide title is required.' } as const
  if (!primaryLabel || !primaryUrl) {
    return { error: 'Primary button label and URL are required.' } as const
  }
  if ((secondaryLabel === null) !== (secondaryUrl === null)) {
    return {
      error: 'Provide both secondary button label and URL, or leave both blank.',
    } as const
  }
  if (!/^#[0-9A-Fa-f]{6}$/.test(bg)) {
    return { error: 'Background color must be a 6-digit hex code (e.g. #8B1E2B).' } as const
  }

  return {
    row: {
      eyebrow: body.eyebrow?.trim() || null,
      title,
      description: body.description?.trim() || null,
      primary_button_label: primaryLabel,
      primary_button_url: primaryUrl,
      secondary_button_label: secondaryLabel,
      secondary_button_url: secondaryUrl,
      image_url: body.imageUrl?.trim() || null,
      mobile_image_url: body.mobileImageUrl?.trim() || null,
      image_alt: body.imageAlt?.trim() || null,
      background_color: bg,
      sort_order: Math.max(0, Math.floor(Number(body.sortOrder ?? 0))),
      is_active: Boolean(body.isActive),
    },
  } as const
}

export async function POST(request: Request) {
  const auth = await requireAdminApi()
  if (!auth.ok) return auth.response

  let body: SlidePayload
  try {
    body = (await request.json()) as SlidePayload
  } catch {
    return NextResponse.json(
      { error: 'Invalid request payload.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const built = buildSlideRow(body)
  if ('error' in built) {
    return NextResponse.json(
      { error: built.error },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const { data, error } = await auth.supabase
    .from('homepage_slides')
    .insert(built.row)
    .select('id')
    .single()

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message ?? 'Failed to create slide.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  revalidateTag('catalog', 'max')
  revalidatePath('/')
  return NextResponse.json(
    { ok: true, id: Number(data.id) },
    { status: 201, headers: NO_STORE_HEADERS }
  )
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi()
  if (!auth.ok) return auth.response

  let body: SlidePayload
  try {
    body = (await request.json()) as SlidePayload
  } catch {
    return NextResponse.json(
      { error: 'Invalid request payload.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const id = Number(body.id)
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json(
      { error: 'Valid slide id is required.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  if (body.title === undefined && body.isActive !== undefined) {
    const { error } = await auth.supabase
      .from('homepage_slides')
      .update({ is_active: Boolean(body.isActive) })
      .eq('id', id)

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400, headers: NO_STORE_HEADERS }
      )
    }

    revalidateTag('catalog', 'max')
  revalidatePath('/')
    return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS })
  }

  const built = buildSlideRow(body)
  if ('error' in built) {
    return NextResponse.json(
      { error: built.error },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const { error } = await auth.supabase
    .from('homepage_slides')
    .update(built.row)
    .eq('id', id)

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  revalidateTag('catalog', 'max')
  revalidatePath('/')
  return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS })
}

export async function DELETE(request: Request) {
  const auth = await requireAdminApi()
  if (!auth.ok) return auth.response

  const { searchParams } = new URL(request.url)
  const id = Number(searchParams.get('id'))
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json(
      { error: 'Valid slide id is required.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const { error } = await auth.supabase
    .from('homepage_slides')
    .delete()
    .eq('id', id)

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  revalidateTag('catalog', 'max')
  revalidatePath('/')
  return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS })
}
