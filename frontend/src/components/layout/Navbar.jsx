import { Link, useNavigate } from 'react-router-dom'
import ThemeToggle from './ThemeToggle.jsx'
import NotificationBell from '../notifications/NotificationBell.jsx'
import { useAuth } from '../../auth/useAuth.js'
import Avatar from '../ui/Avatar.jsx'

export default function Navbar() {
  const { session, profile, signOut } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await signOut()
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/90 backdrop-blur">
      <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-4">
        <Link to="/" className="eyebrow text-text hover:text-accent transition">
          Startup Incubator
        </Link>

        {!session && (
          <nav className="hidden md:flex items-center gap-6">
            <a href="/#how-it-works" className="text-sm text-muted hover:text-text transition">
              How it works
            </a>
            <a href="/#features" className="text-sm text-muted hover:text-text transition">
              Features
            </a>
            <a href="/#who-its-for" className="text-sm text-muted hover:text-text transition">
              Who it's for
            </a>
            <a href="/#about" className="text-sm text-muted hover:text-text transition">
              About us
            </a>
          </nav>
        )}

        <div className="flex items-center gap-3">
          {session && <NotificationBell />}
          {session && profile && (
            <Link
            to="/profile"
            className="hidden sm:flex flex-row items-center gap-2 text-sm text-muted hover:text-text transition">
              <Avatar src={profile.photo_url} name={profile.name} size="sm" />
              <span className="hidden md:inline">{profile.name}</span>
              </Link>
            )}
          <ThemeToggle />
          {session ? (
            <button
              onClick={handleLogout}
              className="text-xs uppercase tracking-widest text-muted hover:text-text transition ml-1 focus-ring rounded"
            >
              Log out
            </button>
          ) : (
            <Link
              to="/login"
              className="text-xs uppercase tracking-widest text-muted hover:text-text transition ml-1"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}