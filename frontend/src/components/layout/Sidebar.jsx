import { NavLink } from 'react-router-dom'

const NAV_BY_ROLE = {
  founder: [
    { to: '/founder', label: 'Overview', end: true },
    { to: '/founder/idea', label: 'My idea' },
    { to: '/founder/skill-gaps', label: 'Mentor request' },
    { to: '/founder/my-mentor', label: 'My mentor' },
    { to: '/founder/sessions', label: 'Sessions' },
    { to: '/founder/connections', label: 'Connections' },
    { to: '/founder/applications', label: 'Applications' },
    { to: '/founder/documents', label: 'Documents' },
  ],
  mentor: [
    { to: '/mentor', label: 'Overview', end: true },
    { to: '/mentor/ideas', label: 'Browse ideas' },
    { to: '/mentor/founders', label: 'Assigned founders' },
    { to: '/mentor/session-outcomes', label: 'Session outcomes' },
  ],
  investor: [
    { to: '/investor', label: 'Overview', end: true },
    { to: '/investor/ideas', label: 'Browse ideas' },
    { to: '/investor/interests', label: 'My interests' },
    { to: '/investor/sessions', label: 'Sessions'},
    { to: '/investor/connections', label: 'Connections' },
  ],
  admin: [
    { to: '/admin', label: 'Overview', end: true },
    { to: '/admin/kyc', label: 'KYC queue' },
    { to: '/admin/applications', label: 'Applications' },
    { to: '/admin/mentor-requests', label: 'Mentor requests' },
    { to: '/admin/onboard-mentor', label: 'Onboard mentor' },
    { to: '/admin/users', label: 'Users' },
  ],
}

export default function Sidebar({ role }) {
  const items = NAV_BY_ROLE[role] || []

  return (
    <aside className="w-56 shrink-0 hidden md:block border-r border-border py-8 pr-4">
      <p className="eyebrow px-3 mb-4">{role}</p>
      <nav className="flex flex-col gap-1">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `relative px-3 py-2 rounded-md text-sm transition-all duration-200 ${
                isActive
                  ? 'bg-accent/15 text-accent font-medium translate-x-0.5'
                  : 'text-muted hover:text-text hover:bg-surface-2 hover:translate-x-0.5'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-3 h-4 w-0.5 rounded-full bg-accent" />
                )}
                {item.label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
