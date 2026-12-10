export function buildPgClientConfig(connectionString: string): {
  connectionString: string
  isSupabaseHost: boolean
  ssl: { rejectUnauthorized: false } | undefined
}
