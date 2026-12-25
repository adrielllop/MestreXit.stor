import { readFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { loadEnvFile } from 'node:process'
import { existsSync } from 'node:fs'
import pg from 'pg'
for (const file of ['.env.local', '.env']) if (existsSync(file)) loadEnvFile(file)
if (!process.env.DATABASE_URL) throw new Error('Configure DATABASE_URL para executar a migração.')
const root = new URL('../migrations/', import.meta.url)
const db = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 10000 })
try {
  await db.connect()
  await db.query('BEGIN')
  await db.query('SELECT pg_advisory_xact_lock(174320311)')
  await db.query(
    'CREATE TABLE IF NOT EXISTS store_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())',
  )
  for (const name of (await readdir(root)).filter((f) => f.endsWith('.sql')).sort()) {
    if ((await db.query('SELECT 1 FROM store_migrations WHERE name=$1', [name])).rowCount) continue
    await db.query(await readFile(fileURLToPath(new URL(name, root)), 'utf8'))
    await db.query('INSERT INTO store_migrations(name) VALUES ($1)', [name])
    console.log('Aplicada', name)
  }
  await db.query('COMMIT')
  console.log('Banco atualizado.')
} catch (e) {
  await db.query('ROLLBACK').catch(() => {})
  console.error('Falha ao migrar o banco.', e.code || 'Confira a conexão e as permissões.')
  process.exitCode = 1
} finally {
  await db.end()
}
