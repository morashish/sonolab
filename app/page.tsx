import ConferenceHeader from '@/components/ConferenceHeader'
import RegistrationForm from '@/components/RegistrationForm'

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <ConferenceHeader />
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Conference Registration
          </h1>
          <p className="text-lg text-gray-600">
            Register for the Sono Cath Lab Workshop 2026
          </p>
        </div>
        <RegistrationForm />
      </div>
    </main>
  )
}
