import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import DashboardLayout from '../../components/layout/DashboardLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import StatCard from '../../components/ui/StatCard.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import { CompassIcon, LinkIcon } from '../../components/ui/Icon.jsx'
import { useAuth } from '../../auth/useAuth.js'
import { listIdeas } from '../../api/ideas.js'
import { myConnections } from '../../api/connections.js'

export default function InvestorDashboard() {
  const { profile } = useAuth()
  const ideasQ = useQuery({ queryKey: ['ideas', 'all'], queryFn: listIdeas })
  const connectionsQ = useQuery({ queryKey: ['connections', 'mine'], queryFn: myConnections })

  const accepted = (connectionsQ.data || []).filter((c) => c.status === 'accepted').length

  return (
    <DashboardLayout>
      <p className="eyebrow mb-2">Investor</p>
      <h1 className="font-display text-3xl mb-8">
        Welcome{profile?.name ? `, ${profile.name.split(' ')[0]}` : ''}
      </h1>

      <div className="grid grid-cols-2 gap-4 mb-10 max-w-md">
        <StatCard icon={CompassIcon} label="Ideas live" value={ideasQ.data?.length ?? '—'} />
        <StatCard icon={LinkIcon} label="Accepted connections" value={connectionsQ.isLoading ? '—' : accepted} />
      </div>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <p className="eyebrow">Latest teasers</p>
          <Link to="/investor/ideas" className="text-xs text-accent hover:underline">
            Browse all
          </Link>
        </div>
        {ideasQ.isLoading ? (
          <Spinner />
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {(ideasQ.data || []).slice(0, 4).map((idea) => (
              <div key={idea.id} className="border border-border rounded-lg p-4">
                <p className="font-medium text-sm">{idea.title}</p>
                <p className="text-xs text-muted mt-1 line-clamp-2">{idea.teaser_text}</p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </DashboardLayout>
  )
}
