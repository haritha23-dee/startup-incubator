import { useState } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import AuthLayout from '../../components/layout/AuthLayout.jsx'
import Input from '../../components/ui/Input.jsx'
import Button from '../../components/ui/Button.jsx'
import Alert from '../../components/ui/Alert.jsx'
import { supabase } from '../../auth/supabaseClient.js'

export default function ResetPasswordOtpPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const [email, setEmail] = useState(location.state?.email || '')
  const [token, setToken] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [verified, setVerified] = useState(false)
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [done, setDone] = useState(false)

  async function handleVerify(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error: verifyError } = await supabase.auth.verifyOtp({
      email,
      token,
      type: 'recovery',
    })
    setLoading(false)
    if (verifyError) {
      setError(verifyError.message)
      return
    }
    setVerified(true)
  }

  async function handleResend() {
    setError('')
    setInfo('')
    setResending(true)
    const { error: resendError } = await supabase.auth.resetPasswordForEmail(email)
    setResending(false)
    if (resendError) {
      setError(resendError.message)
    } else {
      setInfo('A new code has been sent to your inbox.')
    }
  }

  async function handleSetPassword(e) {
    e.preventDefault()
    setError('')

    if (password !== confirmPassword) {
      setError("Passwords don't match.")
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }

    setLoading(true)
    const { error: updateError } = await supabase.auth.updateUser({ password })
    setLoading(false)

    if (updateError) {
      setError(updateError.message)
      return
    }

    setDone(true)
    setTimeout(() => navigate('/login', { replace: true }), 2000)
  }

  return (
    <AuthLayout>
      <p className="eyebrow mb-3">Reset password</p>
      <h2 className="font-display text-3xl font-semibold mb-2">
        {verified ? 'Choose a new password' : 'Enter your code'}
      </h2>
      {!verified && (
        <p className="text-sm text-muted mb-8">
          Enter the 6-digit code we sent to your email to continue.
        </p>
      )}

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

      {done ? (
        <Alert tone="success" className="mb-6">
          Password updated. Redirecting you to sign in…
        </Alert>
      ) : !verified ? (
        <>
          <form onSubmit={handleVerify} className="flex flex-col gap-5">
            <Input
              label="Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Reset code"
              name="token"
              inputMode="numeric"
              placeholder="123456"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
            <Button type="submit" size="lg" loading={loading} className="w-full mt-2">
              Verify code
            </Button>
          </form>

          <button
            onClick={handleResend}
            disabled={resending}
            className="text-xs uppercase tracking-widest text-muted hover:text-text transition mt-6 disabled:opacity-50"
          >
            {resending ? 'Sending…' : 'Resend code'}
          </button>
        </>
      ) : (
        <form onSubmit={handleSetPassword} className="flex flex-col gap-5">
          <Input
            label="New password"
            type="password"
            name="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Input
            label="Confirm new password"
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            minLength={8}
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          <Button type="submit" size="lg" loading={loading} className="w-full mt-2">
            Update password
          </Button>
        </form>
      )}

      {!done && (
        <p className="text-sm text-muted mt-8">
          Wrong account?{' '}
          <Link to="/forgot-password" className="text-text underline underline-offset-4 hover:text-accent">
            Start over
          </Link>
        </p>
      )}
    </AuthLayout>
  )
}
