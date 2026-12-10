import 'server-only'
import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from 'pg'
import { buildPgClientConfig } from './pg-config.mjs'

declare global {
  var __aarkiPgPool: Pool | undefined
}

/** Returns a singleton PostgreSQL connection pool configured for Supabase or local Postgres. */
export function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString || connectionString.includes('YOUR_DB_PASSWORD')) {
    throw new Error(
      'DATABASE_URL is not configured. Set your Supabase PostgreSQL URL in .env.local.'
    )
  }

  if (!globalThis.__aarkiPgPool) {
    const { ssl } = buildPgClientConfig(connectionString)
    globalThis.__aarkiPgPool = new Pool({
      connectionString,
      ssl,
      max: 10,
      idleTimeoutMillis: 30_000,
    })
  }

  return globalThis.__aarkiPgPool
}

/** Executes a parameterized SQL query against Supabase PostgreSQL. */
export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<QueryResult<T>> {
  return getPool().query<T>(text, params)
}

/** Runs work inside a PostgreSQL transaction, rolling back automatically on error. */
export async function withTransaction<T>(
  callback: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await getPool().connect()
  try {
    await client.query('BEGIN')
    const result = await callback(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
