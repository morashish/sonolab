import { NextResponse } from 'next/server'
import { encrypt, decrypt } from '@/lib/ccavenue'

/**
 * Diagnostic endpoint — visit /api/ccavenue/debug after deploy.
 * DELETE this file once everything is working.
 */
export async function GET() {
  const workingKeySet = !!process.env.CCAVENUE_WORKING_KEY?.trim()
  const merchantIdSet = !!process.env.CCAVENUE_MERCHANT_ID?.trim()
  const accessCodeSet = !!process.env.CCAVENUE_ACCESS_CODE?.trim()

  // Roundtrip encryption test — verifies our crypto code is correct
  let encryptionTest: Record<string, unknown> = { status: 'skipped — CCAVENUE_WORKING_KEY not set' }

  if (workingKeySet) {
    try {
      const testInput = `merchant_id=${process.env.CCAVENUE_MERCHANT_ID}&order_id=TEST_001&currency=INR&amount=11800.00&language=EN`
      const encrypted  = encrypt(testInput)
      const decrypted  = decrypt(encrypted)
      const roundtripOk = decrypted === testInput

      encryptionTest = {
        status:          roundtripOk ? 'PASS — encryption/decryption roundtrip OK' : 'FAIL — decrypted text does not match input',
        roundtripOk,
        inputLength:     testInput.length,
        encryptedLength: encrypted.length,
        // Show partial encrypted value (safe to expose — no key material)
        encryptedPreview: `${encrypted.slice(0, 24)}...${encrypted.slice(-24)}`,
        decryptedMatchesInput: decrypted === testInput,
      }
    } catch (err) {
      encryptionTest = {
        status: 'ERROR — encryption threw an exception',
        error:  (err as Error).message,
      }
    }
  }

  return NextResponse.json({
    // ── Environment variables ─────────────────────────────────────────────
    envVars: {
      CCAVENUE_WORKING_KEY:  workingKeySet,   // true / false only — never expose value
      CCAVENUE_MERCHANT_ID:  merchantIdSet,
      CCAVENUE_ACCESS_CODE:  accessCodeSet,
      CCAVENUE_ENV:          process.env.CCAVENUE_ENV ?? '(not set → defaults to LIVE)',
      NEXT_PUBLIC_APP_URL:   process.env.NEXT_PUBLIC_APP_URL ?? '(not set → auto-detected)',
      DB_HOST:               !!process.env.DB_HOST,
      DB_PASSWORD:           !!process.env.DB_PASSWORD,
    },

    // ── Which CCAvenue URL is being used ──────────────────────────────────
    gatewayMode: process.env.CCAVENUE_ENV === 'test' ? 'TEST' : 'LIVE',
    gatewayUrl: process.env.CCAVENUE_ENV === 'test'
      ? 'https://test.ccavenue.com/transaction/transaction.do?command=initiateTransaction'
      : 'https://secure.ccavenue.com/transaction/transaction.do?command=initiateTransaction',

    // ── Encryption roundtrip test ─────────────────────────────────────────
    encryptionTest,

    // ── Diagnosis ─────────────────────────────────────────────────────────
    possibleCauses: [
      workingKeySet ? null : '❌ CCAVENUE_WORKING_KEY is not set on Vercel',
      merchantIdSet ? null : '❌ CCAVENUE_MERCHANT_ID is not set on Vercel',
      accessCodeSet ? null : '❌ CCAVENUE_ACCESS_CODE is not set on Vercel',
      '⚠️  If all env vars are true but CCAvenue still shows 10002 → the working key in your CCAvenue merchant portal is not generated. Go to portal → Settings → Generate Working Key.',
      '⚠️  If credentials are for TEST environment → set CCAVENUE_ENV=test on Vercel and redeploy.',
    ].filter(Boolean),
  })
}
