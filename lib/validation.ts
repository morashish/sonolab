import { RegistrationFormData, ValidationResult } from './types'

// Allowed MIME types for payment proof uploads
export const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB

const EMAIL_RE  = /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/
const MOBILE_RE = /^[0-9]{10}$/
const VALID_SEX = ['male', 'female', 'other'] as const

export const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa',
  'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala',
  'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland',
  'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  // Union Territories
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
] as const

/** Strip HTML tags and trim whitespace to prevent XSS in stored values */
export function sanitize(value: string): string {
  return value
    .replace(/<[^>]*>/g, '')   // strip tags
    .replace(/[<>"'`]/g, '')   // strip dangerous chars
    .trim()
}

/** Validate the main registration form fields */
export function validateRegistration(raw: Partial<RegistrationFormData>): ValidationResult {
  const errors: Record<string, string> = {}

  const name = sanitize(raw.name ?? '')
  if (!name)                 errors.name = 'Full name is required.'
  else if (name.length < 2)  errors.name = 'Full name must be at least 2 characters.'
  else if (name.length > 255) errors.name = 'Full name must be at most 255 characters.'

  const email = sanitize(raw.email ?? '').toLowerCase()
  if (!email)                  errors.email = 'Email is required.'
  else if (!EMAIL_RE.test(email)) errors.email = 'Please enter a valid email address.'

  const mobile = sanitize(raw.mobile ?? '')
  if (!mobile)                   errors.mobile = 'Mobile number is required.'
  else if (!MOBILE_RE.test(mobile)) errors.mobile = 'Mobile number must be exactly 10 digits.'

  const ageStr = sanitize(raw.age ?? '')
  const age = parseInt(ageStr, 10)
  if (!ageStr)           errors.age = 'Age is required.'
  else if (isNaN(age))   errors.age = 'Age must be a number.'
  else if (age < 18)     errors.age = 'Minimum age is 18.'
  else if (age > 100)    errors.age = 'Maximum age is 100.'

  const sex = sanitize(raw.sex ?? '')
  if (!sex) errors.sex = 'Please select a sex.'
  else if (!(VALID_SEX as readonly string[]).includes(sex))
    errors.sex = 'Invalid sex value.'

  const address = sanitize(raw.address ?? '')
  if (!address)                   errors.address = 'Address is required.'
  else if (address.length < 5)    errors.address = 'Address must be at least 5 characters.'

  const organisation = sanitize(raw.organisation ?? '')
  if (!organisation) errors.organisation = 'Organisation is required.'
  else if (organisation.length > 255) errors.organisation = 'Organisation must be at most 255 characters.'

  const designation = sanitize(raw.designation ?? '')
  if (!designation) errors.designation = 'Designation is required.'
  else if (designation.length > 255) errors.designation = 'Designation must be at most 255 characters.'

  const mciRegNo = sanitize(raw.mciRegNo ?? '')
  if (!mciRegNo) errors.mciRegNo = 'MCI registration number is required.'
  else if (mciRegNo.length > 100) errors.mciRegNo = 'MCI registration number must be at most 100 characters.'

  const state = sanitize(raw.state ?? '')
  if (!state) errors.state = 'Please select a state.'
  else if (!(INDIAN_STATES as readonly string[]).includes(state))
    errors.state = 'Invalid state.'

  const hotelStay = sanitize(raw.hotelStay ?? '')
  if (!['yes', 'no'].includes(hotelStay))
    errors.hotelStay = 'Hotel stay must be yes or no.'

  return { valid: Object.keys(errors).length === 0, errors }
}

/** Validate payment submission fields */
export function validatePayment(
  registrationId: string,
  transactionId: string,
  file: File | null
): ValidationResult {
  const errors: Record<string, string> = {}

  if (!registrationId?.trim()) errors.registrationId = 'Registration ID is required.'

  const tid = sanitize(transactionId ?? '')
  if (!tid)              errors.transactionId = 'Transaction ID / UTR number is required.'
  else if (tid.length > 255) errors.transactionId = 'Transaction ID is too long.'

  if (!file) {
    errors.paymentProof = 'Payment proof file is required.'
  } else {
    if (!ALLOWED_MIME_TYPES.includes(file.type))
      errors.paymentProof = 'Only JPG, PNG, WEBP, GIF, or PDF files are allowed.'
    if (file.size > MAX_FILE_SIZE_BYTES)
      errors.paymentProof = 'File size must be under 5 MB.'
  }

  return { valid: Object.keys(errors).length === 0, errors }
}
