import { useEffect, useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import AuthLayout from '../../components/layout/AuthLayout.jsx'
import Input from '../../components/ui/Input.jsx'
import Button from '../../components/ui/Button.jsx'
import Alert from '../../components/ui/Alert.jsx'
import { supabase } from '../../auth/supabaseClient.js'
import { useAuth } from '../../auth/useAuth.js'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { session, profile } = useAuth()

  useEffect(() => {
    if (submitted && session && profile) {
      const redirectTo = location.state?.from || '/'
      navigate(redirectTo, { replace: true })
    }
  }, [submitted, session, profile, location.state, navigate])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    localStorage.setItem('sb-remember-me', rememberMe ? 'true' : 'false')

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    setLoading(false)
    if (signInError) {
      setError(signInError.message)
      return
    }
    setSubmitted(true)
  }

  async function handleGoogle() {
    setError('')
    setGoogleLoading(true)
    
    localStorage.setItem('sb-remember-me', 'true')
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin + '/' },
    })
    if (oauthError) {
      setError(oauthError.message)
      setGoogleLoading(false)
    }
  }

  return (
    <AuthLayout>
      <p className="eyebrow mb-3">Sign in</p>
      <h2 className="font-display text-3xl font-semibold mb-2">Welcome back</h2>
      <p className="text-sm text-muted mb-8">
        Don&apos;t have an account?{' '}
        <Link to="/signup" className="text-text underline underline-offset-4 hover:text-accent">
          Apply / sign up
        </Link>
      </p>

      {error && (
        <Alert tone="danger" className="mb-6">
          {error}
        </Alert>
      )}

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

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="eyebrow">
              Password
            </label>
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="text-[0.65rem] uppercase tracking-widest text-muted hover:text-text transition"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
          <input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-surface-2 border border-border rounded-md px-4 py-3 text-sm text-text placeholder:text-muted focus-ring outline-none"
          />
        </div>

        <div className="flex items-center justify-between -mt-1">
          <label className="flex items-center gap-2 text-sm text-muted cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="rounded border-border focus-ring"
            />
            Remember me
          </label>
          <Link
            to="/forgot-password"
            className="text-sm text-muted hover:text-text underline underline-offset-4 transition"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" size="lg" loading={loading || submitted} className="w-full mt-2">
          Sign in
        </Button>
      </form>

      <div className="flex items-center gap-4 my-6">
        <div className="h-px flex-1 bg-border" />
        <span className="eyebrow">Or</span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <Button
        type="button"
        variant="secondary"
        size="lg"
        className="w-full"
        loading={googleLoading}
        onClick={handleGoogle}
      >
        <svg width="16" height="16" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M23.52 12.27c0-.85-.08-1.66-.22-2.45H12v4.63h6.47a5.53 5.53 0 01-2.4 3.63v3h3.88c2.27-2.09 3.57-5.17 3.57-8.81z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.96-1.07 7.95-2.92l-3.88-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96h-4v3.11A12 12 0 0012 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.27 14.27a7.2 7.2 0 010-4.54v-3.11h-4a12 12 0 000 10.76l4-3.11z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 001.27 6.62l4 3.11C6.22 6.86 8.87 4.75 12 4.75z"
          />
        </svg>
        Continue with Google
      </Button>

      <p className="text-xs text-muted mt-8 leading-relaxed">
        By continuing you agree to the incubator&apos;s program terms. Accounts
        are reviewed before dashboard access is granted.
      </p>
    </AuthLayout>
  )
}
