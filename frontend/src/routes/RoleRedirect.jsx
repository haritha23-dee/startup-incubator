import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth.js'
import Spinner from '../components/ui/Spinner.jsx'

export default function RoleRedirect() {
  const { session, loading, profile, profileLoading, role, isVerified } = useAuth()

  if (loading || (session && profileLoading && !profile)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner />
      </div>
    )
  }

  if (!session) return <Navigate to="/login" replace />
  if (!profile) return <Navigate to="/login" replace />
  if (role !== 'admin' && !isVerified) return <Navigate to="/pending-verification" replace />

  return <Navigate to={`/${role}`} replace />
}
