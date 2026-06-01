import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import { query } from '@/lib/db'
import { logger } from '@/lib/logger'
import { validatePayment, sanitize, ALLOWED_MIME_TYPES, MAX_FILE_SIZE_BYTES } from '@/lib/validation'

const UPLOAD_DIR = path.join(process.cwd(), 'data', 'uploads', 'payments')

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()

    const registrationId = (formData.get('registrationId') as string | null) ?? ''
    const transactionId  = (formData.get('transactionId')  as string | null) ?? ''
    const file           = formData.get('paymentProof') as File | null

    // ── Validation ──────────────────────────────────────────────────────────
    const { valid, errors } = validatePayment(registrationId, transactionId, file)
    if (!valid) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: errors },
        { status: 422 }
      )
    }

    // ── Check registration exists and is in the right state ─────────────────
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

    // ── Save file to disk ────────────────────────────────────────────────────
    const buffer    = Buffer.from(await file!.arrayBuffer())
    const ext       = path.extname(file!.name).toLowerCase() || '.jpg'
    const safeExt   = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.pdf'].includes(ext) ? ext : '.jpg'
    const filename  = `${registrationId}_proof${safeExt}`
    const filePath  = path.join(UPLOAD_DIR, filename)

    await mkdir(UPLOAD_DIR, { recursive: true })
    await writeFile(filePath, buffer)

    // ── Parameterised UPDATE ─────────────────────────────────────────────────
    await query(
      `UPDATE conference_registrations
       SET transaction_id        = $1,
           payment_proof_path    = $2,
           payment_submitted_at  = NOW(),
           status                = 'pending_verification'
       WHERE registration_id = $3`,
      [sanitize(transactionId), filename, registrationId]
    )

    logger.info('Payment proof submitted', { registrationId, transactionId, filename })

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
