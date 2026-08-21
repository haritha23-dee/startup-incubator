import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import DashboardLayout from '../../components/layout/DashboardLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { listIdeas } from '../../api/ideas.js'
import { useAuth } from '../../auth/useAuth.js'

export default function BrowseIdeasPage() {
  const { profile } = useAuth()
  const role = profile?.role === 'mentor' ? 'mentor' : 'investor'
  const ideasQ = useQuery({ queryKey: ['ideas', 'all'], queryFn: listIdeas })

  return (
    <DashboardLayout>
      <p className="eyebrow mb-2">{role === 'mentor' ? 'Mentor' : 'Investor'}</p>
      <h1 className="font-display text-3xl mb-2">Browse ideas</h1>
      <p className="text-sm text-muted mb-8 max-w-xl">
        Stage 1 — every founder&apos;s public teaser. Open an idea and request a
        connection to unlock the NDA summary and full pitch deck.
      </p>

      {ideasQ.isLoading ? (
        <Spinner />
      ) : ideasQ.data?.length ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {ideasQ.data.map((idea) => (
            <Card key={idea.id} className="p-5 flex flex-col">
              <p className="font-display text-lg mb-2">{idea.title}</p>
              <p className="text-sm text-muted mb-6 flex-1 line-clamp-4">{idea.teaser_text}</p>
              <Link
                to={`/${role}/ideas/${idea.id}`}
                className="text-xs text-accent hover:underline self-start"
              >
                Request full pitch →
              </Link>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="No ideas yet" description="Founders haven't posted any ideas yet — check back soon." />
      )}
    </DashboardLayout>
  )
}
