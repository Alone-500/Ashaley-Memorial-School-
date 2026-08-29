import { Navigate } from 'react-router-dom'
import { useAuth } from './AuthContext'

/**
 * Wraps admin pages. Redirects to /admin/login if not logged in.
 * Pass allowedRoles=['principal'] to further restrict a page to specific roles —
 * this is a UX convenience only; the real enforcement is the database's RLS
 * policies, so even if someone bypassed this, the data itself stays protected.
 */
export default function ProtectedRoute({ children, allowedRoles }) {
  const { session, profile, loading } = useAuth()

  if (session === undefined || loading) {
    return <p className="p-8 text-lg text-center">Checking your login…</p>
  }

  if (!session) {
    return <Navigate to="/admin/login" replace />
  }

  if (allowedRoles && profile && !allowedRoles.includes(profile.role)) {
    return (
      <div className="p-8 text-center">
        <p className="text-lg font-bold text-violet-deep">
          This section isn't available for your role.
        </p>
      </div>
    )
  }

  return children
}
