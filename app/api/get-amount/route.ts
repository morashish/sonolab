import { NextRequest, NextResponse } from 'next/server'
import { getAmount, setBaseAmount, isValidAmount } from '@/lib/amount'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

/** GET /api/get-amount — current registration fee (base, GST, total) */
export async function GET() {
  try {
    const amount = await getAmount()
    return NextResponse.json({ success: true, ...amount })
  } catch (error) {
    logger.error('GET /api/get-amount failed', error)
    return NextResponse.json(
      { success: false, error: 'Unable to load registration amount.' },
      { status: 500 }
    )
  }
}

/** POST /api/get-amount — admin: update base fee. Body: { baseAmount: number } */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}))
    const baseAmount = Number(body?.baseAmount)

    if (!isValidAmount(baseAmount)) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid amount greater than 0.' },
        { status: 400 }
      )
    }

    const amount = await setBaseAmount(baseAmount)
    logger.info(`Registration amount updated to ${baseAmount}`)
    return NextResponse.json({ success: true, ...amount })
  } catch (error) {
    logger.error('POST /api/get-amount failed', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update amount.' },
      { status: 500 }
    )
  }
}
