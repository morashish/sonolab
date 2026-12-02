/**
 * Admin panel authentication helpers.
 *
 * Uses only the Web Crypto API so it runs in both the Edge middleware and
 * Node.js route handlers. The admin password is read from the server-only
 * env var ADMIN_PANEL_PASSWORD and is never sent to the browser.
 *
 * Session token format (stored in an HttpOnly cookie):
 *   <expiresAtMs>.<randomNonce>.<hmacSha256Hex>
 * The HMAC key is derived from the password, so the token contains no secret
 * and changing the password immediately invalidates all existing sessions.
 */

export const ADMIN_COOKIE_NAME = 'admin_session'
export const ADMIN_SESSION_TTL_SECONDS = 8 * 60 * 60 // 8 hours

const encoder = new TextEncoder()

function getPassword(): string | null {
  const pw = process.env.ADMIN_PANEL_PASSWORD
  return pw && pw.length > 0 ? pw : null
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

async function sha256(data: string): Promise<ArrayBuffer> {
  return crypto.subtle.digest('SHA-256', encoder.encode(data))
}

async function hmac(message: string, password: string): Promise<string> {
  const keyBytes = await sha256(`sonocath-admin-session:${password}`)
  const key = await crypto.subtle.importKey(
    'raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  )
  return toHex(await crypto.subtle.sign('HMAC', key, encoder.encode(message)))
}

/** Constant-time comparison of two equal-length byte sequences. */
function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

/** True when the configured password exists and `candidate` matches it. */
export async function verifyAdminPassword(candidate: string): Promise<boolean> {
  const pw = getPassword()
  if (!pw || typeof candidate !== 'string') return false
  // Hash both sides so the comparison is fixed-length and constant-time.
  const [a, b] = await Promise.all([sha256(candidate), sha256(pw)])
  return timingSafeEqualBytes(new Uint8Array(a), new Uint8Array(b))
}

/** Creates a signed session token. Returns null if no password is configured. */
export async function createAdminSessionToken(): Promise<string | null> {
  const pw = getPassword()
  if (!pw) return null
  const expiresAt = Date.now() + ADMIN_SESSION_TTL_SECONDS * 1000
  const nonce = toHex(crypto.getRandomValues(new Uint8Array(16)).buffer)
  const payload = `${expiresAt}.${nonce}`
  return `${payload}.${await hmac(payload, pw)}`
}

/** Validates signature and expiry of a session token. */
export async function verifyAdminSessionToken(token: string | undefined | null): Promise<boolean> {
  const pw = getPassword()
  if (!pw || !token) return false
  const parts = token.split('.')
  if (parts.length !== 3) return false
  const [expStr, nonce, sig] = parts
  const expiresAt = Number(expStr)
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false
  const expected = await hmac(`${expStr}.${nonce}`, pw)
  return timingSafeEqualBytes(encoder.encode(sig), encoder.encode(expected))
}
