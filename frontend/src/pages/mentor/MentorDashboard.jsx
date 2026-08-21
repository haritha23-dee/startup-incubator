import DashboardLayout from '../../components/layout/DashboardLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import { useAuth } from '../../auth/useAuth.js'
import { Link } from 'react-router-dom'
import { LinkIcon, NoteIcon, CompassIcon } from '../../components/ui/Icon.jsx'

const ArrowIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
)

const LINKS = [
  {
    to: '/mentor/founders',
    icon: LinkIcon,
    title: 'Assigned founders',
    desc: "See the founders you've been matched with for skill-gap mentorship.",
    cta: 'View assigned founders',
  },
  {
    to: '/mentor/session-outcomes',
    icon: NoteIcon,
    title: 'Session outcomes',
    desc: 'Log notes, action items, and ratings after a completed session.',
    cta: 'Submit an outcome',
  },
  {
    to: '/mentor/ideas',
    icon: CompassIcon,
    title: 'Browse ideas',
    desc: 'See founder pitches, request access to the NDA summary and full deck.',
    cta: 'Browse ideas',
  },
]

export default function MentorDashboard() {
  const { profile } = useAuth()

  return (
    <DashboardLayout>
      <p className="eyebrow mb-2">Mentor</p>
      <h1 className="font-display text-3xl mb-8">
        Welcome{profile?.name ? `, ${profile.name.split(' ')[0]}` : ''}
      </h1>

      <div className="grid md:grid-cols-2 gap-6">
        {LINKS.map((l) => {
          const Icon = l.icon
          return (
            <Link key={l.to} to={l.to} className="group">
              <Card className="p-6 h-full transition duration-200 group-hover:border-accent/50 group-hover:-translate-y-0.5">
                <div className="w-10 h-10 rounded-lg bg-accent/10 text-accent flex items-center justify-center mb-5">
                  <Icon />
                </div>
                <p className="font-display text-lg mb-2">{l.title}</p>
                <p className="text-sm text-muted mb-5">{l.desc}</p>
                <span className="inline-flex items-center gap-1.5 text-sm text-accent">
                  {l.cta}
                  <span className="transition-transform duration-200 group-hover:translate-x-1">
                    <ArrowIcon />
                  </span>
                </span>
              </Card>
            </Link>
          )
        })}
      </div>
    </DashboardLayout>
  )
}
