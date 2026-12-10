import { readFileSync } from 'node:fs'
import path from 'node:path'
import nextEnv from '@next/env'
import pg from 'pg'
import { buildPgClientConfig } from '../lib/pg-config.mjs'

const { loadEnvConfig } = nextEnv
const { Client } = pg

loadEnvConfig(process.cwd())

const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl || databaseUrl.includes('YOUR_DB_PASSWORD')) {
  console.error(
    'Missing or placeholder DATABASE_URL. Set your Supabase PostgreSQL connection string in .env.local (see .env.example) and re-run npm run db:setup.'
  )
  process.exit(1)
}

async function main() {
  const { ssl, isSupabaseHost } = buildPgClientConfig(databaseUrl)
  const client = new Client({ connectionString: databaseUrl, ssl })
  await client.connect()

  try {
    const schemaPath = path.join(process.cwd(), 'db', 'schema.sql')
    const schemaSql = readFileSync(schemaPath, 'utf8')
    await client.query(schemaSql)
    console.log(
      `Applied schema from db/schema.sql to ${isSupabaseHost ? 'Supabase PostgreSQL' : 'PostgreSQL'}.`
    )
  } finally {
    await client.end()
  }
}

main().catch((error) => {
  console.error('Database setup failed:', error.message)
  process.exit(1)
})
