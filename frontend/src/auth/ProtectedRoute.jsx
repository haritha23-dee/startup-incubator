import { Navigate } from 'react-router-dom'
import { useAuth } from './useAuth.js'
import Spinner from '../components/ui/Spinner.jsx'


export default function ProtectedRoute({ children, allowedRoles, requireVerified = true }) {
  const { session, loading, profile, profileLoading, role, isVerified } = useAuth()

  if (loading || (session && profileLoading && !profile)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner />
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/login" replace />
  }

  if (!profile) {
    return <Navigate to="/login" replace />
  }

  if (requireVerified && role !== 'admin' && !isVerified) {
    return <Navigate to="/pending-verification" replace />
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={`/${role}`} replace />
  }

  return children
}
