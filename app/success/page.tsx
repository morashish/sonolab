'use client'

import { CheckCircle, Home, Download, User, Mail, Phone, Building, MapPin, IndianRupee } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useAmount, formatINR } from '@/lib/useAmount'

interface FormData {
  name: string
  email: string
  mobile: string
  age: string
  sex: string
  address: string
  organisation: string
  designation: string
  mciRegNo?: string
  state?: string
  hotelStay: string
}

export default function SuccessPage() {
  const [formData, setFormData] = useState<FormData | null>(null)
  const { amount } = useAmount()

  useEffect(() => {
    // Retrieve form data from sessionStorage
    const storedData = sessionStorage.getItem('formData')
    if (storedData) {
      setFormData(JSON.parse(storedData))
      // Clear sessionStorage after retrieving data
      sessionStorage.removeItem('formData')
      sessionStorage.removeItem('registrationId')
    }
  }, [])

  return (
    <main className="min-h-screen bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center px-4 py-8">
      <div className="max-w-2xl w-full bg-white rounded-2xl shadow-xl p-8">
        <div className="flex justify-center mb-6">
          <div className="bg-green-100 rounded-full p-4">
            <CheckCircle className="w-16 h-16 text-green-600" />
          </div>
        </div>

        <h1 className="text-2xl font-bold text-gray-900 mb-2 text-center">
          Thank you for your interest
        </h1>
        <p className="text-gray-600 text-center mb-6">
          We shall revert back to you shortly. The registration details shall be mailed to your registered email address.
        </p>

        {formData && (
          <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-6 mb-6">
            <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <User className="w-5 h-5 text-blue-600" />
              Your Details
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <User className="w-4 h-4 text-gray-500 mt-0.5" />
                <div>
                  <span className="text-gray-600">Name:</span>
                  <span className="font-medium ml-2">{formData.name}</span>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-gray-500 mt-0.5" />
                <div>
                  <span className="text-gray-600">Email:</span>
                  <span className="font-medium ml-2">{formData.email}</span>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-gray-500 mt-0.5" />
                <div>
                  <span className="text-gray-600">Mobile:</span>
                  <span className="font-medium ml-2">{formData.mobile}</span>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <IndianRupee className="w-4 h-4 text-gray-500 mt-0.5" />
                <div>
                  <span className="text-gray-600">Amount:</span>
                  <span className="font-medium ml-2 text-green-600">{amount ? formatINR(amount.totalAmount) : '…'} (Verification Pending)</span>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Building className="w-4 h-4 text-gray-500 mt-0.5" />
                <div>
                  <span className="text-gray-600">Organisation:</span>
                  <span className="font-medium ml-2">{formData.organisation}</span>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-gray-500 mt-0.5" />
                <div>
                  <span className="text-gray-600">Address:</span>
                  <span className="font-medium ml-2">{formData.address}</span>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <User className="w-4 h-4 text-gray-500 mt-0.5" />
                <div>
                  <span className="text-gray-600">MCI Registration Number:</span>
                  <span className="font-medium ml-2">{formData.mciRegNo}</span>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-gray-500 mt-0.5" />
                <div>
                  <span className="text-gray-600">State:</span>
                  <span className="font-medium ml-2">{formData.state}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="bg-gray-50 rounded-lg p-6 mb-6">
          <h2 className="font-semibold text-gray-900 mb-4">Conference Details</h2>
          <div className="space-y-2 text-left text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Event:</span>
              <span className="font-medium">Interventional Nephrology 2027, Sono Cath Lab Workshop</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Date:</span>
              <span className="font-medium">Jan 2 - 3, 2027</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Venue:</span>
              <span className="font-medium">Apollo Hospital, Sarita Vihar, New Delhi</span>
            </div>
          </div>
        </div>

        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6 text-left">
          <p className="text-sm text-yellow-800">
            <strong>Important:</strong> A confirmation email will be sent to your registered email address. 
            Please bring a printed copy or show the email confirmation at the venue.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <Link
            href="/"
            className="flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-200"
          >
            <Home className="w-5 h-5" />
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  )
}
