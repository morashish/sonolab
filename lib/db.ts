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
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    })

    pool.on('error', (err) => {
      logger.error('Unexpected pool error', err)
    })
  }
  return pool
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
  const client = await getPool().connect()
  try {
    const result = await client.query<T>(text, params)
    const duration = Date.now() - start
    logger.debug(`Query executed in ${duration}ms — rows: ${result.rowCount}`)
    return result
  } catch (err) {
    logger.error('Database query failed', { text, params, err })
    throw err
  } finally {
    client.release()
  }
}

/**
 * Run multiple queries inside a single transaction.
 * Rolls back automatically on any error.
 */
export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await getPool().connect()
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    await client.query('COMMIT')
    return result
  } catch (err) {
    await client.query('ROLLBACK')
    logger.error('Transaction rolled back', err)
    throw err
  } finally {
    client.release()
  }
}
