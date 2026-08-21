import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import DashboardLayout from '../../components/layout/DashboardLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import Input from '../../components/ui/Input.jsx'
import Select from '../../components/ui/Select.jsx'
import Textarea from '../../components/ui/Textarea.jsx'
import Button from '../../components/ui/Button.jsx'
import Alert from '../../components/ui/Alert.jsx'
import { bookSession, getMyMentors } from '../../api/sessions.js'

function toLocalMinString(date) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export default function SessionsPage() {
  const [form, setForm] = useState({ mentor_id: '', scheduled_at: '', founder_goal: '', meeting_link: '' })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const mentorsQ = useQuery({
    queryKey: ['my-mentors'],
    queryFn: getMyMentors,
  })

  const bookM = useMutation({
    mutationFn: (body) =>
      bookSession({ 
        target_user_id: body.mentor_id,
        scheduled_at: new Date(body.scheduled_at).toISOString(),
        founder_goal: body.founder_goal,
        meeting_link: body.meeting_link,
       }),
      onSuccess: () => {
      setSuccess('Session booked.')
      setError('')
      setForm({ mentor_id: '', scheduled_at: '', founder_goal: '', meeting_link: '' })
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
      <p className="eyebrow mb-2">Founder</p>
      <h1 className="font-display text-3xl mb-8">Sessions</h1>

      <Card className="p-6 max-w-xl">
        <p className="eyebrow mb-4">Book a mentor session</p>
        {error && <Alert tone="danger" className="mb-4">{error}</Alert>}
        {success && <Alert tone="success" className="mb-4">{success}</Alert>}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <Select
            label="Mentor"
            required
            value={form.mentor_id}
            onChange={(e) => update('mentor_id', e.target.value)}
          >
            <option value="" disabled>
              {mentorsQ.isLoading
                ? 'Loading mentors...'
                : mentorsQ.data?.length
                ? 'Select a mentor'
                : 'No mentor assigned yet'}
            </option>
            {mentorsQ.data?.map((m) => (
              <option key={m.mentor_id} value={m.mentor_id}>
                {m.name}
              </option>
            ))}
          </Select>
          {!mentorsQ.isLoading && !mentorsQ.data?.length && (
            <p className="text-xs text-muted -mt-3">
              You don't have a mentor assigned yet.{' '}
              <Link to="/founder/skill-gaps" className="text-accent underline">
                Submit a mentor request
              </Link>{' '}
              to get matched.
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
            label="What do you want to cover? (optional)"
            value={form.founder_goal}
            onChange={(e) => update('founder_goal', e.target.value)}
          />
          <Button
            type="submit"
            loading={bookM.isPending}
            disabled={!mentorsQ.data?.length}
            className="self-start"
          >
            Book session
          </Button>
        </form>
      </Card>
    </DashboardLayout>
  )
}
