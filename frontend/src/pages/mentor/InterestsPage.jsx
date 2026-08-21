import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import DashboardLayout from '../../components/layout/DashboardLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Textarea from '../../components/ui/Textarea.jsx'
import Button from '../../components/ui/Button.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { openSkillGaps, expressInterest, myMentorInterests } from '../../api/mentors.js'

function OpenGapRow({ gap, onSubmit, submitting, alreadyApplied }) {
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <Badge tone="accent">{gap.skill_tag_name}</Badge>
            {gap.matches_your_skills && <Badge tone="success">Matches your skills</Badge>}
          </div>
          <p className="text-sm font-medium">{gap.founder_name}</p>
          <p className="text-sm text-muted mt-1">{gap.description}</p>
        </div>
      </div>

      {alreadyApplied ? (
        <p className="text-xs text-muted mt-4 border-t border-border pt-3">
          You&apos;ve already expressed interest in this one.
        </p>
      ) : open ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            onSubmit(gap.id, note)
            setOpen(false)
            setNote('')
          }}
          className="mt-4 border-t border-border pt-4 flex flex-col gap-3"
        >
          <Textarea
            label="Why is your experience relevant here?"
            required
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={`e.g. Spent 4 years scaling ${gap.skill_tag_name.toLowerCase()} at a Series A startup...`}
          />
          <div className="flex gap-2">
            <Button type="submit" size="sm" loading={submitting}>
              Submit interest
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className="mt-4 border-t border-border pt-4">
          <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(true)}>
            Express interest
          </Button>
        </div>
      )}
    </Card>
  )
}

function MyInterestRow({ interest }) {
  const tone = interest.status === 'submitted' ? 'accent' : interest.status === 'accepted' ? 'success' : 'neutral'
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2 mb-1 flex-wrap">
        <Badge tone="accent">{interest.skill_tag_name}</Badge>
        <Badge tone={tone}>{interest.status}</Badge>
      </div>
      <p className="text-sm font-medium">{interest.founder_name}</p>
      <p className="text-xs text-muted mt-1">{interest.gap_description}</p>
      <p className="text-sm mt-3 border-t border-border pt-3">{interest.relevance_note}</p>
    </Card>
  )
}

export default function MentorInterestsPage() {
  const queryClient = useQueryClient()
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const gapsQ = useQuery({ queryKey: ['mentors', 'skill-gaps', 'open'], queryFn: openSkillGaps })
  const mineQ = useQuery({ queryKey: ['mentors', 'interests', 'mine'], queryFn: myMentorInterests })

  const appliedGapIds = new Set((mineQ.data || []).map((i) => i.gap_request_id))

  const applyM = useMutation({
    mutationFn: ({ gapId, note }) => expressInterest(gapId, note),
    onSuccess: () => {
      setSuccess('Interest submitted — the admin and founder will see your note.')
      setError('')
      queryClient.invalidateQueries({ queryKey: ['mentors', 'interests', 'mine'] })
    },
    onError: (err) => setError(err.message),
  })

  return (
    <DashboardLayout>
      <p className="eyebrow mb-2">Mentor</p>
      <h1 className="font-display text-3xl mb-2">My interests</h1>
      <p className="text-sm text-muted mb-8 max-w-xl">
        Open skill-gap requests from founders. Express interest with a note on why your
        experience is relevant — the admin uses this alongside auto-matching.
      </p>

      {error && <Alert tone="danger" className="mb-6 max-w-xl">{error}</Alert>}
      {success && <Alert tone="success" className="mb-6 max-w-xl">{success}</Alert>}

      <p className="eyebrow mb-4">Open requests</p>
      <div className="mb-10">
        {gapsQ.isLoading ? (
          <Spinner />
        ) : gapsQ.data?.length ? (
          <div className="grid sm:grid-cols-2 gap-5">
            {gapsQ.data.map((gap) => (
              <OpenGapRow
                key={gap.id}
                gap={gap}
                alreadyApplied={appliedGapIds.has(gap.id)}
                submitting={applyM.isPending && applyM.variables?.gapId === gap.id}
                onSubmit={(gapId, note) => {
                  setSuccess('')
                  applyM.mutate({ gapId, note })
                }}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No open requests right now"
            description="Founders haven't posted any open skill-gap requests."
          />
        )}
      </div>

      <p className="eyebrow mb-4">Your submitted interests</p>
      {mineQ.isLoading ? (
        <Spinner />
      ) : mineQ.data?.length ? (
        <div className="grid sm:grid-cols-2 gap-5">
          {mineQ.data.map((interest) => (
            <MyInterestRow key={interest.id} interest={interest} />
          ))}
        </div>
      ) : (
        <EmptyState title="Nothing submitted yet" description="Express interest above to get started." />
      )}
    </DashboardLayout>
  )
}
