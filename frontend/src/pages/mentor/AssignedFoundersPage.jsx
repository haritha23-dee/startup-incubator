import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import DashboardLayout from '../../components/layout/DashboardLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import Input from '../../components/ui/Input.jsx'
import Textarea from '../../components/ui/Textarea.jsx'
import Button from '../../components/ui/Button.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { Link } from 'react-router-dom'
import { getMyAssignedFounders } from '../../api/mentors.js'
import { bookSession, submitSessionOutcome } from '../../api/sessions.js'

function toLocalMinString(date) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function OutcomeForm({ session, onDone }) {
  const queryClient = useQueryClient()
  const [notes, setNotes] = useState('')
  const [actionItems, setActionItems] = useState('')
  const [rating, setRating] = useState('')
  const [error, setError] = useState('')

  const outcomeM = useMutation({
    mutationFn: () =>
      submitSessionOutcome(session.id, {
        mentor_notes: notes || undefined,
        action_items: actionItems
          ? actionItems.split('\n').map((s) => s.trim()).filter(Boolean)
          : undefined,
        founder_rating: rating ? Number(rating) : undefined,
      }),
    onSuccess: () => {
      setError('')
      queryClient.invalidateQueries({ queryKey: ['mentor', 'assigned-founders-expanded'] })
      onDone()
    },
    onError: (err) => setError(err.message),
  })

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        outcomeM.mutate()
      }}
      className="flex flex-col gap-3 mt-2"
    >
      {error && <Alert tone="danger">{error}</Alert>}
      <Textarea
        label="Session notes"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />
      <Textarea
        label="Action items (one per line)"
        value={actionItems}
        onChange={(e) => setActionItems(e.target.value)}
      />
      <Input
        label="Founder rating (1–5, optional)"
        type="number"
        min={1}
        max={5}
        value={rating}
        onChange={(e) => setRating(e.target.value)}
      />
      <div className="flex gap-2">
        <Button type="submit" size="sm" loading={outcomeM.isPending}>
          Save outcome
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

function SessionRow({ session }) {
  const [loggingOutcome, setLoggingOutcome] = useState(false)
  const isPastDue = new Date(session.scheduled_at) < new Date()

  return (
    <div className="bg-white/5 rounded-md p-3 text-sm border border-white/5">
      <div className="flex justify-between items-start mb-1 gap-2">
        <span className="font-medium text-accent">
          📅 {new Date(session.scheduled_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
        </span>
        {session.meeting_link && (
          <a href={session.meeting_link} target="_blank" rel="noreferrer" className="text-accent hover:text-white hover:underline text-xs shrink-0 bg-accent/10 px-2 py-1 rounded">Join Call →</a>
        )}
      </div>
      <p className="text-muted text-xs line-clamp-2 mt-1">
        <span className="font-medium">Goal:</span> {session.founder_goal || 'No goal set'}
      </p>

      {isPastDue && (
        loggingOutcome ? (
          <OutcomeForm session={session} onDone={() => setLoggingOutcome(false)} />
        ) : (
          <Button type="button" variant="secondary" size="sm" className="mt-2" onClick={() => setLoggingOutcome(true)}>
            Log outcome
          </Button>
        )
      )}
    </div>
  )
}

function BookSessionForm({ founder, onDone }) {
  console.log('BookSessionForm founder prop:', founder)
  const queryClient = useQueryClient()
  const [form, setForm] = useState({ scheduled_at: '', founder_goal: '', meeting_link: '' })
  const [error, setError] = useState('')

  const bookM = useMutation({
    mutationFn: () =>
      bookSession({
        target_user_id: founder.founder_id,
        scheduled_at: new Date(form.scheduled_at).toISOString(),
        founder_goal: form.founder_goal,
        meeting_link: form.meeting_link,
      }),
    onSuccess: () => {
      setError('')
      queryClient.invalidateQueries({ queryKey: ['mentor', 'assigned-founders-expanded'] })
      onDone()
    },
    onError: (err) => setError(err.message),
  })

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        bookM.mutate()
      }}
      className="flex flex-col gap-3"
    >
      {error && <Alert tone="danger">{error}</Alert>}
      <Input
        label="Date & time"
        type="datetime-local"
        required
        min={toLocalMinString(new Date())}
        value={form.scheduled_at}
        onChange={(e) => setForm((f) => ({ ...f, scheduled_at: e.target.value }))}
      />
      <Input
        label="Meeting link (optional)"
        type="url"
        placeholder="https://meet.google.com/..."
        value={form.meeting_link}
        onChange={(e) => setForm((f) => ({ ...f, meeting_link: e.target.value }))}
      />
      <Textarea
        label="Agenda / goal (optional)"
        value={form.founder_goal}
        onChange={(e) => setForm((f) => ({ ...f, founder_goal: e.target.value }))}
      />
      <div className="flex gap-2">
        <Button type="submit" size="sm" loading={bookM.isPending}>
          Confirm booking
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

export default function AssignedFoundersPage() {
  const { data: founders, isLoading, error } = useQuery({
    queryKey: ['mentor', 'assigned-founders-expanded'],
    queryFn: getMyAssignedFounders,
    refetchOnWindowFocus: true,
  })
  const [bookingFor, setBookingFor] = useState(null)

  return (
    <DashboardLayout>
      <p className="eyebrow mb-2">Mentor</p>
      <h1 className="font-display text-3xl mb-8">Assigned founders</h1>

      {isLoading ? <Spinner /> : error ? (
        <div className="text-danger">Failed to load data: {error.message}</div>
      ) : !founders?.length ? (
        <EmptyState title="No assigned founders yet" description="When an admin matches you with a startup, they will appear here." />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {founders.map((founder) => (
            <Card key={founder.assignment_id} className="p-6 flex flex-col h-full border-t-4 border-t-accent">

              {/* Header: Founder & Startup */}
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="h-14 w-14 rounded-full bg-white/10 flex items-center justify-center overflow-hidden shrink-0 border border-white/20">
                    {founder.photo_url ? (
                      <img src={founder.photo_url} alt={founder.name} className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-2xl font-bold text-muted">{(founder.name || 'U').charAt(0)}</span>
                    )}
                  </div>
                  <div>
                    <h3 className="font-display text-xl leading-tight">{founder.name || 'Unnamed Founder'}</h3>
                    <p className="text-sm text-accent font-medium mt-1">
                      {founder.startup_name || 'No Startup Name Listed'}
                    </p>
                  </div>
                </div>
                {founder.is_under_nda && (
                  <span className="text-[10px] uppercase tracking-wider bg-warning/10 text-warning px-2 py-1 rounded border border-warning/20">
                    NDA Active
                  </span>
                )}
              </div>

              {/* One Liner */}
              {founder.idea_summary && (
                <div className="mb-6 bg-white/5 p-4 rounded-lg border border-white/10 italic text-sm text-muted">
                  "{founder.idea_summary}"
                </div>
              )}

              {/* Contact & Deck Info Grid */}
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
                    <span className="opacity-70">🤝</span>
                    <span>Matched {new Date(founder.assigned_at).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted">
                    <span className="opacity-70">📁</span>
                    {founder.startup?.pitch_deck_url ? (
                      <a href={founder.pitch_deck_url} target="_blank" rel="noreferrer" className="text-accent hover:underline">View Pitch Deck</a>
                    ) : (
                      <span>No deck uploaded</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Sessions */}
              <div className="flex-grow">
                <h4 className="text-xs font-semibold text-muted uppercase tracking-wider mb-2 pt-4 border-t border-white/10">Upcoming Sessions</h4>
                {founder.sessions.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    {founder.sessions.map((session) => (
                      <SessionRow key={session.id} session={session} />
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted italic bg-white/5 rounded-md p-3 text-center">No upcoming sessions.</p>
                )}
              </div>

              {/* Book session */}
              <div className="pt-4 border-t border-white/10 mt-6">
                {bookingFor === founder.assignment_id ? (
                  <BookSessionForm founder={founder} onDone={() => setBookingFor(null)} />
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <Button type="button" variant="secondary" size="sm" onClick={() => setBookingFor(founder.assignment_id)}>
                      Book session
                    </Button>
                    <Link to="/mentor/session-outcomes" className="text-sm font-medium text-accent hover:text-accent/80 flex items-center gap-2">
                      Log Session Outcome →
                    </Link>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </DashboardLayout>
  )
}