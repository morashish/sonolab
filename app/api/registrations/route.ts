import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { logger } from '@/lib/logger'
import { RegistrationRow, Registration } from '@/lib/types'

/** Map a Postgres row to the camelCase API shape the frontend expects */
function toRegistration(row: RegistrationRow): Registration {
  return {
    registrationId:     row.registration_id,
    status:             row.status,
    submittedAt:        row.created_at,
    updatedAt:          row.updated_at,
    transactionId:      row.transaction_id,
    paymentProofPath:   row.payment_proof_path,
    paymentSubmittedAt: row.payment_submitted_at,
    adminNotes:         row.admin_notes,
    formData: {
      name:         row.full_name,
      email:        row.email,
      mobile:       row.mobile,
      age:          String(row.age),
      sex:          row.sex,
      address:      row.address,
      organisation: row.organisation,
      designation:  row.designation,
      mciRegNo:     row.mci_registration_number ?? '',
      state:        row.state ?? '',
      hotelStay:    row.hotel_stay ? 'yes' : 'no',
    },
  }
}

/** GET /api/registrations — fetch all registrations (admin dashboard) */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')  // optional filter
    const search = searchParams.get('search')  // optional text search

    let sql = `
      SELECT * FROM conference_registrations
      WHERE 1=1
    `
    const params: unknown[] = []

    if (status) {
      params.push(status)
      sql += ` AND status = $${params.length}`
    }

    if (search) {
      const term = `%${search.trim()}%`
      params.push(term)
      const idx = params.length
      sql += ` AND (
        full_name      ILIKE $${idx} OR
        email          ILIKE $${idx} OR
        mobile         ILIKE $${idx} OR
        registration_id ILIKE $${idx} OR
        organisation   ILIKE $${idx} OR
        mci_registration_number ILIKE $${idx}
      )`
    }

    sql += ' ORDER BY created_at DESC'

    const result = await query<RegistrationRow>(sql, params)
    const registrations = result.rows.map(toRegistration)

    logger.info(`Fetched ${registrations.length} registrations`)

    return NextResponse.json({ success: true, registrations })
  } catch (err) {
    logger.error('GET /api/registrations failed', err)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch registrations.' },
      { status: 500 }
    )
  }
}
