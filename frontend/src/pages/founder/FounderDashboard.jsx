import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import DashboardLayout from '../../components/layout/DashboardLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import StatCard from '../../components/ui/StatCard.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import { TargetIcon, LightbulbIcon, LinkIcon, ClipboardIcon } from '../../components/ui/Icon.jsx'
import { useAuth } from '../../auth/useAuth.js'
import { myIdeas } from '../../api/ideas.js'
import { myConnections } from '../../api/connections.js'
import { myApplications } from '../../api/applications.js'

export default function FounderDashboard() {
  const { profile } = useAuth()

  const ideasQ = useQuery({ queryKey: ['ideas', 'mine'], queryFn: myIdeas })
  const connectionsQ = useQuery({ queryKey: ['connections', 'mine'], queryFn: myConnections })
  const applicationsQ = useQuery({ queryKey: ['applications', 'mine'], queryFn: myApplications })

  const pendingConnections = (connectionsQ.data || []).filter((c) => c.status === 'pending').length

  const stats = [
    { label: 'Execution score', value: profile?.execution_score != null ? `${profile.execution_score}/100` : '—', icon: TargetIcon },
    { label: 'Ideas posted', value: ideasQ.data?.length ?? '—', icon: LightbulbIcon },
    { label: 'Pending connections', value: connectionsQ.isLoading ? '—' : pendingConnections, icon: LinkIcon },
    { label: 'Applications', value: applicationsQ.data?.length ?? '—', icon: ClipboardIcon },
  ]

  return (
    <DashboardLayout>
      <p className="eyebrow mb-2">Founder</p>
      <h1 className="font-display text-3xl mb-8">
        Welcome{profile?.name ? `, ${profile.name.split(' ')[0]}` : ''}
      </h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {stats.map((s) => (
          <StatCard key={s.label} icon={s.icon} label={s.label} value={s.value} />
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <p className="eyebrow">Your idea</p>
            <Link to="/founder/idea" className="text-xs text-accent hover:underline">
              Manage
            </Link>
          </div>
          {ideasQ.isLoading ? (
            <Spinner />
          ) : ideasQ.data?.length ? (
            <div className="flex flex-col gap-3">
              {ideasQ.data.slice(0, 3).map((idea) => (
                <div key={idea.id} className="border border-border rounded-lg p-4">
                  <p className="font-medium text-sm">{idea.title}</p>
                  <p className="text-xs text-muted mt-1 line-clamp-2">{idea.teaser_text}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">
              You haven&apos;t posted an idea yet.{' '}
              <Link to="/founder/idea" className="text-accent hover:underline">
                Post one now
              </Link>
              .
            </p>
          )}
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <p className="eyebrow">Connection requests</p>
            <Link to="/founder/connections" className="text-xs text-accent hover:underline">
              View all
            </Link>
          </div>
          {connectionsQ.isLoading ? (
            <Spinner />
          ) : connectionsQ.data?.length ? (
            <div className="flex flex-col gap-3">
              {connectionsQ.data.slice(0, 3).map((c) => (
                <div key={c.id} className="flex items-center justify-between border border-border rounded-lg p-4">
                  <p className="text-sm">Investor request</p>
                  <Badge tone={c.status === 'pending' ? 'accent' : c.status === 'accepted' ? 'success' : 'neutral'}>
                    {c.status}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">No connection requests yet.</p>
          )}
        </Card>
      </div>
    </DashboardLayout>
  )
}
