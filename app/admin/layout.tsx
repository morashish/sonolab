'use client'

import { usePathname } from 'next/navigation'
import { LogOut } from 'lucide-react'

/**
 * Wraps the admin pages to add a small floating Logout button without
 * modifying the existing dashboard (app/admin/page.tsx).
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  async function handleLogout() {
    await fetch('/api/admin/logout', { method: 'POST' }).catch(() => {})
    window.location.href = '/admin/login'
  }

  return (
    <>
      {children}
      {pathname !== '/admin/login' && (
        <button
          onClick={handleLogout}
          className="fixed bottom-4 right-4 z-40 flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 shadow-md hover:bg-gray-100 text-gray-700 text-sm rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      )}
    </>
  )
}
