'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, Loader2 } from 'lucide-react'
import { useAmount, formatINR } from '@/lib/useAmount'

interface FormFields {
  name: string
  email: string
  mobile: string
  age: string
  sex: string
  address: string
  organisation: string
  designation: string
  mciRegNo: string
  state: string
  hotelStay: string
}

type FieldErrors = Partial<Record<keyof FormFields, string>>

const EMPTY: FormFields = {
  name: '',
  email: '',
  mobile: '',
  age: '',
  sex: '',
  address: '',
  organisation: '',
  designation: '',
  mciRegNo: '',
  state: '',
  hotelStay: 'no',
}

export default function RegistrationForm() {
  const router = useRouter()

  const [form, setForm] = useState<FormFields>(EMPTY)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [apiError, setApiError] = useState('')
  const [loading, setLoading] = useState(false)

  const { amount, loading: amountLoading, error: amountError } = useAmount()

  function handleChange(
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) {
    const { name, value } = e.target

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }))

    if (errors[name as keyof FormFields]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[name as keyof FormFields]
        return next
      })
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setApiError('')

    if (!amount) {
      setApiError('Registration fee could not be loaded. Please refresh the page.')
      return
    }

    setLoading(true)

    try {
      const res = await fetch('/api/submit-registration', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(form),
      })

      const data = await res.json()

      if (!data.success) {
        if (data.details) {
          setErrors(data.details as FieldErrors)
        } else {
          setApiError(data.error || 'Submission failed. Please try again.')
        }

        setLoading(false)
        return
      }

      sessionStorage.setItem('registrationId', data.registrationId)
      sessionStorage.setItem('formData', JSON.stringify(form))
      sessionStorage.setItem('amountData', JSON.stringify(amount))

      router.push('/payment')
    } catch {
      setApiError('Network error. Please check your connection and try again.')
      setLoading(false)
    }
  }

  function field(
    id: keyof FormFields,
    label: string,
    element: React.ReactNode
  ) {
    return (
      <div>
        <label htmlFor={id} className="label-field">
          {label}
        </label>

        {element}

        {errors[id] && (
          <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
            <AlertCircle className="w-3 h-3 flex-shrink-0" />
            {errors[id]}
          </p>
        )}
      </div>
    )
  }

  const inputCls = (id: keyof FormFields) =>
    `input-field ${errors[id] ? 'border-red-400 focus:ring-red-400' : ''}`

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-xl p-8">
      <h2 className="text-3xl font-bold text-gray-900 mb-6 text-center">
        Registration Form
      </h2>

      <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />

        <p className="text-sm text-red-700">
          <span className="font-bold">Conference Fee:</span>{' '}
          {amountLoading ? (
            'Loading fee…'
          ) : amount ? (
            <>
              {formatINR(amount.baseAmount)} + {Math.round(amount.gstRate * 100)}% GST ={' '}
              <span className="font-bold">
                {formatINR(amount.totalAmount)}/-
              </span>
            </>
          ) : (
            amountError || 'Unable to load fee.'
          )}
        </p>
      </div>

      {apiError && (
        <div className="bg-red-50 border border-red-300 rounded-lg p-4 mb-6 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
          <p className="text-sm text-red-700">{apiError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        {field(
          'name',
          'Full Name *',
          <input
            id="name"
            name="name"
            type="text"
            required
            value={form.name}
            onChange={handleChange}
            className={inputCls('name')}
            placeholder="Enter your full name"
          />
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {field(
            'email',
            'Email *',
            <input
              id="email"
              name="email"
              type="email"
              required
              value={form.email}
              onChange={handleChange}
              className={inputCls('email')}
              placeholder="your@email.com"
            />
          )}

          {field(
            'mobile',
            'Mobile Number *',
            <input
              id="mobile"
              name="mobile"
              type="tel"
              required
              value={form.mobile}
              onChange={handleChange}
              className={inputCls('mobile')}
              placeholder="10-digit number"
              maxLength={10}
            />
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {field(
            'age',
            'Age *',
            <input
              id="age"
              name="age"
              type="number"
              required
              value={form.age}
              onChange={handleChange}
              className={inputCls('age')}
              placeholder="18 – 100"
              min={18}
              max={100}
            />
          )}

          {field(
            'sex',
            'Sex *',
            <select
              id="sex"
              name="sex"
              required
              value={form.sex}
              onChange={handleChange}
              className={inputCls('sex')}
            >
              <option value="">Select</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          )}
        </div>

        {field(
          'address',
          'Address *',
          <textarea
            id="address"
            name="address"
            required
            value={form.address}
            onChange={handleChange}
            className={inputCls('address')}
            rows={3}
            placeholder="Enter your complete address"
          />
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {field(
            'organisation',
            'Organisation *',
            <input
              id="organisation"
              name="organisation"
              type="text"
              required
              value={form.organisation}
              onChange={handleChange}
              className={inputCls('organisation')}
              placeholder="Hospital / Institution name"
            />
          )}

          {field(
            'designation',
            'Designation *',
            <input
              id="designation"
              name="designation"
              type="text"
              required
              value={form.designation}
              onChange={handleChange}
              className={inputCls('designation')}
              placeholder="Your designation"
            />
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {field(
            'mciRegNo',
            'MCI Registration Number *',
            <input
              id="mciRegNo"
              name="mciRegNo"
              type="text"
              required
              value={form.mciRegNo}
              onChange={handleChange}
              className={inputCls('mciRegNo')}
              placeholder="Your MCI registration number"
            />
          )}

          {field(
            'state',
            'State *',
            <input
              id="state"
              name="state"
              type="text"
              required
              value={form.state}
              onChange={handleChange}
              className={inputCls('state')}
              placeholder="Your state"
            />
          )}
        </div>

        <div className="bg-gray-50 p-4 rounded-lg">
          <p className="text-sm font-medium text-gray-900 mb-3">
            Do you require Hotel Stay?{' '}
            <span className="font-normal text-gray-500">
              (Event organiser will contact you)
            </span>
          </p>

          <div className="flex gap-6">
            {['yes', 'no'].map((val) => (
              <label
                key={val}
                className="flex items-center gap-2 cursor-pointer"
              >
                <input
                  type="radio"
                  name="hotelStay"
                  value={val}
                  checked={form.hotelStay === val}
                  onChange={handleChange}
                  className="w-4 h-4 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-gray-700 capitalize">{val}</span>
              </label>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed text-lg flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Processing…
            </>
          ) : (
            'Proceed to Payment'
          )}
        </button>

        <p className="text-xs text-gray-500 text-center">
          By clicking "Proceed to Payment" you agree to our terms and
          conditions.
        </p>
      </form>
    </div>
  )
}