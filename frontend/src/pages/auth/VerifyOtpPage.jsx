import { useState } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import AuthLayout from '../../components/layout/AuthLayout.jsx'
import Input from '../../components/ui/Input.jsx'
import Button from '../../components/ui/Button.jsx'
import Alert from '../../components/ui/Alert.jsx'
import { supabase } from '../../auth/supabaseClient.js'
import { submitVerificationDocument} from '../../api/verification.js'

export default function VerifyOtpPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const [email, setEmail] = useState(location.state?.email || '')
  const [token, setToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  async function handleVerify(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error: verifyError } = await supabase.auth.verifyOtp({
      email,
      token,
      type: 'signup',
    })
    setLoading(false)
    if (verifyError) {
      setError(verifyError.message)
      return
    }
    const {role, linkedin_url} = location.state || {}
    if (linkedin_url){
      await submitVerificationDocument({
        doc_type: role === 'investor' ? 'accreditation_proof' : 'linkedin',
        linkedin_url,
      }).catch((err) => console.error('submitVerificationDocument failed:', err)) // best-effort,=; PendingVerificationPage lets them retry
    }
    navigate('/', { replace: true })
  }

  async function handleResend() {
    setError('')
    setInfo('')
    setResending(true)
    const { error: resendError } = await supabase.auth.resend({
      type: 'signup',
      email,
    })
    setResending(false)
    if (resendError) {
      setError(resendError.message)
    } else {
      setInfo('A new code has been sent to your inbox.')
    }
  }

  return (
    <AuthLayout>
      <p className="eyebrow mb-3">Verify email</p>
      <h2 className="font-display text-3xl font-semibold mb-2">Check your inbox</h2>
      <p className="text-sm text-muted mb-8">
        Enter the 6-digit code we sent to your email to confirm your account.
      </p>

      {error && (
        <Alert tone="danger" className="mb-6">
          {error}
        </Alert>
      )}
      {info && (
        <Alert tone="success" className="mb-6">
          {info}
        </Alert>
      )}

      <form onSubmit={handleVerify} className="flex flex-col gap-5">
        <Input
          label="Email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Input
          label="Verification code"
          name="token"
          inputMode="numeric"
          placeholder="123456"
          required
          value={token}
          onChange={(e) => setToken(e.target.value)}
        />
        <Button type="submit" size="lg" loading={loading} className="w-full mt-2">
          Verify and continue
        </Button>
      </form>

      <button
        onClick={handleResend}
        disabled={resending}
        className="text-xs uppercase tracking-widest text-muted hover:text-text transition mt-6 disabled:opacity-50"
      >
        {resending ? 'Sending…' : 'Resend code'}
      </button>

      <p className="text-sm text-muted mt-8">
        Wrong account?{' '}
        <Link to="/signup" className="text-text underline underline-offset-4 hover:text-accent">
          Start over
        </Link>
      </p>
    </AuthLayout>
  )
}
