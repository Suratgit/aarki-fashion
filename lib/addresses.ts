import 'server-only'
import type { AddressInput, SavedAddress } from '@/app/data/addresses'
import { query, withTransaction } from './db'
import { getSupabaseConfig } from './supabase/config'
import { createSupabaseServerClient } from './supabase/server'

type AddressRow = {
  id: string
  label: string
  recipient_name: string
  phone: string
  address_line: string
  city: string
  state: string
  pincode: string
  is_default: boolean
  created_at: string | Date
}

export type AddressDbResult<T> =
  | { ok: true; data: T }
  | { ok: false; schemaMissing?: boolean; notFound?: boolean; error: string }

function mapAddressRow(row: AddressRow): SavedAddress {
  return {
    id: row.id,
    label: row.label,
    recipientName: row.recipient_name,
    phone: row.phone,
    addressLine: row.address_line,
    city: row.city,
    state: row.state,
    pincode: String(row.pincode).trim(),
    isDefault: Boolean(row.is_default),
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  }
}

function isPostgresReady(): boolean {
  const url = process.env.DATABASE_URL?.trim()
  return Boolean(url && !url.includes('YOUR_DB_PASSWORD'))
}

function isMissingTableError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const record = error as { code?: string; message?: string }
  return (
    record.code === '42P01' ||
    record.code === 'PGRST205' ||
    Boolean(record.message?.includes('user_addresses'))
  )
}

/** Lists saved addresses for an authenticated user, ordered default-first. */
export async function listUserAddresses(
  userId: string
): Promise<AddressDbResult<SavedAddress[]>> {
  if (isPostgresReady()) {
    try {
      const result = await query<AddressRow>(
        `SELECT
           id,
           label,
           recipient_name,
           phone,
           address_line,
           city,
           state,
           pincode,
           is_default,
           created_at
         FROM public.user_addresses
         WHERE user_id = $1
         ORDER BY is_default DESC, created_at DESC`,
        [userId]
      )
      return { ok: true, data: result.rows.map(mapAddressRow) }
    } catch (error) {
      if (isMissingTableError(error)) {
        return {
          ok: false,
          schemaMissing: true,
          error: 'user_addresses table has not been initialized yet.',
        }
      }
      return { ok: false, error: 'Failed to load saved addresses.' }
    }
  }

  if (getSupabaseConfig()) {
    try {
      const supabase = await createSupabaseServerClient()
      const { data, error } = await supabase
        .from('user_addresses')
        .select(
          'id, label, recipient_name, phone, address_line, city, state, pincode, is_default, created_at'
        )
        .eq('user_id', userId)
        .order('is_default', { ascending: false })
        .order('created_at', { ascending: false })

      if (error) {
        if (isMissingTableError(error)) {
          return {
            ok: false,
            schemaMissing: true,
            error: 'user_addresses table has not been initialized yet.',
          }
        }
        return { ok: false, error: error.message }
      }

      return {
        ok: true,
        data: ((data ?? []) as AddressRow[]).map(mapAddressRow),
      }
    } catch {
      return { ok: false, error: 'Failed to load saved addresses.' }
    }
  }

  return {
    ok: false,
    schemaMissing: true,
    error: 'Database is not configured.',
  }
}

/** Creates a new address for `userId`, ensuring default uniqueness. */
export async function createUserAddress(
  userId: string,
  input: AddressInput
): Promise<AddressDbResult<SavedAddress[]>> {
  if (isPostgresReady()) {
    try {
      await withTransaction(async (client) => {
        const countRes = await client.query<{ total: string }>(
          `SELECT COUNT(*)::text AS total
           FROM public.user_addresses
           WHERE user_id = $1`,
          [userId]
        )
        const existingCount = Number(countRes.rows[0]?.total ?? '0')
        const shouldBeDefault = input.isDefault || existingCount === 0

        if (shouldBeDefault) {
          await client.query(
            `UPDATE public.user_addresses
             SET is_default = FALSE, updated_at = NOW()
             WHERE user_id = $1 AND is_default = TRUE`,
            [userId]
          )
        }

        await client.query(
          `INSERT INTO public.user_addresses (
             user_id,
             label,
             recipient_name,
             phone,
             address_line,
             city,
             state,
             pincode,
             is_default
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            userId,
            input.label,
            input.recipientName,
            input.phone,
            input.addressLine,
            input.city,
            input.state,
            input.pincode,
            shouldBeDefault,
          ]
        )
      })

      return listUserAddresses(userId)
    } catch (error) {
      if (isMissingTableError(error)) {
        return {
          ok: false,
          schemaMissing: true,
          error: 'user_addresses table has not been initialized yet.',
        }
      }
      return { ok: false, error: 'Could not save address.' }
    }
  }

  if (getSupabaseConfig()) {
    try {
      const supabase = await createSupabaseServerClient()
      const { count } = await supabase
        .from('user_addresses')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)

      const shouldBeDefault = input.isDefault || (count ?? 0) === 0
      if (shouldBeDefault) {
        await supabase
          .from('user_addresses')
          .update({ is_default: false, updated_at: new Date().toISOString() })
          .eq('user_id', userId)
          .eq('is_default', true)
      }

      const { error } = await supabase.from('user_addresses').insert({
        user_id: userId,
        label: input.label,
        recipient_name: input.recipientName,
        phone: input.phone,
        address_line: input.addressLine,
        city: input.city,
        state: input.state,
        pincode: input.pincode,
        is_default: shouldBeDefault,
      })

      if (error) {
        if (isMissingTableError(error)) {
          return {
            ok: false,
            schemaMissing: true,
            error: 'user_addresses table has not been initialized yet.',
          }
        }
        return { ok: false, error: error.message }
      }

      return listUserAddresses(userId)
    } catch {
      return { ok: false, error: 'Could not save address.' }
    }
  }

  return {
    ok: false,
    schemaMissing: true,
    error: 'Database is not configured.',
  }
}

/** Updates an existing saved address or promotes it as the default shipping address. */
export async function updateUserAddress(
  userId: string,
  addressId: string,
  input: AddressInput
): Promise<AddressDbResult<SavedAddress[]>> {
  if (isPostgresReady()) {
    try {
      const updated = await withTransaction(async (client) => {
        if (input.isDefault) {
          await client.query(
            `UPDATE public.user_addresses
             SET is_default = FALSE, updated_at = NOW()
             WHERE user_id = $1 AND is_default = TRUE AND id <> $2`,
            [userId, addressId]
          )
        }

        const res = await client.query(
          `UPDATE public.user_addresses
           SET
             label = $1,
             recipient_name = $2,
             phone = $3,
             address_line = $4,
             city = $5,
             state = $6,
             pincode = $7,
             is_default = $8,
             updated_at = NOW()
           WHERE id = $9 AND user_id = $10`,
          [
            input.label,
            input.recipientName,
            input.phone,
            input.addressLine,
            input.city,
            input.state,
            input.pincode,
            input.isDefault,
            addressId,
            userId,
          ]
        )
        return (res.rowCount ?? 0) > 0
      })

      if (!updated) {
        return { ok: false, notFound: true, error: 'Address not found.' }
      }

      return listUserAddresses(userId)
    } catch (error) {
      if (isMissingTableError(error)) {
        return {
          ok: false,
          schemaMissing: true,
          error: 'user_addresses table has not been initialized yet.',
        }
      }
      return { ok: false, error: 'Could not update address.' }
    }
  }

  if (getSupabaseConfig()) {
    try {
      const supabase = await createSupabaseServerClient()
      if (input.isDefault) {
        await supabase
          .from('user_addresses')
          .update({ is_default: false, updated_at: new Date().toISOString() })
          .eq('user_id', userId)
          .eq('is_default', true)
          .neq('id', addressId)
      }

      const { error } = await supabase
        .from('user_addresses')
        .update({
          label: input.label,
          recipient_name: input.recipientName,
          phone: input.phone,
          address_line: input.addressLine,
          city: input.city,
          state: input.state,
          pincode: input.pincode,
          is_default: input.isDefault,
          updated_at: new Date().toISOString(),
        })
        .eq('id', addressId)
        .eq('user_id', userId)

      if (error) {
        if (isMissingTableError(error)) {
          return {
            ok: false,
            schemaMissing: true,
            error: 'user_addresses table has not been initialized yet.',
          }
        }
        return { ok: false, error: error.message }
      }

      return listUserAddresses(userId)
    } catch {
      return { ok: false, error: 'Could not update address.' }
    }
  }

  return {
    ok: false,
    schemaMissing: true,
    error: 'Database is not configured.',
  }
}

/** Marks one saved address as default for `userId`. */
export async function setDefaultUserAddress(
  userId: string,
  addressId: string
): Promise<AddressDbResult<SavedAddress[]>> {
  if (isPostgresReady()) {
    try {
      const updated = await withTransaction(async (client) => {
        await client.query(
          `UPDATE public.user_addresses
           SET is_default = FALSE, updated_at = NOW()
           WHERE user_id = $1 AND is_default = TRUE AND id <> $2`,
          [userId, addressId]
        )
        const res = await client.query(
          `UPDATE public.user_addresses
           SET is_default = TRUE, updated_at = NOW()
           WHERE id = $1 AND user_id = $2`,
          [addressId, userId]
        )
        return (res.rowCount ?? 0) > 0
      })

      if (!updated) {
        return { ok: false, notFound: true, error: 'Address not found.' }
      }
      return listUserAddresses(userId)
    } catch (error) {
      if (isMissingTableError(error)) {
        return {
          ok: false,
          schemaMissing: true,
          error: 'user_addresses table has not been initialized yet.',
        }
      }
      return { ok: false, error: 'Could not set default address.' }
    }
  }

  if (getSupabaseConfig()) {
    try {
      const supabase = await createSupabaseServerClient()
      await supabase
        .from('user_addresses')
        .update({ is_default: false, updated_at: new Date().toISOString() })
        .eq('user_id', userId)
        .eq('is_default', true)
        .neq('id', addressId)

      const { error } = await supabase
        .from('user_addresses')
        .update({ is_default: true, updated_at: new Date().toISOString() })
        .eq('id', addressId)
        .eq('user_id', userId)

      if (error) {
        return { ok: false, error: error.message }
      }
      return listUserAddresses(userId)
    } catch {
      return { ok: false, error: 'Could not set default address.' }
    }
  }

  return {
    ok: false,
    schemaMissing: true,
    error: 'Database is not configured.',
  }
}

/** Deletes a saved address owned by `userId` and promotes another if needed. */
export async function deleteUserAddress(
  userId: string,
  addressId: string
): Promise<AddressDbResult<SavedAddress[]>> {
  if (isPostgresReady()) {
    try {
      await withTransaction(async (client) => {
        const deletedRes = await client.query<{ is_default: boolean }>(
          `DELETE FROM public.user_addresses
           WHERE id = $1 AND user_id = $2
           RETURNING is_default`,
          [addressId, userId]
        )

        const wasDefault = deletedRes.rows[0]?.is_default ?? false
        if (wasDefault) {
          await client.query(
            `UPDATE public.user_addresses
             SET is_default = TRUE, updated_at = NOW()
             WHERE id = (
               SELECT id
               FROM public.user_addresses
               WHERE user_id = $1
               ORDER BY created_at DESC
               LIMIT 1
             )`,
            [userId]
          )
        }
      })

      return listUserAddresses(userId)
    } catch (error) {
      if (isMissingTableError(error)) {
        return {
          ok: false,
          schemaMissing: true,
          error: 'user_addresses table has not been initialized yet.',
        }
      }
      return { ok: false, error: 'Could not delete address.' }
    }
  }

  if (getSupabaseConfig()) {
    try {
      const supabase = await createSupabaseServerClient()
      const { error } = await supabase
        .from('user_addresses')
        .delete()
        .eq('id', addressId)
        .eq('user_id', userId)

      if (error) {
        return { ok: false, error: error.message }
      }
      return listUserAddresses(userId)
    } catch {
      return { ok: false, error: 'Could not delete address.' }
    }
  }

  return {
    ok: false,
    schemaMissing: true,
    error: 'Database is not configured.',
  }
}
