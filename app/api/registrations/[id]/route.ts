import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { logger } from '@/lib/logger'
import { RegistrationRow, Registration } from '@/lib/types'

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

/** GET /api/registrations/[id] — single registration */
export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const result = await query<RegistrationRow>(
      `SELECT * FROM conference_registrations WHERE registration_id = $1`,
      [params.id]
    )
    if (result.rowCount === 0) {
      return NextResponse.json(
        { success: false, error: 'Registration not found.' },
        { status: 404 }
      )
    }
    return NextResponse.json({ success: true, registration: toRegistration(result.rows[0]) })
  } catch (err) {
    logger.error(`GET /api/registrations/${params.id} failed`, err)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch registration.' },
      { status: 500 }
    )
  }
}

/** DELETE /api/registrations/[id] — hard delete (admin only) */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const result = await query(
      `DELETE FROM conference_registrations WHERE registration_id = $1`,
      [params.id]
    )
    if (result.rowCount === 0) {
      return NextResponse.json(
        { success: false, error: 'Registration not found.' },
        { status: 404 }
      )
    }
    logger.info(`Registration deleted: ${params.id}`)
    return NextResponse.json({ success: true, message: 'Registration deleted.' })
  } catch (err) {
    logger.error(`DELETE /api/registrations/${params.id} failed`, err)
    return NextResponse.json(
      { success: false, error: 'Failed to delete registration.' },
      { status: 500 }
    )
  }
}
