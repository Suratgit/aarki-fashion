/**
 * Detects whether a PostgreSQL connection string targets Supabase or requires SSL.
 * @param {string} connectionString
 */
export function buildPgClientConfig(connectionString) {
  let requiresSsl =
    process.env.NODE_ENV === 'production' ||
    connectionString.includes('sslmode=require')

  let isSupabaseHost = false

  try {
    const parsed = new URL(connectionString)
    const host = parsed.hostname.toLowerCase()
    isSupabaseHost =
      host.endsWith('.supabase.co') || host.endsWith('.supabase.com')
    if (isSupabaseHost) {
      requiresSsl = true
    }
  } catch {
    // Fallback to string checks above if URL parsing fails.
  }

  return {
    connectionString,
    isSupabaseHost,
    ssl: requiresSsl ? { rejectUnauthorized: false } : undefined,
  }
}
