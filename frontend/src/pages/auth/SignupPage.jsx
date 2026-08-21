import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../../components/layout/AuthLayout.jsx'
import Input from '../../components/ui/Input.jsx'
import Select from '../../components/ui/Select.jsx'
import Button from '../../components/ui/Button.jsx'
import Alert from '../../components/ui/Alert.jsx'
import { supabase } from '../../auth/supabaseClient.js'

export default function SignupPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'founder', linkedin_url:'' })
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const { error: signUpError } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        data: { name: form.name, role: form.role, linkedin_url: form.linkedin_url },
      },
    })

    setLoading(false)
    if (signUpError) {
      setError(signUpError.message)
      return
    }

    navigate('/verify-otp', { state: { email: form.email, role: form.role, linkedin_url: form.linkedin_url } })
  }

  async function handleGoogle() {
    setError('')
    setGoogleLoading(true)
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
      <p className="eyebrow mb-3">Apply / sign up</p>
      <h2 className="font-display text-3xl font-semibold mb-2">Join the program</h2>
      <p className="text-sm text-muted mb-8">
        Already have an account?{' '}
        <Link to="/login" className="text-text underline underline-offset-4 hover:text-accent">
          Sign in
        </Link>
      </p>

      {error && (
        <Alert tone="danger" className="mb-6">
          {error}
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <Input
          label="Full name"
          name="name"
          required
          value={form.name}
          onChange={(e) => update('name', e.target.value)}
        />
        <Input
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          required
          value={form.email}
          onChange={(e) => update('email', e.target.value)}
        />
        <Input
          label="Password"
          type="password"
          name="password"
          autoComplete="new-password"
          minLength={8}
          required
          value={form.password}
          onChange={(e) => update('password', e.target.value)}
        />
        <Select
          label="I am joining as"
          name="role"
          value={form.role}
          onChange={(e) => update('role', e.target.value)}
        >
          <option value="founder">Founder</option>
          <option value="investor">Investor</option>
          <option value="mentor">Mentor</option>
        </Select>
        {(form.role === 'investor' || form.role === 'mentor') && (
          <Input
            label={form.role === 'investor' ? 'Accrediation LinkedIn / proof link' : 'LinkedIn profile'}
            required
            value={form.linkedin_url}
            onChange={(e) => update('linkedin_url', e.target.value)}
            />
        )}

        <Button type="submit" size="lg" loading={loading} className="w-full mt-2">
          Create account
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
        Continue with Google
      </Button>

      <p className="text-xs text-muted mt-8 leading-relaxed">
        Mentor accounts are onboarded directly by the incubator team and
        arena post self-serve. Every application is reviewed before dashboard
        access is granted.
      </p>
    </AuthLayout>
  )
}
