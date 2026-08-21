import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import DashboardLayout from '../../components/layout/DashboardLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import Input from '../../components/ui/Input.jsx'
import Select from '../../components/ui/Select.jsx'
import Textarea from '../../components/ui/Textarea.jsx'
import Button from '../../components/ui/Button.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import Avatar from '../../components/ui/Avatar.jsx'
import { myConnections } from '../../api/connections.js'
import { bookInvestorSession, getMyInvestorSessions } from '../../api/investorSessions.js'

function toLocalMinString(date) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export default function InvestorSessionsPage() {
  const queryClient = useQueryClient()
  const [form, setForm] = useState({ founder_id: '', scheduled_at: '', agenda: '', meeting_link: '' })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const connectionsQ = useQuery({ queryKey: ['connections', 'mine'], queryFn: myConnections })
  const acceptedFounders = (connectionsQ.data || []).filter((c) => c.status === 'accepted' && c.founder)

  const sessionsQ = useQuery({ queryKey: ['investor-sessions', 'mine'], queryFn: getMyInvestorSessions })

  const bookM = useMutation({
    mutationFn: (body) =>
      bookInvestorSession({ 
        target_user_id: body.founder_id,
        scheduled_at: new Date(body.scheduled_at).toISOString(),
        agenda: body.agenda,
        meeting_link: body.meeting_link,
       }),
    onSuccess: () => {
      setSuccess('Call booked.')
      setError('')
      setForm({ founder_id: '', scheduled_at: '', agenda: '', meeting_link: '' })
      queryClient.invalidateQueries({ queryKey: ['investor-sessions', 'mine'] })
    },
    onError: (err) => setError(err.message),
  })

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    setSuccess('')
    bookM.mutate(form)
  }

  return (
    <DashboardLayout>
      <p className="eyebrow mb-2">Investor</p>
      <h1 className="font-display text-3xl mb-8">Sessions</h1>

      <Card className="p-6 max-w-xl mb-8">
        <p className="eyebrow mb-4">Book a call with a founder</p>
        {error && <Alert tone="danger" className="mb-4">{error}</Alert>}
        {success && <Alert tone="success" className="mb-4">{success}</Alert>}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <Select
            label="Founder"
            required
            value={form.founder_id}
            onChange={(e) => update('founder_id', e.target.value)}
          >
            <option value="" disabled>
              {connectionsQ.isLoading
                ? 'Loading connections...'
                : acceptedFounders.length
                ? 'Select a founder'
                : 'No accepted connections yet'}
            </option>
            {acceptedFounders.map((c) => (
              <option key={c.founder.id} value={c.founder.id}>
                {c.founder.name}{c.founder.startup_name ? ` — ${c.founder.startup_name}` : ''}
              </option>
            ))}
          </Select>
          {!connectionsQ.isLoading && !acceptedFounders.length && (
            <p className="text-xs text-muted -mt-3">
              You can only book a call once a founder has accepted your connection request.
            </p>
          )}
          <Input
            label="Date & time"
            type="datetime-local"
            required
            min={toLocalMinString(new Date())}
            value={form.scheduled_at}
            onChange={(e) => update('scheduled_at', e.target.value)}
          />
          <Input
            label="Meeting link (optional)"
            type="url"
            placeholder="https://meet.google.com/..."
            value={form.meeting_link}
            onChange={(e) => update('meeting_link', e.target.value)}
          />
          <Textarea
            label="Agenda (optional)"
            value={form.agenda}
            onChange={(e) => update('agenda', e.target.value)}
          />
          <Button
            type="submit"
            loading={bookM.isPending}
            disabled={!acceptedFounders.length}
            className="self-start"
          >
            Book call
          </Button>
        </form>
      </Card>

      <p className="eyebrow mb-4">Your calls</p>
      {sessionsQ.isLoading ? (
        <Spinner />
      ) : sessionsQ.data?.length ? (
        <div className="flex flex-col gap-3 max-w-2xl">
          {sessionsQ.data.map((s) => (
            <Card key={s.id} className="p-5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={s.founder_name} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{s.founder_name || 'Founder'}</p>
                    <p className="text-xs text-muted mt-0.5">
                      {new Date(s.scheduled_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                    </p>
                  </div>
                </div>
                <Badge tone={s.status === 'scheduled' ? 'accent' : s.status === 'completed' ? 'success' : 'neutral'}>
                  {s.status}
                </Badge>
              </div>
              {s.agenda && <p className="text-xs text-muted mt-3 pt-3 border-t border-white/10">{s.agenda}</p>}
              {s.meeting_link && (
                <a href={s.meeting_link} target="_blank" rel="noreferrer" className="text-xs text-accent underline mt-2 inline-block">
                  Join call
                </a>
              )}
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="No calls yet" description="Book a call with a founder above once they've accepted your connection." />
      )}
    </DashboardLayout>
  )
}