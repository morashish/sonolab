import { promises as fs } from 'fs'
import path from 'path'
import { query } from './db'
import { logger } from './logger'

/**
 * Registration fee — single source of truth for the whole project.
 *
 * Storage order:
 *   1. Postgres `app_settings` table (key = 'registration_amount') — editable from /admin.
 *      Works on Vercel, whose filesystem is read-only at runtime.
 *   2. amount.txt in the project root (`amount=600` or just `600`) — initial / fallback value.
 */

export const GST_RATE = 0.18
const SETTING_KEY = 'registration_amount'
const AMOUNT_FILE = path.join(process.cwd(), 'amount.txt')

export interface AmountData {
  baseAmount: number
  gst: number
  totalAmount: number
  gstRate: number
}

const round2 = (n: number) => Math.round(n * 100) / 100

export function buildAmount(baseAmount: number): AmountData {
  const gst = round2(baseAmount * GST_RATE)
  return {
    baseAmount: round2(baseAmount),
    gst,
    totalAmount: round2(baseAmount + gst),
    gstRate: GST_RATE,
  }
}

export function isValidAmount(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0 && n <= 10_000_000
}

let tableReady = false
async function ensureTable() {
  if (tableReady) return
  await query(`
    CREATE TABLE IF NOT EXISTS app_settings (
      key        VARCHAR(100) PRIMARY KEY,
      value      TEXT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)
  tableReady = true
}

/** Parses "amount=600", "600", "₹600" etc. */
function parseAmountText(text: string): number | null {
  const match = text.match(/(\d+(?:\.\d+)?)/)
  if (!match) return null
  const n = Number(match[1])
  return isValidAmount(n) ? n : null
}

async function readAmountFile(): Promise<number | null> {
  try {
    return parseAmountText(await fs.readFile(AMOUNT_FILE, 'utf8'))
  } catch {
    return null
  }
}

export async function getBaseAmount(): Promise<number> {
  try {
    await ensureTable()
    const res = await query<{ value: string }>(
      'SELECT value FROM app_settings WHERE key = $1',
      [SETTING_KEY]
    )
    const fromDb = res.rows[0] ? Number(res.rows[0].value) : NaN
    if (isValidAmount(fromDb)) return fromDb
  } catch (err) {
    logger.error('Reading amount from DB failed, falling back to amount.txt', err)
  }

  const fromFile = await readAmountFile()
  if (fromFile !== null) return fromFile

  throw new Error('Registration amount is not configured.')
}

export async function getAmount(): Promise<AmountData> {
  return buildAmount(await getBaseAmount())
}

export async function setBaseAmount(baseAmount: number): Promise<AmountData> {
  if (!isValidAmount(baseAmount)) throw new Error('Invalid amount.')

  await ensureTable()
  await query(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    [SETTING_KEY, String(baseAmount)]
  )

  // Keep amount.txt in sync when the filesystem is writable (local / VPS). Ignored on Vercel.
  await fs.writeFile(AMOUNT_FILE, `amount=${baseAmount}\n`, 'utf8').catch(() => {})

  return buildAmount(baseAmount)
}
