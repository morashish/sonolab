import { NextRequest, NextResponse } from 'next/server'
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from '@/lib/adminAuth'

/**
 * Guards the admin panel and admin-only APIs with a signed session cookie.
 * Public endpoints (registration, payment, GET /api/get-amount) stay open.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const method = request.method

  // Reading the fee is public (used by the registration/payment pages);
  // only changing it (POST) is an admin action.
  if (pathname === '/api/get-amount' && method === 'GET') {
    return NextResponse.next()
  }

  const authed = await verifyAdminSessionToken(
    request.cookies.get(ADMIN_COOKIE_NAME)?.value
  )

  // Login page: already-authenticated admins go straight to the dashboard.
  if (pathname === '/admin/login') {
    return authed
      ? NextResponse.redirect(new URL('/admin', request.url))
      : NextResponse.next()
  }

  if (authed) return NextResponse.next()

  if (pathname.startsWith('/api/')) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized. Please log in to the admin panel.' },
      { status: 401 }
    )
  }

  return NextResponse.redirect(new URL('/admin/login', request.url))
}

export const config = {
  matcher: [
    '/admin',
    '/admin/:path*',
    '/api/registrations',
    '/api/registrations/:path*',
    '/api/update-registration',
    '/api/uploads/:path*',
    '/api/get-amount',
  ],
}
