import { NextRequest, NextResponse } from 'next/server'
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_TTL_SECONDS,
  createAdminSessionToken,
  verifyAdminPassword,
} from '@/lib/adminAuth'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

// ── Basic in-memory rate limiting (per client IP) ─────────────────────────────
// Note: memory is per server instance; good enough to slow down guessing.
const MAX_ATTEMPTS = 5
const WINDOW_MS = 15 * 60 * 1000
const attempts = new Map<string, { count: number; resetAt: number }>()

function clientIp(request: NextRequest): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    request.headers.get('x-real-ip') ||
    request.ip ||
    'unknown'
  )
}

/** POST /api/admin/login — body: { password: string } */
export async function POST(request: NextRequest) {
  const ip = clientIp(request)
  const now = Date.now()

  let entry = attempts.get(ip)
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + WINDOW_MS }
    attempts.set(ip, entry)
  }

  if (entry.count >= MAX_ATTEMPTS) {
    const retryAfter = Math.ceil((entry.resetAt - now) / 1000)
    return NextResponse.json(
      { success: false, error: `Too many attempts. Try again in ${Math.ceil(retryAfter / 60)} minute(s).` },
      { status: 429, headers: { 'Retry-After': String(retryAfter) } }
    )
  }

  if (!process.env.ADMIN_PANEL_PASSWORD) {
    logger.error('ADMIN_PANEL_PASSWORD is not configured')
    return NextResponse.json(
      { success: false, error: 'Admin login is not configured on the server.' },
      { status: 500 }
    )
  }

  const body = await request.json().catch(() => ({}))
  const password = typeof body?.password === 'string' ? body.password : ''

  if (!(await verifyAdminPassword(password))) {
    entry.count += 1
    logger.info(`Failed admin login attempt from ${ip}`)
    return NextResponse.json(
      { success: false, error: 'Incorrect password.' },
      { status: 401 }
    )
  }

  attempts.delete(ip)
  const token = await createAdminSessionToken()
  const response = NextResponse.json({ success: true })
  response.cookies.set(ADMIN_COOKIE_NAME, token!, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: ADMIN_SESSION_TTL_SECONDS,
  })
  logger.info(`Admin login from ${ip}`)
  return response
}
