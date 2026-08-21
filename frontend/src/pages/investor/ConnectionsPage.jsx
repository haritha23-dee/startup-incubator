import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import DashboardLayout from '../../components/layout/DashboardLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import Avatar from '../../components/ui/Avatar.jsx'
import { myConnections } from '../../api/connections.js'
import { getGatedDeck } from '../../api/decks.js'

function ConnectionCard({ c }) {
  const [deckError, setDeckError] = useState('')
  const founder = c.founder

  const deckM = useMutation({
    mutationFn: () => getGatedDeck(founder.idea_id),
    onSuccess: (data) => {
      setDeckError('')
      window.open(data.full_deck_url, '_blank', 'noopener,noreferrer')
    },
    onError: (err) => setDeckError(err.message),
  })

  return (
    <Card className="p-6 flex flex-col h-full border-t-4 border-t-accent">
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-4">
          <Avatar src={founder?.photo_url} name={founder?.name} size="lg" />
          <div>
            <h3 className="font-display text-xl leading-tight">
              {founder?.name || 'Founder no longer available'}
            </h3>
            <p className="text-sm text-accent font-medium mt-1">
              {founder?.startup_name || 'No Startup Name Listed'}
            </p>
          </div>
        </div>
        <Badge tone={c.status === 'pending' ? 'accent' : c.status === 'accepted' ? 'success' : 'neutral'}>
          {c.status}
        </Badge>
      </div>

      {founder?.idea_summary && (
        <div className="mb-6 bg-white/5 p-4 rounded-lg border border-white/10 italic text-sm text-muted">
          "{founder.idea_summary}"
        </div>
      )}

      {founder && (
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 text-sm text-muted">
              <span className="opacity-70">📧</span>
              <a
                href={`https://mail.google.com/mail/?view=cm&fs=1&to=${founder.email}`}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-accent hover:underline truncate transition-colors"
              >
                {founder.email}
              </a>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted">
              <span className="opacity-70">📱</span>
              <span>{founder.phone_number || 'No phone provided'}</span>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 text-sm text-muted">
              <span className="opacity-70">📁</span>
              {founder.idea_id ? (
                <button
                  type="button"
                  onClick={() => { setDeckError(''); deckM.mutate() }}
                  disabled={deckM.isPending}
                  className="text-accent hover:underline disabled:opacity-50"
                >
                  {deckM.isPending ? 'Loading...' : 'View Pitch Deck'}
                </button>
              ) : (
                <span>No deck uploaded</span>
              )}
            </div>
            {deckError && <p className="text-xs text-danger">{deckError}</p>}
          </div>
        </div>
      )}

      {c.status === 'accepted' && (
        <div className="pt-4 border-t border-white/10 mt-auto">
          <Link to="/investor/sessions" className="text-sm font-medium text-accent hover:text-accent/80 flex items-center gap-2">
            Book a Call →
          </Link>
        </div>
      )}
    </Card>
  )
}

export default function ConnectionsPage() {
  const connectionsQ = useQuery({ queryKey: ['connections', 'mine'], queryFn: myConnections })

  return (
    <DashboardLayout>
      <p className="eyebrow mb-2">Investor</p>
      <h1 className="font-display text-3xl mb-8">Connections</h1>

      {connectionsQ.isLoading ? (
        <Spinner />
      ) : connectionsQ.error ? (
        <div className="text-danger">Failed to load data: {connectionsQ.error.message}</div>
      ) : connectionsQ.data?.length ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {connectionsQ.data.map((c) => (
            <ConnectionCard key={c.id} c={c} />
          ))}
        </div>
      ) : (
        <EmptyState title="No connections yet" description="Request a connection from an idea's detail page to see it here." />
      )}
    </DashboardLayout>
  )
}