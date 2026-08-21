import { useAuth } from '../auth/useAuth.js'
import LandingPage from '../pages/shared/LandingPage.jsx'
import RoleRedirect from './RoleRedirect.jsx'
import Spinner from '../components/ui/Spinner.jsx'


export default function HomeRoute() {
  const { session, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner />
      </div>
    )
  }

  return session ? <RoleRedirect /> : <LandingPage />
}
