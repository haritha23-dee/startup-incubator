import AuthLayout from '../../components/layout/AuthLayout.jsx'
import Button from '../../components/ui/Button.jsx'
import { useAuth } from '../../auth/useAuth.js'
import { useNavigate, Link } from 'react-router-dom'

export default function PendingVerificationPage() {
  const { profile, refreshProfile, signOut } = useAuth()
  const navigate = useNavigate()

  async function handleRefresh() {
    const updated = await refreshProfile()
    if (updated?.verification_status === 'verified') {
      navigate('/', { replace: true })
    }
  }

  async function handleLogout() {
    await signOut()
    navigate('/login')
  }

  return (
    <AuthLayout>
      <p className="eyebrow mb-3">Almost there</p>
      <h2 className="font-display text-3xl font-semibold mb-2">
        Your account is pending verification
      </h2>
      <p className="text-sm text-muted mb-8 leading-relaxed">
        {profile?.name ? `Hi ${profile.name.split(' ')[0]}, thanks` : 'Thanks'} for applying.
        Our admin team is reviewing your account. You&apos;ll get full dashboard
        access as soon as it&apos;s approved — this usually takes 1–2 business
        days. Uploading proof documents speeds this up — an admin reviews
        them directly instead of approving on name/email alone.
      </p>

      <div className="flex flex-col gap-3">
        <Button as={Link} to="/profile" size="lg">
          Submit verification documents
        </Button>
        <Button onClick={handleRefresh} variant="secondary" size="lg">
          Check status
        </Button>
        <Button onClick={handleLogout} variant="ghost" size="lg">
          Log out
        </Button>
      </div>
    </AuthLayout>
  )
}
