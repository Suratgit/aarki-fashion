'use client'

import { useEffect, useState } from 'react'

export type ClientAuthUser = {
  username: string
  email: string
  fullName: string | null
}

export const AUTH_CHANGED_EVENT = 'aarki-auth-changed'

export function notifyAuthChanged(nextUser?: ClientAuthUser | null) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<{ user?: ClientAuthUser | null }>(AUTH_CHANGED_EVENT, {
        detail: nextUser === undefined ? {} : { user: nextUser },
      })
    )
  }
}

async function fetchCurrentAuthUser(
  signal?: AbortSignal
): Promise<ClientAuthUser | null> {
  const response = await fetch('/api/auth/me', {
    cache: 'no-store',
    signal,
  })
  if (!response.ok) return null
  const data = (await response.json()) as { user: ClientAuthUser | null }
  return data.user
}

/** Reads and stays synced with the active Supabase session user. */
export function useAuthUser(initialUser: ClientAuthUser | null = null) {
  const [user, setUser] = useState<ClientAuthUser | null>(initialUser)

  useEffect(() => {
    let active = true
    const controller = new AbortController()

    const syncFromApi = () => {
      fetchCurrentAuthUser(controller.signal)
        .then((nextUser) => {
          if (active) {
            setUser(nextUser)
          }
        })
        .catch(() => {
          // Ignore aborted or transient network errors during client refresh.
        })
    }

    const handleAuthChanged = (event: Event) => {
      const customEvent = event as CustomEvent<{
        user?: ClientAuthUser | null
      }>
      if (customEvent.detail && 'user' in customEvent.detail) {
        setUser(customEvent.detail.user ?? null)
        return
      }
      syncFromApi()
    }

    syncFromApi()
    window.addEventListener(AUTH_CHANGED_EVENT, handleAuthChanged)

    return () => {
      active = false
      controller.abort()
      window.removeEventListener(AUTH_CHANGED_EVENT, handleAuthChanged)
    }
  }, [])

  return { user, setUser }
}
