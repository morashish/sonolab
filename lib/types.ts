// ─── Enums ────────────────────────────────────────────────────────────────────

export type SexType = 'male' | 'female' | 'other'

export type RegistrationStatus =
  | 'pending_payment'
  | 'pending_verification'
  | 'confirmed'
  | 'rejected'

// ─── Database row (snake_case mirrors Postgres columns) ───────────────────────

export interface RegistrationRow {
  id: number
  registration_id: string
  full_name: string
  email: string
  mobile: string
  age: number
  sex: SexType
  address: string
  organisation: string
  designation: string
  mci_registration_number: string | null
  state: string | null
  hotel_stay: boolean
  transaction_id: string | null
  payment_proof_path: string | null
  payment_proof_data: Buffer | null
  payment_proof_mime_type: string | null
  payment_submitted_at: string | null
  admin_notes: string | null
  reviewed_by: string | null
  reviewed_at: string | null
  status: RegistrationStatus
  created_at: string
  updated_at: string
}

// ─── API-facing shape (camelCase for the frontend) ────────────────────────────

export interface Registration {
  registrationId: string
  formData: {
    name: string
    email: string
    mobile: string
    age: string
    sex: string
    address: string
    organisation: string
    designation: string
    mciRegNo: string | null
    state: string | null
    hotelStay: string
  }
  status: RegistrationStatus
  submittedAt: string
  updatedAt: string
  transactionId: string | null
  paymentProofPath: string | null
  paymentSubmittedAt: string | null
  adminNotes: string | null
}

// ─── Request bodies ───────────────────────────────────────────────────────────

export interface RegistrationFormData {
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

export interface UpdateStatusBody {
  registrationId: string
  status: 'confirmed' | 'rejected'
  adminNotes?: string
}

// ─── API responses ────────────────────────────────────────────────────────────

export interface ApiSuccess<T = unknown> {
  success: true
  data?: T
  message?: string
}

export interface ApiError {
  success: false
  error: string
  details?: Record<string, string>
}

export type ApiResponse<T = unknown> = ApiSuccess<T> | ApiError

// ─── Validation ───────────────────────────────────────────────────────────────

export interface ValidationResult {
  valid: boolean
  errors: Record<string, string>
}
