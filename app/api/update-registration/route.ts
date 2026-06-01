import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { logger } from '@/lib/logger'
import { sanitize } from '@/lib/validation'
import { UpdateStatusBody } from '@/lib/types'

const ALLOWED_STATUSES = ['confirmed', 'rejected'] as const

export async function POST(request: NextRequest) {
  try {
    const body: Partial<UpdateStatusBody> = await request.json()
    const { registrationId, status, adminNotes } = body

    // ── Validation ──────────────────────────────────────────────────────────
    if (!registrationId?.trim()) {
      return NextResponse.json(
        { success: false, error: 'registrationId is required.' },
        { status: 400 }
      )
    }
    if (!status || !(ALLOWED_STATUSES as readonly string[]).includes(status)) {
      return NextResponse.json(
        { success: false, error: `Status must be one of: ${ALLOWED_STATUSES.join(', ')}.` },
        { status: 400 }
      )
    }

    // ── Verify the registration exists ───────────────────────────────────────
    const existing = await query(
      `SELECT id, status FROM conference_registrations WHERE registration_id = $1`,
      [registrationId]
    )
    if (existing.rowCount === 0) {
      return NextResponse.json(
        { success: false, error: 'Registration not found.' },
        { status: 404 }
      )
    }

    const notes = adminNotes ? sanitize(adminNotes) : null

    // ── Parameterised UPDATE ─────────────────────────────────────────────────
    await query(
      `UPDATE conference_registrations
       SET status      = $1,
           admin_notes = $2,
           reviewed_at = NOW()
       WHERE registration_id = $3`,
      [status, notes, registrationId]
    )

    logger.info(`Registration ${registrationId} updated to ${status}`)

    return NextResponse.json({
      success: true,
      message: `Registration ${status} successfully.`,
      registrationId,
      status,
    })
  } catch (err) {
    logger.error('update-registration failed', err)
    return NextResponse.json(
      { success: false, error: 'Failed to update registration.' },
      { status: 500 }
    )
  }
}
