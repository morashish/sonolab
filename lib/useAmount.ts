'use client'

import { useCallback, useEffect, useState } from 'react'

export interface AmountData {
  baseAmount: number
  gst: number
  totalAmount: number
  gstRate: number
}

export function formatINR(n: number): string {
  return `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
}

/** Fetches the live registration fee from /api/get-amount. */
export function useAmount() {
  const [amount, setAmount] = useState<AmountData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const reload = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/get-amount', { cache: 'no-store' })
      const data = await res.json()
      if (!data.success) throw new Error(data.error)
      setAmount({
        baseAmount: data.baseAmount,
        gst: data.gst,
        totalAmount: data.totalAmount,
        gstRate: data.gstRate,
      })
    } catch (e) {
      setError((e as Error).message || 'Unable to load registration amount.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  return { amount, setAmount, loading, error, reload }
}
