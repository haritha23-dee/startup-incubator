import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import DashboardLayout from '../../components/layout/DashboardLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Input from '../../components/ui/Input.jsx'
import Textarea from '../../components/ui/Textarea.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import Avatar from '../../components/ui/Avatar.jsx'
import { myConnections, decideConnection } from '../../api/connections.js'
import { getMyInvestorSessions, bookInvestorSession } from '../../api/investorSessions.js'

function toLocalMinString(date) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function ConnectionCard({ c, upcomingSessions, decideM }) {
  const queryClient = useQueryClient()
  const [bookOpen, setBookOpen] = useState(false)
  const [bookForm, setBookForm] = useState({ scheduled_at: '', agenda: '', meeting_link: '' })
  const [bookError, setBookError] = useState('')

  const bookM = useMutation({
    mutationFn: () =>
      bookInvestorSession({
        target_user_id: c.investor_id,
        scheduled_at: new Date(bookForm.scheduled_at).toISOString(),
        agenda: bookForm.agenda,
        meeting_link: bookForm.meeting_link,
      }),
    onSuccess: () => {
      setBookError('')
      setBookOpen(false)
      setBookForm({ scheduled_at: '', agenda: '', meeting_link: '' })
      queryClient.invalidateQueries({ queryKey: ['investor-sessions', 'mine'] })
    },
    onError: (err) => setBookError(err.message),
  })

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <Avatar src={c.investor?.photo_url} name={c.investor?.name} size="md" />
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">
              {c.investor?.name || 'Investor no longer available'}
            </p>
            {c.investor?.headline && (
              <p className="text-xs text-muted mt-0.5 truncate">{c.investor.headline}</p>
            )}
            {c.investor?.phone_number && (
              <p className="text-xs text-muted mt-0.5">📱 {c.investor.phone_number}</p>
            )}
            {c.investor?.email && (
              <p className="text-xs text-muted mt-0.5">
                📧{' '}
                <a 
                  href={`https://mail.google.com/mail/?view=cm&fs=1&to=${c.investor.email}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="text-accent hover:underline"
                >
                  {c.investor.email}
                </a>
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Badge tone={c.status === 'pending' ? 'accent' : c.status === 'accepted' ? 'success' : 'neutral'}>
            {c.status}
          </Badge>
          {c.status === 'pending' && (
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="secondary"
                loading={decideM.isPending}
                onClick={() => decideM.mutate({ id: c.id, decision: 'accepted' })}
              >
                Accept
              </Button>
              <Button
                size="sm"
                variant="danger"
                loading={decideM.isPending}
                onClick={() => decideM.mutate({ id: c.id, decision: 'declined' })}
              >
                Decline
              </Button>
            </div>
          )}
        </div>
      </div>

      {c.interest_reason && (
        <div className="mt-3 pt-3 border-t border-white/10 text-sm text-muted italic">
          "{c.interest_reason}"
          <span className="not-italic text-xs text-muted/70 ml-2">
            — {c.interest_status === 'passed' ? 'why they passed' : 'investor note'}
          </span>
        </div>
      )}

      {c.status === 'accepted' && (
        <>
          <div className="mt-3 pt-3 border-t border-white/10">
            <h4 className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">
              Upcoming Sessions
            </h4>
            {upcomingSessions.length > 0 ? (
              <div className="flex flex-col gap-2">
                {upcomingSessions.map((s) => (
                  <div key={s.id} className="bg-white/5 rounded-md p-3 text-sm border border-white/5">
                    <div className="flex justify-between items-start mb-1 gap-2">
                      <span className="font-medium text-accent">
                        📅{' '}
                        {new Date(s.scheduled_at).toLocaleString([], {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </span>
                      {s.meeting_link && (
                        <a 
                          href={s.meeting_link}
                          target="_blank"
                          rel="noreferrer"
                          className="text-accent hover:text-white hover:underline text-xs shrink-0 bg-accent/10 px-2 py-1 rounded"
                        >
                          Join Call →
                        </a>
                      )}
                    </div>
                    {s.agenda && (
                      <p className="text-muted text-xs line-clamp-2 mt-1">
                        <span className="font-medium">Agenda:</span> {s.agenda}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted italic bg-white/5 rounded-md p-3 text-center">
                No upcoming sessions.
              </p>
            )}
          </div>

          <div className="mt-3 pt-3 border-t border-white/10">
            {bookError && <Alert tone="danger" className="mb-3">{bookError}</Alert>}
            {bookOpen ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  bookM.mutate()
                }}
                className="flex flex-col gap-3"
              >
                <Input
                  label="Date & time"
                  type="datetime-local"
                  required
                  min={toLocalMinString(new Date())}
                  value={bookForm.scheduled_at}
                  onChange={(e) => setBookForm((f) => ({ ...f, scheduled_at: e.target.value }))}
                />
                <Input
                  label="Meeting link (optional)"
                  type="url"
                  placeholder="https://meet.google.com/..."
                  value={bookForm.meeting_link}
                  onChange={(e) => setBookForm((f) => ({ ...f, meeting_link: e.target.value }))}
                />
                <Textarea
                  label="Agenda (optional)"
                  value={bookForm.agenda}
                  onChange={(e) => setBookForm((f) => ({ ...f, agenda: e.target.value }))}
                />
                <div className="flex gap-2">
                  <Button type="submit" size="sm" loading={bookM.isPending}>
                    Confirm booking
                  </Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setBookOpen(false)}>
                    Cancel
                  </Button>
                </div>
              </form>
            ) : (
              <Button type="button" variant="secondary" size="sm" onClick={() => setBookOpen(true)}>
                Book call
              </Button>
            )}
          </div>
        </>
      )}
    </Card>
  )
}

export default function ConnectionsPage() {
  const queryClient = useQueryClient()
  const connectionsQ = useQuery({ queryKey: ['connections', 'mine'], queryFn: myConnections })
  const sessionsQ = useQuery({ queryKey: ['investor-sessions', 'mine'], queryFn: getMyInvestorSessions })

  const decideM = useMutation({
    mutationFn: ({ id, decision }) => decideConnection(id, decision),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['connections', 'mine'] }),
  })

  return (
    <DashboardLayout>
      <p className="eyebrow mb-2">Founder</p>
      <h1 className="font-display text-3xl mb-8">Investor connections</h1>

      {connectionsQ.isLoading || sessionsQ.isLoading ? (
        <Spinner />
      ) : connectionsQ.data?.length ? (
        <div className="flex flex-col gap-3 max-w-2xl">
          {connectionsQ.data.map((c) => (
            <ConnectionCard
              key={c.id}
              c={c}
              decideM={decideM}
              upcomingSessions={(sessionsQ.data || []).filter(
                (s) => s.investor_id === c.investor_id && s.status === 'scheduled'
              )}
            />
          ))}
        </div>
      ) : (
        <EmptyState title="No connection requests" description="When an investor requests to connect, it will show up here." />
      )}
    </DashboardLayout>
  )
}