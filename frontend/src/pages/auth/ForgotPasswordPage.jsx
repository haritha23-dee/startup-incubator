import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../../components/layout/AuthLayout.jsx'
import Input from '../../components/ui/Input.jsx'
import Button from '../../components/ui/Button.jsx'
import Alert from '../../components/ui/Alert.jsx'
import { supabase } from '../../auth/supabaseClient.js'


export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email)

    setLoading(false)
    if (resetError) {
      setError(resetError.message)
      return
    }
    setSent(true)
  }

  function handleContinue() {
    navigate('/reset-password', { state: { email } })
  }

  return (
    <AuthLayout>
      <p className="eyebrow mb-3">Forgot password</p>
      <h2 className="font-display text-3xl font-semibold mb-2">Reset your password</h2>
      <p className="text-sm text-muted mb-8">
        Remembered it?{' '}
        <Link to="/login" className="text-text underline underline-offset-4 hover:text-accent">
          Sign in
        </Link>
      </p>

      {error && (
        <Alert tone="danger" className="mb-6">
          {error}
        </Alert>
      )}

      {sent ? (
        <>
          <Alert tone="success" className="mb-6">
            If an account exists for {email}, we've sent a 6-digit code to that inbox.
          </Alert>
          <Button size="lg" className="w-full" onClick={handleContinue}>
            Enter code
          </Button>
        </>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <Input
            label="Email"
            type="email"
            name="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Button type="submit" size="lg" loading={loading} className="w-full mt-2">
            Send reset code
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
