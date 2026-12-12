export const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' }

export function isPostgresReady(): boolean {
  const url = process.env.DATABASE_URL?.trim()
  return Boolean(url && !url.includes('YOUR_DB_PASSWORD'))
}

export function isMissingTableError(
  error: unknown,
  tableHint?: string
): boolean {
  if (!error || typeof error !== 'object') return false
  const record = error as { code?: string; message?: string }
  return (
    record.code === '42P01' ||
    record.code === '42883' ||
    record.code === 'PGRST205' ||
    record.code === 'PGRST202' ||
    Boolean(tableHint && record.message?.includes(tableHint))
  )
}
