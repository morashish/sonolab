import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { logger } from '@/lib/logger'
import { validateRegistration, sanitize } from '@/lib/validation'
import { RegistrationFormData } from '@/lib/types'

function generateRegistrationId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // omit ambiguous chars
  const random = Array.from({ length: 8 }, () =>
    chars[Math.floor(Math.random() * chars.length)]
  ).join('')
  return `REG_${Date.now()}_${random}`
}

export async function POST(request: NextRequest) {
  try {
    const body: Partial<RegistrationFormData> = await request.json()

    // ── Server-side validation ──────────────────────────────────────────────
    const { valid, errors } = validateRegistration(body)
    if (!valid) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: errors },
        { status: 422 }
      )
    }

    // ── Sanitise inputs ─────────────────────────────────────────────────────
    const name         = sanitize(body.name!)
    const email        = sanitize(body.email!).toLowerCase()
    const mobile       = sanitize(body.mobile!)
    const age          = parseInt(body.age!, 10)
    const sex          = sanitize(body.sex!)
    const address      = sanitize(body.address!)
    const organisation = sanitize(body.organisation!)
    const designation  = sanitize(body.designation!)
    const mciRegNo     = sanitize(body.mciRegNo!)
    const state        = sanitize(body.state!)
    const hotelStay    = sanitize(body.hotelStay!) === 'yes'

    const registrationId = generateRegistrationId()

    // ── Parameterised INSERT ────────────────────────────────────────────────
    await query(
      `INSERT INTO conference_registrations
         (registration_id, full_name, email, mobile, age, sex,
          address, organisation, designation, mci_registration_number, state,
          hotel_stay, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'pending_payment')`,
      [registrationId, name, email, mobile, age, sex,
       address, organisation, designation, mciRegNo, state, hotelStay]
    )

    logger.info('New registration created', { registrationId, email })

    return NextResponse.json({
      success: true,
      registrationId,
      message: 'Registration submitted successfully',
    })
  } catch (err: unknown) {
    // Postgres unique violation on registration_id (extremely unlikely)
    if ((err as { code?: string }).code === '23505') {
      return NextResponse.json(
        { success: false, error: 'Duplicate registration ID. Please retry.' },
        { status: 409 }
      )
    }
    logger.error('submit-registration failed', err)
    return NextResponse.json(
      { success: false, error: 'Failed to submit registration. Please try again.' },
      { status: 500 }
    )
  }
}
