import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { logger } from '@/lib/logger'

// Serves payment proof images/PDFs directly from PostgreSQL BYTEA column.
// URL pattern: /api/uploads/<registrationId>
// e.g.        /api/uploads/REG_1234567890_ABCDEFGH
export async function GET(
  _request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  try {
    // First path segment is the registration ID
    const registrationId = params.path[0]
    if (!registrationId) {
      return NextResponse.json({ error: 'Registration ID required.' }, { status: 400 })
    }

    const result = await query<{
      payment_proof_data:      Buffer
      payment_proof_mime_type: string
      payment_proof_path:      string
    }>(
      `SELECT payment_proof_data, payment_proof_mime_type, payment_proof_path
       FROM conference_registrations
       WHERE registration_id = $1`,
      [registrationId]
    )

    if (result.rowCount === 0) {
      return NextResponse.json({ error: 'Registration not found.' }, { status: 404 })
    }

    const { payment_proof_data, payment_proof_mime_type, payment_proof_path } = result.rows[0]

    if (!payment_proof_data) {
      return NextResponse.json({ error: 'No payment proof uploaded yet.' }, { status: 404 })
    }

    // pg returns BYTEA columns as Node.js Buffer objects
    const buffer = Buffer.isBuffer(payment_proof_data)
      ? payment_proof_data
      : Buffer.from(payment_proof_data)

    const mimeType = payment_proof_mime_type || 'application/octet-stream'
    const filename = payment_proof_path || 'payment_proof'

    // Slice the underlying ArrayBuffer to avoid SharedArrayBuffer TS conflict
    const arrayBuffer = buffer.buffer.slice(
      buffer.byteOffset,
      buffer.byteOffset + buffer.byteLength
    ) as ArrayBuffer
    const blob = new Blob([arrayBuffer], { type: mimeType })
    return new NextResponse(blob, {
      status: 200,
      headers: {
        'Content-Type':        mimeType,
        // Header values must be Latin-1: send an ASCII fallback plus the
        // RFC 5987 UTF-8 name (macOS screenshot names contain U+202F etc.)
        'Content-Disposition': `inline; filename="${filename.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        'Content-Length':      String(buffer.length),
        'Cache-Control':       'private, max-age=3600',
      },
    })
  } catch (err) {
    logger.error('uploads route failed', err)
    return NextResponse.json({ error: 'Failed to serve file.' }, { status: 500 })
  }
}
