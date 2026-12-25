import 'server-only'
import { createHash } from 'node:crypto'
import { Pool } from 'pg'
import { settings, StoreError } from './settings'

const memory = globalThis as typeof globalThis & { mxPool?: Pool }
export function db() {
  if (!memory.mxPool) {
    memory.mxPool = new Pool({
      connectionString: settings().connection,
      max: 4,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 15000,
      allowExitOnIdle: true,
    })
    memory.mxPool.on('error', () => console.error('Conexão PostgreSQL interrompida.'))
  }
  return memory.mxPool
}
export const hash = (text: string) => createHash('sha256').update(text).digest('hex')
export async function rateLimit(bucket: string, maximum: number) {
  const result = await db().query<{ hits: number }>(
    `
    INSERT INTO request_windows(bucket,hits,resets_at) VALUES ($1,1,now()+interval '1 minute')
    ON CONFLICT (bucket) DO UPDATE SET
      hits=CASE WHEN request_windows.resets_at<=now() THEN 1 ELSE request_windows.hits+1 END,
      resets_at=CASE WHEN request_windows.resets_at<=now() THEN now()+interval '1 minute' ELSE request_windows.resets_at END
    RETURNING hits`,
    [hash(bucket)],
  )
  if (result.rows[0].hits > maximum)
    throw new StoreError(429, 'Muitas solicitações. Aguarde um minuto e tente novamente.')
  if (result.rows[0].hits === 1) await db().query('DELETE FROM request_windows WHERE resets_at < now()')
}
