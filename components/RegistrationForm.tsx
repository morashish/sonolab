'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, Loader2 } from 'lucide-react'

interface FormFields {
  name: string
  email: string
  mobile: string
  age: string
  sex: string
  address: string
  organisation: string
  designation: string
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
  hotelStay: 'no',
}

// CHANGE THIS TO FALSE IF YOU WANT TO OPEN REGISTRATION AGAIN
const REGISTRATION_CLOSED = true

export default function RegistrationForm() {
  const router = useRouter()

  const [form, setForm] = useState<FormFields>(EMPTY)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [apiError, setApiError] = useState('')
  const [loading, setLoading] = useState(false)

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

    if (REGISTRATION_CLOSED) {
      return
    }

    setApiError('')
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

      router.push('/payment')
    } catch {
      setApiError(
        'Network error. Please check your connection and try again.'
      )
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
    `input-field ${
      errors[id] ? 'border-red-400 focus:ring-red-400' : ''
    }`

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-xl p-8">
      <h2 className="text-3xl font-bold text-gray-900 mb-6 text-center">
        Registration Form
      </h2>

      {REGISTRATION_CLOSED && (
        <div className="mb-6 rounded-xl border border-red-300 bg-red-50 p-4">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0" />
            <div>
              <h3 className="font-bold text-red-700">
                Registration Closed
              </h3>
              <p className="text-red-600 text-sm">
                All 20 seats have been filled. Registration is no longer available.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
        <p className="text-sm text-red-700">
          <span className="font-bold">Conference Fee:</span> ₹10,000 + 18% GST =
          <span className="font-bold"> ₹11,800</span>
        </p>
      </div>

      {apiError && (
        <div className="bg-red-50 border border-red-300 rounded-lg p-4 mb-6 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
          <p className="text-sm text-red-700">{apiError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6" noValidate>

        {/* ALL YOUR EXISTING FIELDS REMAIN THE SAME */}

        {/* Full Name */}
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

        {/* Keep all remaining fields exactly as they are */}

        <button
          type="submit"
          disabled={REGISTRATION_CLOSED || loading}
          className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed text-lg flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Processing...
            </>
          ) : REGISTRATION_CLOSED ? (
            'SEATS FULL'
          ) : (
            'Proceed to Payment'
          )}
        </button>

        <p className="text-xs text-gray-500 text-center">
          By clicking "Proceed to Payment" you agree to our terms and conditions.
        </p>
      </form>
    </div>
  )
}
