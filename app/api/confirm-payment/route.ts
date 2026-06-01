import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { logger } from '@/lib/logger'
import { validatePayment, sanitize } from '@/lib/validation'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()

    const registrationId = (formData.get('registrationId') as string | null) ?? ''
    const transactionId  = (formData.get('transactionId')  as string | null) ?? ''
    const file           = formData.get('paymentProof') as File | null

    // ── Server-side validation ──────────────────────────────────────────────
    const { valid, errors } = validatePayment(registrationId, transactionId, file)
    if (!valid) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: errors },
        { status: 422 }
      )
    }

    // ── Confirm registration exists and is awaiting payment ─────────────────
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
    const currentStatus = existing.rows[0].status
    if (currentStatus !== 'pending_payment') {
      return NextResponse.json(
        { success: false, error: `Payment already submitted (status: ${currentStatus}).` },
        { status: 409 }
      )
    }

    // ── Convert file to buffer — no filesystem, stored directly in PostgreSQL ─
    const buffer   = Buffer.from(await file!.arrayBuffer())
    const mimeType = file!.type || 'application/octet-stream'
    const origName = file!.name  // kept for display only

    // ── Parameterised UPDATE — all data stays in the DB ─────────────────────
    await query(
      `UPDATE conference_registrations
       SET transaction_id          = $1,
           payment_proof_path      = $2,
           payment_proof_data      = $3,
           payment_proof_mime_type = $4,
           payment_submitted_at    = NOW(),
           status                  = 'pending_verification'
       WHERE registration_id = $5`,
      [sanitize(transactionId), origName, buffer, mimeType, registrationId]
    )

    logger.info('Payment proof stored in DB', { registrationId, transactionId, mimeType, bytes: buffer.length })

    return NextResponse.json({
      success: true,
      message: 'Payment proof submitted successfully. We will verify and confirm shortly.',
      registrationId,
    })
  } catch (err) {
    logger.error('confirm-payment failed', err)
    return NextResponse.json(
      { success: false, error: 'Failed to process payment. Please try again.' },
      { status: 500 }
    )
  }
}
