'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Search, RefreshCw, Eye, CheckCircle, Clock,
  XCircle, Check, X, Image as ImageIcon, Loader2,
  AlertCircle, Users, IndianRupee,
} from 'lucide-react'
import { Registration } from '@/lib/types'
import { useAmount, formatINR } from '@/lib/useAmount'

type StatusFilter = 'all' | 'pending_payment' | 'pending_verification' | 'confirmed' | 'rejected'

const STATUS_LABELS: Record<string, string> = {
  pending_payment:      'Pending Payment',
  pending_verification: 'Pending Verification',
  confirmed:            'Confirmed',
  rejected:             'Rejected',
}

export default function AdminPage() {
  const [registrations, setRegistrations] = useState<Registration[]>([])
  const [loading, setLoading]             = useState(true)
  const [fetchError, setFetchError]       = useState('')
  const [search, setSearch]               = useState('')
  const [statusFilter, setStatusFilter]   = useState<StatusFilter>('all')
  const [selected, setSelected]           = useState<Registration | null>(null)
  const [updating, setUpdating]           = useState(false)
  const [updateMsg, setUpdateMsg]         = useState('')
  const [adminNotes, setAdminNotes]       = useState('')
  const [showProof, setShowProof]         = useState(false)

  // ── Registration fee settings ───────────────────────────────────────────────
  const { amount, setAmount, loading: amountLoading, error: amountError } = useAmount()
  const [feeInput, setFeeInput]   = useState('')
  const [feeSaving, setFeeSaving] = useState(false)
  const [feeMsg, setFeeMsg]       = useState<{ ok: boolean; text: string } | null>(null)

  useEffect(() => {
    if (amount) setFeeInput(String(amount.baseAmount))
  }, [amount])

  async function handleSaveFee() {
    const value = Number(feeInput)
    if (!Number.isFinite(value) || value <= 0) {
      setFeeMsg({ ok: false, text: 'Please enter a valid amount greater than 0.' })
      return
    }
    if (!confirm(`Change registration fee to ${formatINR(value)} + GST?`)) return

    setFeeSaving(true)
    setFeeMsg(null)
    try {
      const res  = await fetch('/api/get-amount', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ baseAmount: value }),
      })
      const data = await res.json()
      if (!data.success) throw new Error(data.error)
      setAmount({
        baseAmount:  data.baseAmount,
        gst:         data.gst,
        totalAmount: data.totalAmount,
        gstRate:     data.gstRate,
      })
      setFeeMsg({ ok: true, text: `Fee updated. New total: ${formatINR(data.totalAmount)}` })
    } catch (e: unknown) {
      setFeeMsg({ ok: false, text: (e as Error).message || 'Failed to update fee.' })
    } finally {
      setFeeSaving(false)
    }
  }

  const previewBase  = Number(feeInput)
  const previewValid = Number.isFinite(previewBase) && previewBase > 0
  const gstRate      = amount?.gstRate ?? 0.18
  const previewTotal = previewValid ? Math.round(previewBase * (1 + gstRate) * 100) / 100 : 0

  const fetchRegistrations = useCallback(async () => {
    setLoading(true)
    setFetchError('')
    try {
      const params = new URLSearchParams()
      if (statusFilter !== 'all') params.set('status', statusFilter)
      if (search.trim())          params.set('search', search.trim())

      const res  = await fetch(`/api/registrations?${params}`)
      const data = await res.json()
      if (!data.success) throw new Error(data.error)
      setRegistrations(data.registrations)
    } catch (e: unknown) {
      setFetchError((e as Error).message || 'Failed to fetch registrations.')
    } finally {
      setLoading(false)
    }
  }, [statusFilter, search])

  useEffect(() => {
    const t = setTimeout(fetchRegistrations, 300)  // debounce search input
    return () => clearTimeout(t)
  }, [fetchRegistrations])

  async function handleUpdateStatus(regId: string, status: 'confirmed' | 'rejected') {
    if (!confirm(`${status === 'confirmed' ? 'Approve' : 'Reject'} this registration?`)) return
    setUpdating(true)
    setUpdateMsg('')
    try {
      const res  = await fetch('/api/update-registration', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ registrationId: regId, status, adminNotes }),
      })
      const data = await res.json()
      if (!data.success) throw new Error(data.error)
      setUpdateMsg(`Registration ${status} successfully.`)
      await fetchRegistrations()
      setSelected(null)
    } catch (e: unknown) {
      setUpdateMsg((e as Error).message || 'Update failed.')
    } finally {
      setUpdating(false)
    }
  }

  async function handleDelete(regId: string) {
    if (!confirm(`Permanently delete registration ${regId}? This cannot be undone.`)) return
    try {
      await fetch(`/api/registrations/${regId}`, { method: 'DELETE' })
      await fetchRegistrations()
      setSelected(null)
    } catch {
      alert('Delete failed.')
    }
  }

  // ── Stat helpers ────────────────────────────────────────────────────────────
  const count = (s: string) => registrations.filter((r) => r.status === s).length

  function StatusBadge({ status }: { status: string }) {
    const styles: Record<string, string> = {
      pending_payment:      'bg-yellow-100 text-yellow-800',
      pending_verification: 'bg-blue-100   text-blue-800',
      confirmed:            'bg-green-100  text-green-800',
      rejected:             'bg-red-100    text-red-800',
    }
    const icons: Record<string, React.ReactNode> = {
      pending_payment:      <Clock className="w-3 h-3" />,
      pending_verification: <Clock className="w-3 h-3" />,
      confirmed:            <CheckCircle className="w-3 h-3" />,
      rejected:             <XCircle className="w-3 h-3" />,
    }
    return (
      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${styles[status] ?? 'bg-gray-100 text-gray-800'}`}>
        {icons[status]}
        {STATUS_LABELS[status] ?? status}
      </span>
    )
  }

  function fmt(d: string) {
    return new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
  }

  // ── Detail modal rows ────────────────────────────────────────────────────────
  function Row({ label, value }: { label: string; value?: string | null }) {
    if (!value) return null
    return (
      <div className="flex justify-between text-sm py-1 border-b border-gray-100 last:border-0">
        <span className="text-gray-500 min-w-[140px]">{label}</span>
        <span className="font-medium text-gray-900 text-right break-all">{value}</span>
      </div>
    )
  }

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
            <p className="text-sm text-gray-500 mt-0.5">Sono Cath Lab Workshop — Registrations</p>
          </div>
          <button
            onClick={fetchRegistrations}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          {[
            { label: 'Total',                value: registrations.length,           color: 'text-gray-900' },
            { label: 'Pending Payment',      value: count('pending_payment'),        color: 'text-yellow-600' },
            { label: 'Pending Verification', value: count('pending_verification'),   color: 'text-blue-600' },
            { label: 'Confirmed',            value: count('confirmed'),              color: 'text-green-600' },
            { label: 'Rejected',             value: count('rejected'),               color: 'text-red-600' },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-white rounded-lg shadow p-5">
              <div className={`text-3xl font-bold ${color}`}>{value}</div>
              <div className="text-xs text-gray-500 mt-1">{label}</div>
            </div>
          ))}
        </div>

        {/* Registration fee */}
        <div className="bg-white rounded-lg shadow p-5 mb-8">
          <div className="flex items-center gap-2 mb-4">
            <IndianRupee className="w-5 h-5 text-primary-600" />
            <h2 className="text-lg font-semibold text-gray-900">Registration Fee</h2>
          </div>

          {amountLoading ? (
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading current fee…
            </div>
          ) : (
            <div className="flex flex-col md:flex-row md:items-end gap-4">
              <div className="text-sm text-gray-600 md:min-w-[220px]">
                <div className="text-xs uppercase tracking-wider text-gray-400 mb-1">Current</div>
                {amount ? (
                  <>
                    {formatINR(amount.baseAmount)} + {Math.round(amount.gstRate * 100)}% GST ={' '}
                    <span className="font-bold text-gray-900">{formatINR(amount.totalAmount)}</span>
                  </>
                ) : (
                  <span className="text-red-600">{amountError || 'Not configured'}</span>
                )}
              </div>

              <div className="flex-1">
                <label htmlFor="feeInput" className="block text-xs uppercase tracking-wider text-gray-400 mb-1">
                  New base amount (excl. GST)
                </label>
                <input
                  id="feeInput"
                  type="number"
                  min={1}
                  step="any"
                  value={feeInput}
                  onChange={(e) => { setFeeInput(e.target.value); setFeeMsg(null) }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
                {previewValid && (
                  <p className="text-xs text-gray-500 mt-1">
                    Total payable incl. GST: <span className="font-semibold">{formatINR(previewTotal)}</span>
                  </p>
                )}
              </div>

              <button
                onClick={handleSaveFee}
                disabled={feeSaving || !previewValid || previewBase === amount?.baseAmount}
                className="flex items-center justify-center gap-2 px-5 py-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold rounded-lg transition-colors disabled:opacity-50 md:mb-5"
              >
                {feeSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                Save Fee
              </button>
            </div>
          )}

          {feeMsg && (
            <p className={`mt-3 text-sm ${feeMsg.ok ? 'text-green-700' : 'text-red-600'}`}>{feeMsg.text}</p>
          )}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow p-4 mb-6 flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search name, email, mobile, registration ID…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 bg-white"
          >
            <option value="all">All Statuses</option>
            {Object.entries(STATUS_LABELS).map(([val, lbl]) => (
              <option key={val} value={val}>{lbl}</option>
            ))}
          </select>
        </div>

        {/* Success / error banner */}
        {updateMsg && (
          <div className="mb-4 p-3 bg-green-50 border border-green-300 rounded-lg flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-600" />
            <p className="text-sm text-green-700">{updateMsg}</p>
            <button onClick={() => setUpdateMsg('')} className="ml-auto"><X className="w-4 h-4 text-green-600" /></button>
          </div>
        )}
        {fetchError && (
          <div className="mb-4 p-3 bg-red-50 border border-red-300 rounded-lg flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600" />
            <p className="text-sm text-red-700">{fetchError}</p>
          </div>
        )}

        {/* Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-gray-500 flex flex-col items-center gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
              Loading registrations…
            </div>
          ) : registrations.length === 0 ? (
            <div className="p-12 text-center text-gray-400 flex flex-col items-center gap-3">
              <Users className="w-12 h-12" />
              <p>No registrations found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b text-xs uppercase text-gray-500 tracking-wider">
                  <tr>
                    {['Registration ID', 'Name', 'Email', 'Mobile', 'Org', 'Status', 'Submitted', 'Actions'].map((h) => (
                      <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {registrations.map((reg) => (
                    <tr key={reg.registrationId} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs text-gray-600 whitespace-nowrap">{reg.registrationId}</td>
                      <td className="px-4 py-3 font-medium text-gray-900 whitespace-nowrap">{reg.formData.name}</td>
                      <td className="px-4 py-3 text-gray-700">{reg.formData.email}</td>
                      <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{reg.formData.mobile}</td>
                      <td className="px-4 py-3 text-gray-700 max-w-[120px] truncate" title={reg.formData.organisation}>{reg.formData.organisation}</td>
                      <td className="px-4 py-3 whitespace-nowrap"><StatusBadge status={reg.status} /></td>
                      <td className="px-4 py-3 text-gray-500 whitespace-nowrap text-xs">{fmt(reg.submittedAt)}</td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => { setSelected(reg); setShowProof(false); setAdminNotes(''); setUpdateMsg('') }}
                          className="flex items-center gap-1 text-primary-600 hover:text-primary-700 font-medium"
                        >
                          <Eye className="w-4 h-4" />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              {/* Modal header */}
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Registration Details</h2>
                  <p className="text-xs font-mono text-gray-400 mt-1">{selected.registrationId}</p>
                </div>
                <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4">
                {/* Status & Registration Info */}
                <div className="bg-gray-50 rounded-xl p-4">
                  <h3 className="font-semibold text-gray-800 mb-3">Registration Info</h3>
                  <div className="space-y-1">
                    <div className="flex justify-between text-sm py-1">
                      <span className="text-gray-500">Status</span>
                      <StatusBadge status={selected.status} />
                    </div>
                    <Row label="Submitted"          value={fmt(selected.submittedAt)} />
                    <Row label="Last Updated"       value={fmt(selected.updatedAt)} />
                    <Row label="Payment Submitted"  value={selected.paymentSubmittedAt ? fmt(selected.paymentSubmittedAt) : undefined} />
                    <Row label="Transaction ID"     value={selected.transactionId ?? undefined} />
                  </div>
                </div>

                {/* Personal */}
                <div className="bg-gray-50 rounded-xl p-4">
                  <h3 className="font-semibold text-gray-800 mb-3">Personal Information</h3>
                  <div className="space-y-1">
                    <Row label="Full Name"  value={selected.formData.name} />
                    <Row label="Email"      value={selected.formData.email} />
                    <Row label="Mobile"     value={selected.formData.mobile} />
                    <Row label="Age"        value={selected.formData.age} />
                    <Row label="Sex"        value={selected.formData.sex} />
                  </div>
                </div>

                {/* Professional */}
                <div className="bg-gray-50 rounded-xl p-4">
                  <h3 className="font-semibold text-gray-800 mb-3">Professional Information</h3>
                  <div className="space-y-1">
                    <Row label="Organisation" value={selected.formData.organisation} />
                    <Row label="Designation"  value={selected.formData.designation} />
                    <Row label="Address"      value={selected.formData.address} />
                    <Row label="MCI Registration Number" value={selected.formData.mciRegNo} />
                    <Row label="State"        value={selected.formData.state} />
                    <Row label="Hotel Stay"   value={selected.formData.hotelStay === 'yes' ? 'Yes — organiser to contact' : 'No'} />
                  </div>
                </div>

                {/* Payment proof */}
                {selected.paymentProofPath && (
                  <div className="bg-gray-50 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold text-gray-800">Payment Proof</h3>
                      <button
                        onClick={() => setShowProof((p) => !p)}
                        className="flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700"
                      >
                        <ImageIcon className="w-4 h-4" />
                        {showProof ? 'Hide' : 'View'}
                      </button>
                    </div>
                    <p className="text-xs text-gray-500 font-mono">{selected.paymentProofPath}</p>
                    {showProof && (
                      <div className="mt-3 bg-white rounded-lg p-2 border">
                        <img
                          src={`/api/uploads/${selected.registrationId}`}
                          alt="Payment proof"
                          className="w-full rounded"
                          onError={(e) => { (e.currentTarget as HTMLImageElement).alt = 'Image not available' }}
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Admin notes */}
                {selected.adminNotes && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                    <h3 className="font-semibold text-gray-800 mb-2">Admin Notes</h3>
                    <p className="text-sm text-gray-700">{selected.adminNotes}</p>
                  </div>
                )}

                {/* Verification actions */}
                {selected.status === 'pending_verification' && (
                  <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4">
                    <h3 className="font-semibold text-gray-800 mb-3">Verification Actions</h3>
                    <textarea
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      placeholder="Optional admin notes (reason for rejection, remarks, etc.)"
                      rows={2}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg mb-3 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                    <div className="flex gap-3">
                      <button
                        onClick={() => handleUpdateStatus(selected.registrationId, 'confirmed')}
                        disabled={updating}
                        className="flex-1 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors disabled:opacity-50"
                      >
                        {updating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
                        Approve
                      </button>
                      <button
                        onClick={() => handleUpdateStatus(selected.registrationId, 'rejected')}
                        disabled={updating}
                        className="flex-1 flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors disabled:opacity-50"
                      >
                        {updating ? <Loader2 className="w-5 h-5 animate-spin" /> : <X className="w-5 h-5" />}
                        Reject
                      </button>
                    </div>
                  </div>
                )}

                {/* Danger zone — delete */}
                <div className="border border-red-200 rounded-xl p-4">
                  <h3 className="font-semibold text-red-700 mb-2">Danger Zone</h3>
                  <button
                    onClick={() => handleDelete(selected.registrationId)}
                    className="flex items-center gap-2 text-sm text-red-600 hover:text-red-700 font-medium"
                  >
                    <XCircle className="w-4 h-4" />
                    Delete Registration
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
