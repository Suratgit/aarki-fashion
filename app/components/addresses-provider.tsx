'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import {
  validateAddressInput,
  type AddressInput,
  type SavedAddress,
} from '@/app/data/addresses'
import { createLocalArrayStore } from '@/app/hooks/create-local-array-store'
import { useAuthUser } from '@/app/hooks/use-auth-user'

export type AddressStorageMode = 'database' | 'local'

export type AddressActionResult =
  | { ok: true }
  | { ok: false; error: string }

type AddressesContextValue = {
  addresses: SavedAddress[]
  defaultAddress: SavedAddress | null
  storageMode: AddressStorageMode
  isLoading: boolean
  addAddress: (input: AddressInput) => Promise<AddressActionResult>
  updateAddress: (id: string, input: AddressInput) => Promise<AddressActionResult>
  setDefaultAddress: (id: string) => Promise<AddressActionResult>
  deleteAddress: (id: string) => Promise<AddressActionResult>
}

const AddressesContext = createContext<AddressesContextValue | null>(null)

function isValidSavedAddress(value: unknown): value is SavedAddress {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return (
    typeof record.id === 'string' &&
    typeof record.label === 'string' &&
    typeof record.recipientName === 'string' &&
    typeof record.phone === 'string' &&
    typeof record.addressLine === 'string' &&
    typeof record.city === 'string' &&
    typeof record.state === 'string' &&
    typeof record.pincode === 'string' &&
    typeof record.isDefault === 'boolean' &&
    typeof record.createdAt === 'string'
  )
}

const localAddressesStore = createLocalArrayStore<SavedAddress>(
  'aarki-saved-addresses-v1',
  'aarki-saved-addresses-changed',
  isValidSavedAddress
)

function sortAddresses(list: SavedAddress[]): SavedAddress[] {
  return [...list].sort((a, b) => {
    if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1
    return b.createdAt.localeCompare(a.createdAt)
  })
}

/** Provides member shipping addresses backed by Supabase PostgreSQL with clean local fallback. */
export function AddressesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuthUser()
  const localAddresses = useSyncExternalStore(
    localAddressesStore.subscribe,
    localAddressesStore.getSnapshot,
    localAddressesStore.getServerSnapshot
  )

  const [dbAddresses, setDbAddresses] = useState<SavedAddress[]>([])
  const [storageMode, setStorageMode] = useState<AddressStorageMode>('local')
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (!user) return

    let active = true
    const controller = new AbortController()

    fetch('/api/addresses', { cache: 'no-store', signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) return null
        return (await res.json()) as {
          storage?: AddressStorageMode
          addresses?: SavedAddress[]
        }
      })
      .then((data) => {
        if (!active || !data) return
        if (data.storage === 'database') {
          setStorageMode('database')
          setDbAddresses(sortAddresses(data.addresses ?? []))
        } else {
          setStorageMode('local')
          setDbAddresses([])
        }
      })
      .catch(() => {
        if (active) {
          setStorageMode('local')
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false)
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [user])

  const effectiveMode: AddressStorageMode =
    user && storageMode === 'database' ? 'database' : 'local'

  const addresses = useMemo(
    () =>
      sortAddresses(
        effectiveMode === 'database' ? dbAddresses : localAddresses
      ),
    [effectiveMode, dbAddresses, localAddresses]
  )

  const defaultAddress = useMemo(
    () => addresses.find((addr) => addr.isDefault) ?? addresses[0] ?? null,
    [addresses]
  )

  const addAddress = useCallback(
    async (rawInput: AddressInput): Promise<AddressActionResult> => {
      const validated = validateAddressInput(rawInput)
      if (!validated.ok) return { ok: false, error: validated.error }
      const input = validated.data

      if (user) {
        try {
          const res = await fetch('/api/addresses', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(input),
          })
          const payload = (await res.json()) as {
            storage?: AddressStorageMode
            addresses?: SavedAddress[]
            error?: string
          }
          if (res.ok && payload.storage === 'database' && payload.addresses) {
            setStorageMode('database')
            setDbAddresses(sortAddresses(payload.addresses))
            return { ok: true }
          }
          if (!res.ok && res.status >= 400 && res.status !== 401) {
            return { ok: false, error: payload.error ?? 'Could not save address.' }
          }
        } catch {
          // Fall through cleanly to local persistence if offline.
        }
      }

      const prev = localAddressesStore.getSnapshot()
      const shouldBeDefault = input.isDefault || prev.length === 0
      const base = shouldBeDefault
        ? prev.map((item) => ({ ...item, isDefault: false }))
        : prev
      const newEntry: SavedAddress = {
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        ...input,
        isDefault: shouldBeDefault,
        createdAt: new Date().toISOString(),
      }
      localAddressesStore.writeItems(sortAddresses([newEntry, ...base]))
      return { ok: true }
    },
    [user]
  )

  const updateAddress = useCallback(
    async (id: string, rawInput: AddressInput): Promise<AddressActionResult> => {
      const validated = validateAddressInput(rawInput)
      if (!validated.ok) return { ok: false, error: validated.error }
      const input = validated.data

      if (effectiveMode === 'database') {
        try {
          const res = await fetch('/api/addresses', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, ...input }),
          })
          const payload = (await res.json()) as {
            storage?: AddressStorageMode
            addresses?: SavedAddress[]
            error?: string
          }
          if (res.ok && payload.storage === 'database' && payload.addresses) {
            setDbAddresses(sortAddresses(payload.addresses))
            return { ok: true }
          }
          return {
            ok: false,
            error: payload.error ?? 'Could not update address.',
          }
        } catch {
          return { ok: false, error: 'Network error while updating address.' }
        }
      }

      const prev = localAddressesStore.getSnapshot()
      const next = prev.map((item) => {
        if (item.id === id) {
          return { ...item, ...input }
        }
        return input.isDefault ? { ...item, isDefault: false } : item
      })
      localAddressesStore.writeItems(sortAddresses(next))
      return { ok: true }
    },
    [effectiveMode]
  )

  const setDefaultAddress = useCallback(
    async (id: string): Promise<AddressActionResult> => {
      if (effectiveMode === 'database') {
        try {
          const res = await fetch('/api/addresses', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, setDefaultOnly: true }),
          })
          const payload = (await res.json()) as {
            storage?: AddressStorageMode
            addresses?: SavedAddress[]
            error?: string
          }
          if (res.ok && payload.storage === 'database' && payload.addresses) {
            setDbAddresses(sortAddresses(payload.addresses))
            return { ok: true }
          }
          return {
            ok: false,
            error: payload.error ?? 'Could not set default address.',
          }
        } catch {
          return {
            ok: false,
            error: 'Network error while setting default address.',
          }
        }
      }

      const prev = localAddressesStore.getSnapshot()
      localAddressesStore.writeItems(
        sortAddresses(
          prev.map((item) => ({
            ...item,
            isDefault: item.id === id,
          }))
        )
      )
      return { ok: true }
    },
    [effectiveMode]
  )

  const deleteAddress = useCallback(
    async (id: string): Promise<AddressActionResult> => {
      if (effectiveMode === 'database') {
        try {
          const res = await fetch(
            `/api/addresses?id=${encodeURIComponent(id)}`,
            { method: 'DELETE' }
          )
          const payload = (await res.json()) as {
            storage?: AddressStorageMode
            addresses?: SavedAddress[]
            error?: string
          }
          if (res.ok && payload.storage === 'database' && payload.addresses) {
            setDbAddresses(sortAddresses(payload.addresses))
            return { ok: true }
          }
          return {
            ok: false,
            error: payload.error ?? 'Could not delete address.',
          }
        } catch {
          return { ok: false, error: 'Network error while deleting address.' }
        }
      }

      const prev = localAddressesStore.getSnapshot()
      const deleted = prev.find((item) => item.id === id)
      const remaining = prev.filter((item) => item.id !== id)
      if (deleted?.isDefault && remaining.length > 0) {
        remaining[0] = { ...remaining[0], isDefault: true }
      }
      localAddressesStore.writeItems(sortAddresses(remaining))
      return { ok: true }
    },
    [effectiveMode]
  )

  const value = useMemo<AddressesContextValue>(
    () => ({
      addresses,
      defaultAddress,
      storageMode: effectiveMode,
      isLoading: Boolean(user) && isLoading,
      addAddress,
      updateAddress,
      setDefaultAddress,
      deleteAddress,
    }),
    [
      addresses,
      defaultAddress,
      effectiveMode,
      user,
      isLoading,
      addAddress,
      updateAddress,
      setDefaultAddress,
      deleteAddress,
    ]
  )

  return (
    <AddressesContext.Provider value={value}>
      {children}
    </AddressesContext.Provider>
  )
}

/** Reads saved delivery addresses and CRUD actions. */
export function useAddresses(): AddressesContextValue {
  const ctx = useContext(AddressesContext)
  if (!ctx) {
    throw new Error('useAddresses must be used inside AddressesProvider')
  }
  return ctx
}
