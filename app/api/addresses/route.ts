import { NextResponse } from 'next/server'
import { validateAddressInput, type AddressInput } from '@/app/data/addresses'
import {
  createUserAddress,
  deleteUserAddress,
  listUserAddresses,
  setDefaultUserAddress,
  updateUserAddress,
} from '@/lib/addresses'
import { getCurrentUser } from '@/lib/auth'

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' }

export async function GET() {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { authenticated: false, storage: 'local', addresses: [] },
      { headers: NO_STORE_HEADERS }
    )
  }

  const result = await listUserAddresses(user.id)
  if (!result.ok) {
    if (result.schemaMissing) {
      return NextResponse.json(
        {
          authenticated: true,
          storage: 'local',
          schemaMissing: true,
          addresses: [],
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
      addresses: result.data,
    },
    { headers: NO_STORE_HEADERS }
  )
}

export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { error: 'Please sign in to sync addresses to your account.' },
      { status: 401, headers: NO_STORE_HEADERS }
    )
  }

  let body: Partial<AddressInput>
  try {
    body = (await request.json()) as Partial<AddressInput>
  } catch {
    return NextResponse.json(
      { error: 'Invalid request body.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const validated = validateAddressInput(body)
  if (!validated.ok) {
    return NextResponse.json(
      { error: validated.error },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const result = await createUserAddress(user.id, validated.data)
  if (!result.ok) {
    if (result.schemaMissing) {
      return NextResponse.json(
        { storage: 'local', schemaMissing: true, error: result.error },
        { status: 200, headers: NO_STORE_HEADERS }
      )
    }
    return NextResponse.json(
      { error: result.error },
      { status: 500, headers: NO_STORE_HEADERS }
    )
  }

  return NextResponse.json(
    { storage: 'database', addresses: result.data },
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

  let body: Partial<AddressInput> & { id?: string; setDefaultOnly?: boolean }
  try {
    body = (await request.json()) as Partial<AddressInput> & {
      id?: string
      setDefaultOnly?: boolean
    }
  } catch {
    return NextResponse.json(
      { error: 'Invalid request body.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const addressId = typeof body.id === 'string' ? body.id.trim() : ''
  if (!addressId) {
    return NextResponse.json(
      { error: 'Address id is required.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  if (body.setDefaultOnly) {
    const result = await setDefaultUserAddress(user.id, addressId)
    if (!result.ok) {
      if (result.schemaMissing) {
        return NextResponse.json(
          { storage: 'local', schemaMissing: true },
          { headers: NO_STORE_HEADERS }
        )
      }
      return NextResponse.json(
        { error: result.error },
        { status: result.notFound ? 404 : 500, headers: NO_STORE_HEADERS }
      )
    }
    return NextResponse.json(
      { storage: 'database', addresses: result.data },
      { headers: NO_STORE_HEADERS }
    )
  }

  const validated = validateAddressInput(body)
  if (!validated.ok) {
    return NextResponse.json(
      { error: validated.error },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const result = await updateUserAddress(user.id, addressId, validated.data)
  if (!result.ok) {
    if (result.schemaMissing) {
      return NextResponse.json(
        { storage: 'local', schemaMissing: true },
        { headers: NO_STORE_HEADERS }
      )
    }
    return NextResponse.json(
      { error: result.error },
      { status: result.notFound ? 404 : 500, headers: NO_STORE_HEADERS }
    )
  }

  return NextResponse.json(
    { storage: 'database', addresses: result.data },
    { headers: NO_STORE_HEADERS }
  )
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { error: 'Authentication required.' },
      { status: 401, headers: NO_STORE_HEADERS }
    )
  }

  const { searchParams } = new URL(request.url)
  const addressId = searchParams.get('id')?.trim() ?? ''
  if (!addressId) {
    return NextResponse.json(
      { error: 'Address id is required.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  }

  const result = await deleteUserAddress(user.id, addressId)
  if (!result.ok) {
    if (result.schemaMissing) {
      return NextResponse.json(
        { storage: 'local', schemaMissing: true },
        { headers: NO_STORE_HEADERS }
      )
    }
    return NextResponse.json(
      { error: result.error },
      { status: 500, headers: NO_STORE_HEADERS }
    )
  }

  return NextResponse.json(
    { storage: 'database', addresses: result.data },
    { headers: NO_STORE_HEADERS }
  )
}
