import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import DashboardLayout from '../../components/layout/DashboardLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import { useAuth } from '../../auth/useAuth.js'
import { listVerificationDocuments, listSkillGapRequests } from '../../api/admin.js'
import { listApplications } from '../../api/applications.js'

/* -- lightweight line icons, no extra dependency -- */
const iconProps = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
}

const ShieldIcon = () => (
  <svg {...iconProps}>
    <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
    <path d="M9 12l2 2 4-4" />
  </svg>
)
const ClipboardIcon = () => (
  <svg {...iconProps}>
    <rect x="6" y="4" width="12" height="17" rx="2" />
    <path d="M9 4V3a1 1 0 011-1h4a1 1 0 011 1v1" />
    <path d="M9 11h6M9 15h6" />
  </svg>
)
const HandshakeIcon = () => (
  <svg {...iconProps}>
    <path d="M3 11l4-4 4 3 2-2 4 4" />
    <path d="M7 10l4 4M21 11l-4 4-3-3" />
    <path d="M9 14l2 2a2 2 0 002.8 0l3.7-3.7" />
  </svg>
)
const UserPlusIcon = () => (
  <svg {...iconProps}>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
    <path d="M18 8v6M15 11h6" />
  </svg>
)
const UsersIcon = () => (
  <svg {...iconProps}>
    <circle cx="8" cy="9" r="3.5" />
    <path d="M2 20c0-3 2.7-5.5 6-5.5s6 2.5 6 5.5" />
    <path d="M15 5.5c1.7.3 3 1.9 3 3.5s-1.3 3.2-3 3.5" />
    <path d="M14.5 14.5c2.5.4 4.5 2.6 4.5 5.5" />
  </svg>
)
const ArrowIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
)

function useCount(queryKey, queryFn, select) {
  const q = useQuery({ queryKey, queryFn })
  if (q.isLoading || q.isError) return null
  return select ? select(q.data) : q.data?.length ?? null
}

export default function AdminDashboard() {
  const { profile } = useAuth()

  const kycCount = useCount(['admin', 'verification-documents'], listVerificationDocuments)
  const applicationsCount = useCount(
    ['admin', 'applications', 'pending'],
    () => listApplications('pending'),
  )
  const mentorRequestsCount = useCount(
    ['admin', 'skill-gaps', 'open'],
    () => listSkillGapRequests({ status: 'open' }),
  )

  const LINKS = [
    {
      to: '/admin/kyc',
      title: 'KYC queue',
      desc: 'Approve or reject verification documents.',
      icon: ShieldIcon,
      count: kycCount,
      countLabel: 'pending',
    },
    {
      to: '/admin/applications',
      title: 'Applications',
      desc: 'Decide program applications by cohort.',
      icon: ClipboardIcon,
      count: applicationsCount,
      countLabel: 'pending',
    },
    {
      to: '/admin/mentor-requests',
      title: 'Mentor requests',
      desc: 'Manually pair verified mentors with open founder requests.',
      icon: HandshakeIcon,
      count: mentorRequestsCount,
      countLabel: 'open',
    },
    {
      to: '/admin/onboard-mentor',
      title: 'Onboard mentor',
      desc: 'Create a mentor account with skills and photo.',
      icon: UserPlusIcon,
    },
    {
      to: '/admin/users',
      title: 'Users',
      desc: 'Directory, profile overview, and execution-score recalculation.',
      icon: UsersIcon,
    },
  ]

  const urgentTotal = [kycCount, applicationsCount, mentorRequestsCount]
    .filter((n) => typeof n === 'number')
    .reduce((a, b) => a + b, 0)

  return (
    <DashboardLayout>
      <div className="flex items-start justify-between gap-4 mb-8 flex-wrap">
        <div>
          <p className="eyebrow mb-2">Admin</p>
          <h1 className="font-display text-3xl">
            Welcome{profile?.name ? `, ${profile.name.split(' ')[0]}` : ''}
          </h1>
        </div>
        {urgentTotal > 0 && (
          <div className="flex items-center gap-2 border border-accent/30 bg-accent/10 rounded-full pl-3 pr-4 py-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-accent" />
            <p className="text-xs text-text">
              <span className="font-display text-accent">{urgentTotal}</span> item
              {urgentTotal === 1 ? '' : 's'} need attention
            </p>
          </div>
        )}
      </div>

      <div className="grid sm:grid-cols-2 gap-5">
        {LINKS.map((l) => {
          const Icon = l.icon
          return (
            <Link key={l.to} to={l.to} className="group">
              <Card className="p-6 h-full transition duration-200 group-hover:border-accent/50 group-hover:-translate-y-0.5 group-hover:shadow-[0_8px_24px_-12px_rgba(0,0,0,0.25)]">
                <div className="flex items-start justify-between mb-5">
                  <div className="w-10 h-10 rounded-lg bg-accent/10 text-accent flex items-center justify-center transition group-hover:bg-accent/20">
                    <Icon />
                  </div>
                  {typeof l.count === 'number' && l.count > 0 && (
                    <span className="inline-flex items-center gap-1.5 border border-accent/30 bg-accent/10 text-accent rounded-full px-2.5 py-1 text-[0.65rem] uppercase tracking-widest font-mono">
                      {l.count} {l.countLabel}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 mb-2">
                  <p className="font-display text-lg">{l.title}</p>
                  <span className="text-muted transition-transform duration-200 group-hover:translate-x-1 group-hover:text-accent">
                    <ArrowIcon />
                  </span>
                </div>
                <p className="text-sm text-muted leading-relaxed">{l.desc}</p>
              </Card>
            </Link>
          )
        })}
      </div>
    </DashboardLayout>
  )
}
