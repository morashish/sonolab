'use client'

import Image from 'next/image'
import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  Copy, CheckCircle, Smartphone, Building2,
  ArrowLeft, Upload, AlertCircle, Loader2, X,
} from 'lucide-react'
import { useAmount, formatINR } from '@/lib/useAmount'

interface RegistrationSummary {
  name: string
  email: string
  mobile: string
}



type FieldErrors = { transactionId?: string; paymentProof?: string }

const UPI_ID        = 'avatarfoundation.62452615@hdfcbank'
const ACCOUNT_NO    = '50200050445338'
const IFSC          = 'HDFC0004410'
const ACCOUNT_NAME  = 'AVATAR FOUNDATION'

function buildUpiQrUrl(total: number) {
  const link =
    `upi://pay?pa=${encodeURIComponent(UPI_ID)}` +
    `&pn=${encodeURIComponent(ACCOUNT_NAME)}` +
    `&am=${total.toFixed(2)}` +
    `&cu=INR` +
    `&tn=${encodeURIComponent('Payment to Avatar Foundation')}`
  return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(link)}`
}

export default function PaymentPage() {
  const router = useRouter()
  const { amount: amountData } = useAmount()
  const AMOUNT     = amountData ? formatINR(amountData.totalAmount) : '…'
  const UPI_QR_URL = amountData ? buildUpiQrUrl(amountData.totalAmount) : ''

  const [summary, setSummary]       = useState<RegistrationSummary | null>(null)
  const [regId, setRegId]           = useState('')
  const [transactionId, setTxId]    = useState('')
  const [proofFile, setProofFile]   = useState<File | null>(null)
  const [errors, setErrors]         = useState<FieldErrors>({})
  const [apiError, setApiError]     = useState('')
  const [loading, setLoading]       = useState(false)
  const [copiedKey, setCopiedKey]   = useState<string | null>(null)

  useEffect(() => {
    const id   = sessionStorage.getItem('registrationId') ?? ''
    const data = sessionStorage.getItem('formData')
    if (!id || !data) { router.replace('/'); return }
    setRegId(id)
    try { setSummary(JSON.parse(data)) } catch { router.replace('/') }
  }, [router])

  function copy(key: string, text: string) {
    navigator.clipboard.writeText(text)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 2000)
  }

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    if (f.size > 5 * 1024 * 1024) {
      setErrors((p) => ({ ...p, paymentProof: 'File must be under 5 MB.' }))
      return
    }
    setProofFile(f)
    setErrors((p) => { const n = { ...p }; delete n.paymentProof; return n })
  }

  function validate(): boolean {
    const e: FieldErrors = {}
    if (!transactionId.trim()) e.transactionId = 'Transaction ID / UTR number is required.'
    if (!proofFile)             e.paymentProof  = 'Please upload your payment proof.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit() {
    setApiError('')
    if (!validate()) return
    setLoading(true)

    try {
      const fd = new FormData()
      fd.append('registrationId', regId)
      fd.append('transactionId',  transactionId.trim())
      fd.append('paymentProof',   proofFile!)

      const res  = await fetch('/api/confirm-payment', { method: 'POST', body: fd })
      const data = await res.json()

      if (!data.success) {
        if (data.details) setErrors(data.details as FieldErrors)
        else setApiError(data.error || 'Payment submission failed. Please try again.')
        setLoading(false)
        return
      }

      router.push('/success')
    } catch {
      setApiError('Network error. Please check your connection and try again.')
      setLoading(false)
    }
  }

  function CopyBtn({ k, text }: { k: string; text: string }) {
    return (
      <button
        type="button"
        onClick={() => copy(k, text)}
        className="px-4 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors flex-shrink-0"
        title="Copy"
      >
        {copiedKey === k
          ? <CheckCircle className="w-5 h-5 text-green-300" />
          : <Copy className="w-5 h-5" />}
      </button>
    )
  }

  function ReadonlyField({ label, value, k, mono = true }: { label: string; value: string; k: string; mono?: boolean }) {
    return (
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
        <div className="flex gap-2">
          <input
            readOnly value={value}
            className={`flex-1 px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg ${mono ? 'font-mono' : ''}`}
          />
          <CopyBtn k={k} text={value} />
        </div>
      </div>
    )
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Back
        </button>

        <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2 text-center">
            Complete Your Payment
          </h1>
          <p className="text-gray-600 text-center mb-8">
            Please transfer <span className="font-semibold text-gray-900">{AMOUNT}</span> to confirm your registration
          </p>

          {/* Registration summary */}
          {summary && (
            <div className="bg-gray-50 rounded-lg p-6 mb-8">
              <h2 className="font-semibold text-gray-900 mb-4">Registration Summary</h2>
              <div className="space-y-2 text-sm">
                {[
                  ['Name',   summary.name],
                  ['Email',  summary.email],
                  ['Mobile', summary.mobile],
                ].map(([label, val]) => (
                  <div key={label} className="flex justify-between">
                    <span className="text-gray-600">{label}:</span>
                    <span className="font-medium">{val}</span>
                  </div>
                ))}
                <div className="flex justify-between border-t pt-2 mt-2">
                  <span className="text-gray-600">Amount Due:</span>
                  <span className="font-bold text-red-600">{AMOUNT}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Registration ID:</span>
                  <span className="font-mono text-xs text-gray-500">{regId}</span>
                </div>
              </div>
            </div>
          )}

          
{/* Payment options */}
<div>
  <div className="space-y-6">
    <div className="border-2 border-primary-200 rounded-xl p-6 bg-primary-50">
      <div className="flex items-center gap-3 mb-5">
        <div className="bg-primary-100 p-3 rounded-full">
          <Smartphone className="w-6 h-6 text-primary-600" />
        </div>
        <h3 className="text-xl font-bold text-gray-900">
          UPI Payment
        </h3>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            UPI ID
          </label>

          <div className="flex gap-2">
            <input
              readOnly
              value={UPI_ID}
              className="flex-1 px-4 py-3 bg-white border border-gray-300 rounded-lg font-mono"
            />

            <button
              type="button"
              onClick={() => copy('upi', UPI_ID)}
              className="px-4 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors"
            >
              {copiedKey === 'upi'
                ? <CheckCircle className="w-5 h-5 text-green-300" />
                : <Copy className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* UPI QR Code */}
        <div className="bg-white rounded-lg p-5 text-center">
          <p className="text-sm font-semibold text-gray-800 mb-2">
            Scan QR Code to Pay
          </p>

          <p className="text-2xl font-bold text-primary-700 mb-4">
            {AMOUNT}
          </p>

          <div className="w-56 h-56 bg-white rounded-lg flex items-center justify-center border border-gray-200 mx-auto p-2">
            {UPI_QR_URL ? (
              <img
                src={UPI_QR_URL}
                width={200}
                height={200}
                alt="Avatar Foundation UPI Payment QR Code"
                className="w-full h-full object-contain"
              />
            ) : (
              <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
            )}
          </div>

          <p className="text-sm font-medium text-gray-700 mt-4">
            AVATAR FOUNDATION
          </p>

          <p className="text-xs text-gray-500 mt-1">
            Scan using Google Pay, PhonePe, Paytm, BHIM or any UPI app.
          </p>

          <p className="text-xs text-green-700 font-medium mt-3">
            Amount {AMOUNT} will be pre-filled automatically.
          </p>
        </div>
      </div>
    </div>
  </div>

  {/* IMPS / NEFT */}
  <div className="border-2 border-gray-200 rounded-xl p-6 mt-6">
    <div className="flex items-center gap-3 mb-5">
      <div className="bg-blue-100 p-3 rounded-full">
        <Building2 className="w-6 h-6 text-blue-600" />
      </div>

      <h3 className="text-xl font-bold text-gray-900">
        IMPS / NEFT / RTGS
      </h3>
    </div>

    <div className="space-y-4">
      <ReadonlyField label="Account Number" value={ACCOUNT_NO} k="acc" />
      <ReadonlyField label="IFSC Code" value={IFSC} k="ifsc" />

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Account Holder
        </label>
        <input
          readOnly
          value={ACCOUNT_NAME}
          className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Amount
        </label>
        <input
          readOnly
          value={AMOUNT}
          className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg font-bold text-lg text-red-600"
        />
      </div>
    </div>
  </div>
</div>


          {/* Upload section */}
          <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-6 mt-8">
            <h3 className="text-lg font-bold text-gray-900 mb-5">Upload Payment Proof</h3>

            {apiError && (
              <div className="bg-red-50 border border-red-300 rounded-lg p-3 mb-4 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                <p className="text-sm text-red-700">{apiError}</p>
              </div>
            )}

            <div className="space-y-4">
              {/* Transaction ID */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Transaction ID / UTR Number *
                </label>
                <input
                  type="text"
                  value={transactionId}
                  onChange={(e) => {
                    setTxId(e.target.value)
                    if (errors.transactionId) setErrors((p) => { const n = { ...p }; delete n.transactionId; return n })
                  }}
                  className={`w-full px-4 py-3 bg-white border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all ${errors.transactionId ? 'border-red-400' : 'border-gray-300'}`}
                  placeholder="Reference number from your payment app"
                />
                {errors.transactionId && (
                  <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />{errors.transactionId}
                  </p>
                )}
                <p className="text-xs text-gray-500 mt-1">
                  Find this in your payment app under transaction history
                </p>
              </div>

              {/* File upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Payment Screenshot / Receipt *
                </label>
                <div className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${errors.paymentProof ? 'border-red-400 bg-red-50' : 'border-gray-300 hover:border-primary-500 bg-white'}`}>
                  <input
                    type="file" id="proofFile"
                    accept="image/*"
                    onChange={handleFile}
                    className="hidden"
                  />
                  <label htmlFor="proofFile" className="cursor-pointer block">
                    {proofFile ? (
                      <div className="flex items-center justify-center gap-3">
                        <CheckCircle className="w-8 h-8 text-green-500" />
                        <div className="text-left">
                          <p className="text-sm font-medium text-gray-900">{proofFile.name}</p>
                          <p className="text-xs text-gray-500">{(proofFile.size / 1024 / 1024).toFixed(2)} MB</p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => { e.preventDefault(); setProofFile(null) }}
                          className="ml-2 text-gray-400 hover:text-red-500"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <Upload className="w-10 h-10 text-gray-400 mx-auto mb-2" />
                        <p className="text-sm text-gray-600">Click to upload payment proof</p>
                        <p className="text-xs text-gray-500 mt-1"> Only PNG, JPG — max 5 MB</p>
                      </>
                    )}
                  </label>
                </div>
                {errors.paymentProof && (
                  <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />{errors.paymentProof}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Important note */}
          <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mt-6">
            <p className="text-sm text-yellow-800">
              <strong>Important:</strong> Mention your name and mobile number in the payment remarks.
              Registration is confirmed only after admin verification.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading}
            className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed text-lg mt-6 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Submitting…
              </>
            ) : (
              'Submit Payment Proof'
            )}
          </button>

          <p className="text-xs text-gray-500 text-center mt-4">
            By submitting you confirm you have transferred {AMOUNT} and the proof is genuine.
          </p>
        </div>
      </div>
    </main>
  )
}
