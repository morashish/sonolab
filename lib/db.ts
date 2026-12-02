import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg'
import { logger } from './logger'

// Singleton pool — shared across all API route invocations in the same process
let pool: Pool | null = null

function getPool(): Pool {
  if (!pool) {
    pool = new Pool({
      host:     process.env.DB_HOST,
      port:     parseInt(process.env.DB_PORT || '5432', 10),
      database: process.env.DB_NAME,
      user:     process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      // Railway requires SSL; set DB_SSL=false only for local Postgres
      ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: false },
      max: 10,
      // Railway's TCP proxy drops idle sockets — recycle them before that happens
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 10_000,
      keepAlive: true,
      keepAliveInitialDelayMillis: 10_000,
    })

    pool.on('error', (err) => {
      logger.error('Unexpected pool error', err)
    })
  }
  return pool
}

const TRANSIENT_CODES = new Set(['ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT', 'EPIPE', '57P01'])

function isTransient(err: unknown): boolean {
  const e = err as { code?: string; message?: string }
  return (
    (!!e?.code && TRANSIENT_CODES.has(e.code)) ||
    /Connection terminated|timeout exceeded when trying to connect/i.test(e?.message ?? '')
  )
}

/** Get a client, retrying a few times on transient network failures. */
async function connectWithRetry(retries = 3): Promise<PoolClient> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await getPool().connect()
    } catch (err) {
      if (attempt >= retries || !isTransient(err)) throw err
      logger.error(`DB connect failed (attempt ${attempt}/${retries}), retrying`, err)
      await new Promise((r) => setTimeout(r, 300 * attempt))
    }
  }
}

/**
 * Run a single parameterised query.
 * Acquires a client from the pool, executes, then releases it.
 */
export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  const start = Date.now()
  const client = await connectWithRetry()
  let broken: Error | undefined
  try {
    const result = await client.query<T>(text, params)
    const duration = Date.now() - start
    logger.debug(`Query executed in ${duration}ms — rows: ${result.rowCount}`)
    return result
  } catch (err) {
    if (isTransient(err)) broken = err as Error
    logger.error('Database query failed', { text, params, err })
    throw err
  } finally {
    // Passing an error destroys the socket instead of returning it to the pool
    client.release(broken)
  }
}

/**
 * Run multiple queries inside a single transaction.
 * Rolls back automatically on any error.
 */
export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await connectWithRetry()
  let broken: Error | undefined
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    await client.query('COMMIT')
    return result
  } catch (err) {
    if (isTransient(err)) broken = err as Error
    await client.query('ROLLBACK').catch(() => {})
    logger.error('Transaction rolled back', err)
    throw err
  } finally {
    client.release(broken)
  }
}
