import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import DashboardLayout from '../../components/layout/DashboardLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import Input from '../../components/ui/Input.jsx'
import Select from '../../components/ui/Select.jsx'
import Textarea from '../../components/ui/Textarea.jsx'
import Button from '../../components/ui/Button.jsx'
import Alert from '../../components/ui/Alert.jsx'
import { supabase } from '../../auth/supabaseClient.js'

export default function SessionOutcomePage() {
  const queryClient = useQueryClient()
  const [sessionId, setSessionId] = useState('')
  const [notes, setNotes] = useState('')
  const [actionItems, setActionItems] = useState('')
  const [rating, setRating] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Bypass the API and query the DB directly to get the Founder Name
  const sessionsQ = useQuery({
    queryKey: ['mentor', 'pending-sessions'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser()
      
      let { data, error } = await supabase
        .from('sessions')
        .select(`
          *,
          founder:users!sessions_founder_id_fkey(name)
        `)
        .eq('mentor_id', user.id)
        .eq('status', 'scheduled')

      if (error) {
         const fallback = await supabase
           .from('sessions')
           .select('*, founder:users!founder_id(name)')
           .eq('mentor_id', user.id)
           .eq('status', 'scheduled')
         if (fallback.error) throw fallback.error
         data = fallback.data
      }
      
      return data.map(s => ({
         ...s,
         founder_name: Array.isArray(s.founder) ? s.founder[0]?.name : s.founder?.name
      }))
    }
  })

  const submitM = useMutation({
    mutationFn: async () => {
      const payload = {
        mentor_notes: notes || null,
        action_items: actionItems ? actionItems.split('\n').filter(Boolean) : null,
        rating: rating ? Number(rating) : null,
        status: 'completed'
      }
      const { error } = await supabase
        .from('sessions')
        .update(payload)
        .eq('id', sessionId)
        
      if (error) throw error
    },
    onSuccess: () => {
      setSuccess('Outcome submitted successfully.')
      setError('')
      setSessionId('')
      setNotes('')
      setActionItems('')
      setRating('')
      queryClient.invalidateQueries({ queryKey: ['mentor', 'pending-sessions'] })
    },
    onError: (err) => setError(err.message)
  })

  function handleSubmit(e) {
    e.preventDefault()
    setSuccess('')
    submitM.mutate()
  }

  return (
    <DashboardLayout>
      <p className="eyebrow mb-2">Mentor</p>
      <h1 className="font-display text-3xl mb-8">Session outcome</h1>

      <Card className="p-6 max-w-xl">
        {sessionsQ.isError && (
          <Alert tone="danger" className="mb-4">
            Couldn't load your sessions: {sessionsQ.error.message}
          </Alert>
        )}
        {error && <Alert tone="danger" className="mb-4">{error}</Alert>}
        {success && <Alert tone="success" className="mb-4">{success}</Alert>}
        
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <Select
            label="Session"
            required
            value={sessionId}
            onChange={(e) => setSessionId(e.target.value)}
          >
            <option value="" disabled>
              {sessionsQ.isLoading ? 'Loading sessions...' : 'Select a session'}
            </option>
            {sessionsQ.data?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.founder_name || 'Unknown Founder'} — {new Date(s.scheduled_at).toLocaleString()} — {s.founder_goal || 'No goal set'}
              </option>
            ))}
          </Select>
          
          {sessionId && sessionsQ.data?.find((s) => s.id === sessionId)?.meeting_link && (
            <a
              href={sessionsQ.data.find((s) => s.id === sessionId).meeting_link}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-accent hover:underline -mt-3 w-fit inline-block"
            >
              Join meeting link →
            </a>
          )}
          
          <Textarea
            label="Notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <Textarea
            label="Action items (one per line)"
            value={actionItems}
            onChange={(e) => setActionItems(e.target.value)}
          />
          <Input
            label="Founder rating (1–5)"
            type="number"
            min="1"
            max="5"
            value={rating}
            onChange={(e) => setRating(e.target.value)}
          />
          <Button type="submit" loading={submitM.isPending} disabled={!sessionId} className="self-start">
            Submit outcome
          </Button>
        </form>
      </Card>
    </DashboardLayout>
  )
}