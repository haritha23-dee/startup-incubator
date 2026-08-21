import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import DashboardLayout from '../../components/layout/DashboardLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import Select from '../../components/ui/Select.jsx'
import Textarea from '../../components/ui/Textarea.jsx'
import Button from '../../components/ui/Button.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { listIdeas } from '../../api/ideas.js'
import { myInterests, logInterest, passInterest } from '../../api/investors.js'
import { getGatedDeck } from '../../api/decks.js'

function InterestRow({ interest, onPass, passing }) {
  const [reasonOpen, setReasonOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [deckError, setDeckError] = useState('')

  const tone = interest.status === 'interested' ? 'accent' : interest.status === 'passed' ? 'neutral' : 'success'

  const deckM = useMutation({
    mutationFn: () => getGatedDeck(interest.idea_id),
    onSuccess: (data) => {
      setDeckError('')
      window.open(data.full_deck_url, '_blank', 'noopener,noreferrer')
    },
    onError: (err) => setDeckError(err.message),
  })

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <p className="font-medium text-sm">{interest.founder_name}</p>
          {interest.startup_name && (
            <p className="text-sm text-muted mt-0.5">{interest.startup_name}</p>
          )}
          {interest.idea_title && (
            <p className="text-xs text-muted mt-1">Pitch: {interest.idea_title}</p>
          )}
          {interest.tags?.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {interest.tags.map((tag) => (
                <Badge key={tag} tone="neutral">{tag}</Badge>
              ))}
            </div>
          )}
        </div>
        <Badge tone={tone}>{interest.status}</Badge>
      </div>

      {interest.status === 'interested' && interest.interest_reason && (
        <p className="text-xs text-muted mt-4 border-t border-border pt-3">
          Why you're interested: {interest.interest_reason}
        </p>
      )}

      {interest.status === 'passed' && interest.pass_reason && (
        <p className="text-xs text-muted mt-4 border-t border-border pt-3">
          Reason: {interest.pass_reason}
        </p>
      )}

      {interest.idea_id && (
        <div className="mt-4 border-t border-border pt-4">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            loading={deckM.isPending}
            onClick={() => {
              setDeckError('')
              deckM.mutate()
            }}
          >
            View pitch deck
          </Button>
          {deckError && <p className="text-xs text-danger mt-2">{deckError}</p>}
        </div>
      )}

      {interest.status === 'interested' && (
        <div className="mt-4 border-t border-border pt-4">
          {reasonOpen ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                onPass(interest.id, reason)
                setReasonOpen(false)
                setReason('')
              }}
              className="flex flex-col gap-3"
            >
              <Textarea
                label="Reason to pass"
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
              <div className="flex gap-2">
                <Button type="submit" variant="secondary" size="sm" loading={passing}>
                  Confirm pass
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setReasonOpen(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <Button type="button" variant="secondary" size="sm" onClick={() => setReasonOpen(true)}>
              Pass with reason
            </Button>
          )}
        </div>
      )}
    </Card>
  )
}

export default function InterestsPage() {
  const queryClient = useQueryClient()
  const [founderId, setFounderId] = useState('')
  const [logReason, setLogReason] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const interestsQ = useQuery({ queryKey: ['investors', 'interests', 'mine'], queryFn: myInterests })
  const ideasQ = useQuery({ queryKey: ['ideas', 'all'], queryFn: listIdeas })

  const founderOptions = useMemo(() => {
    const seen = new Map()
    for (const idea of ideasQ.data || []) {
      if (!seen.has(idea.founder_id)) seen.set(idea.founder_id, idea.title)
    }
    return Array.from(seen, ([id, title]) => ({ id, title }))
  }, [ideasQ.data])

  const alreadyLoggedIds = useMemo(
    () => new Set((interestsQ.data || []).map((i) => i.founder_id)),
    [interestsQ.data]
  )

  const logM = useMutation({
    mutationFn: () => logInterest(founderId, logReason),
    onSuccess: () => {
      setSuccess('Interest logged.')
      setError('')
      setFounderId('')
      setLogReason('')
      queryClient.invalidateQueries({ queryKey: ['investors', 'interests', 'mine'] })
    },
    onError: (err) => setError(err.message),
  })

  const passM = useMutation({
    mutationFn: ({ id, reason }) => passInterest(id, reason),
    onSuccess: () => {
      setSuccess('Marked as passed.')
      setError('')
      queryClient.invalidateQueries({ queryKey: ['investors', 'interests', 'mine'] })
    },
    onError: (err) => setError(err.message),
  })

  return (
    <DashboardLayout>
      <p className="eyebrow mb-2">Investor</p>
      <h1 className="font-display text-3xl mb-2">My interests</h1>
      <p className="text-sm text-muted mb-8 max-w-xl">
        Every founder you&apos;ve logged interest in, and why you passed on the ones you did.
      </p>

      {error && <Alert tone="danger" className="mb-6 max-w-xl">{error}</Alert>}
      {success && <Alert tone="success" className="mb-6 max-w-xl">{success}</Alert>}

      <Card className="p-6 max-w-xl mb-8">
        <p className="eyebrow mb-4">Log interest in a founder</p>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setSuccess('')
            logM.mutate()
          }}
          className="flex flex-col gap-5"
        >
          <Select
            label="Founder"
            required
            value={founderId}
            onChange={(e) => setFounderId(e.target.value)}
          >
            <option value="" disabled>
              {ideasQ.isLoading ? 'Loading founders…' : 'Select a founder'}
            </option>
            {founderOptions.map((f) => (
              <option key={f.id} value={f.id} disabled={alreadyLoggedIds.has(f.id)}>
                {f.title}
                {alreadyLoggedIds.has(f.id) ? ' (already logged)' : ''}
              </option>
            ))}
          </Select>
           <Textarea
            label="Why are you interested?"
            required
            value={logReason}
            onChange={(e) => setLogReason(e.target.value)}
          />
          <Button type="submit" loading={logM.isPending} disabled={!founderId || !logReason} className="self-start">
            Log interest
          </Button>
        </form>
      </Card>

      {interestsQ.isLoading ? (
        <Spinner />
      ) : interestsQ.data?.length ? (
        <div className="grid sm:grid-cols-2 gap-5">
          {interestsQ.data.map((interest) => (
            <InterestRow
              key={interest.id}
              interest={interest}
              onPass={(id, reason) => passM.mutate({ id, reason })}
              passing={passM.isPending && passM.variables?.id === interest.id}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No interests logged yet"
          description="Log interest in a founder above to start tracking your pipeline."
        />
      )}
    </DashboardLayout>
  )
}
