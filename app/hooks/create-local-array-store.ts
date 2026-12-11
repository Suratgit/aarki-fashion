const EMPTY_ITEMS: never[] = []

/** Creates a hydration-safe localStorage array store compatible with `useSyncExternalStore`. */
export function createLocalArrayStore<T>(
  storageKey: string,
  changedEvent: string,
  isValidItem: (value: unknown) => value is T
) {
  let cachedRaw: string | null = null
  let cachedItems: T[] = EMPTY_ITEMS

  function getSnapshot(): T[] {
    if (typeof window === 'undefined') return EMPTY_ITEMS
    try {
      const raw = window.localStorage.getItem(storageKey)
      if (raw === cachedRaw) {
        return cachedItems
      }
      cachedRaw = raw
      if (!raw) {
        cachedItems = EMPTY_ITEMS
        return cachedItems
      }
      const parsed: unknown = JSON.parse(raw)
      cachedItems = Array.isArray(parsed)
        ? parsed.filter(isValidItem)
        : EMPTY_ITEMS
      return cachedItems
    } catch {
      return EMPTY_ITEMS
    }
  }

  function getServerSnapshot(): T[] {
    return EMPTY_ITEMS
  }

  function writeItems(nextItems: T[]) {
    if (typeof window === 'undefined') return
    const raw = JSON.stringify(nextItems)
    cachedRaw = raw
    cachedItems = nextItems
    try {
      window.localStorage.setItem(storageKey, raw)
    } catch {
      // Ignore storage quota or private browsing errors.
    }
    window.dispatchEvent(new Event(changedEvent))
  }

  function subscribe(onStoreChange: () => void): () => void {
    if (typeof window === 'undefined') return () => {}
    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === storageKey) {
        onStoreChange()
      }
    }
    window.addEventListener('storage', handleStorage)
    window.addEventListener(changedEvent, onStoreChange)
    return () => {
      window.removeEventListener('storage', handleStorage)
      window.removeEventListener(changedEvent, onStoreChange)
    }
  }

  return {
    getSnapshot,
    getServerSnapshot,
    writeItems,
    subscribe,
  }
}
