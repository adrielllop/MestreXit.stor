import 'server-only'
import { createHash } from 'node:crypto'
import { Pool } from 'pg'
import { settings, StoreError, usesDatabase } from './settings'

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
// A consulta valida as tabelas sem ler dados de compradores nem criar pedidos.
export async function checkDatabase() {
  try {
    await db().query('SELECT 1 FROM orders, payment_events, request_windows LIMIT 0')
  } catch (error) {
    const code = (error as { code?: string })?.code
    if (code === '42P01')
      console.error('[Pix] Tabelas ausentes. Confira INICIAR-BANCO.sql no PostgreSQL da loja.')
    else if (code === '42501')
      console.error('[Pix] Confira as permissões de acesso às tabelas do PostgreSQL.')
    else
      console.error(
        '[Pix] Falha de conexão com o PostgreSQL. Confira DATABASE_URL e a disponibilidade do banco.',
      )
    throw new StoreError(503, 'O Pix está indisponível no momento. Tente novamente em instantes.')
  }
}
const localWindows = new Map<string, { hits: number; end: number }>()
export async function rateLimit(bucket: string, maximum: number) {
  if (!usesDatabase()) {
    // É apenas um limite por instância. A confirmação de pagamento nunca depende desta memória.
    const key = hash(bucket)
    const now = Date.now()
    const current = localWindows.get(key)
    if (!current || current.end <= now) {
      if (localWindows.size >= 10000) {
        for (const [id, value] of localWindows) if (value.end <= now) localWindows.delete(id)
        if (localWindows.size >= 10000) throw new StoreError(429, 'Tente novamente em um minuto.')
      }
      localWindows.set(key, { hits: 1, end: now + 60000 })
    } else if (++current.hits > maximum) {
      throw new StoreError(429, 'Muitas solicitações. Aguarde um minuto e tente novamente.')
    }
    return
  }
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
