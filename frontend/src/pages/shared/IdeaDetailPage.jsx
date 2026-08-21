import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import DashboardLayout from '../../components/layout/DashboardLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import Button from '../../components/ui/Button.jsx'
import Textarea from '../../components/ui/Textarea.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Badge from '../../components/ui/Badge.jsx'
import { listIdeas } from '../../api/ideas.js'
import { getGatedDeck } from '../../api/decks.js'
import { logInterest, passInterest } from '../../api/investors.js'
import { requestConnection, myConnections } from '../../api/connections.js'
import { useAuth } from '../../auth/useAuth.js'

export default function IdeaDetailPage() {
  const { ideaId } = useParams()
  const { profile } = useAuth()
  const role = profile?.role === 'mentor' ? 'mentor' : 'investor'

  const [error, setError] = useState('')
  const [passReason, setPassReason] = useState('')
  const [passOpen, setPassOpen] = useState(false)
  
  // NEW: State for the inline interest form
  const [interestReason, setInterestReason] = useState('')
  const [interestOpen, setInterestOpen] = useState(false)
  
  const [interestId, setInterestId] = useState(null)
  const [msg, setMsg] = useState('')

  const ideasQ = useQuery({ queryKey: ['ideas', 'all'], queryFn: listIdeas })
  const idea = ideasQ.data?.find((i) => i.id === ideaId)

  const connectionsQ = useQuery({ queryKey: ['connections', 'mine'], queryFn: myConnections })
  const myConnection = connectionsQ.data?.find((c) => c.founder_id === idea?.founder_id)
  const isAccepted = myConnection?.status === 'accepted'
  const isPending = myConnection?.status === 'pending'
  const isDeclined = myConnection?.status === 'declined'

  const deckQ = useQuery({
    queryKey: ['deck', ideaId],
    queryFn: () => getGatedDeck(ideaId),
    enabled: isAccepted,
    retry: false,
  })

  const connectM = useMutation({
    mutationFn: () => requestConnection({ founder_id: idea?.founder_id }),
    onSuccess: () => {
      setMsg('Connection requested — waiting on the founder to accept.')
      connectionsQ.refetch()
    },
    onError: (err) => setError(err.message),
  })

  const interestM = useMutation({
    mutationFn: () => logInterest(idea?.founder_id, interestReason.trim()),
    onSuccess: (data) => {
      setInterestId(data.id)
      setMsg('Interest logged successfully.')
      setInterestOpen(false) // Close the form on success
    },
    onError: (err) =>{
      if (err.message.toLowerCase().includes('already logged') || err.message.includes('409')) {
        setInterestId('already_exists') // Sets to truthy so the buttons hide
        setError('') // Clear any red error UI
        setMsg('You have already logged interest in this founder.') // Show friendly green message
        setInterestOpen(false) // Hide the text area
      } else {
        setError(err.message) // Standard fallback for real errors
      }
    },
   })

  const passM = useMutation({
    mutationFn: async () => {
      const id = interestId || (await logInterest(idea?.founder_id, "Pass logged")).id
      return passInterest(id, passReason)
    },
    onSuccess: () => {
      setMsg('Pass recorded with your reason.')
      setPassOpen(false)
    },
    onError: (err) => setError(err.message),
  })

  if (ideasQ.isLoading) return <DashboardLayout><p className="text-muted">Loading…</p></DashboardLayout>
  if (!idea) return <DashboardLayout><p className="text-muted">Idea not found.</p></DashboardLayout>

  return (
    <DashboardLayout>
      <p className="eyebrow mb-2">{role === 'mentor' ? 'Mentor' : 'Investor'}</p>
      <h1 className="font-display text-3xl mb-1">{idea.title}</h1>
      <Link to={`/${role}/ideas`} className="text-xs text-muted hover:text-text">← Back to all ideas</Link>

      <div className="mt-8 flex flex-col gap-6 max-w-2xl">
        {error && <Alert tone="danger">{error}</Alert>}
        {msg && <Alert tone="success">{msg}</Alert>}

        <Card className="p-6">
          <div className="flex items-center justify-between mb-3">
            <p className="eyebrow">Stage 1 · Public teaser</p>
            <Badge tone="neutral">Visible to everyone</Badge>
          </div>
          <p className="text-sm text-text leading-relaxed">{idea.teaser_text}</p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-3">
            <p className="eyebrow">Stage 2 & 3 · NDA summary + full pitch deck</p>
            <Badge tone={isAccepted ? 'success' : 'neutral'}>
              {isAccepted ? 'Unlocked' : isPending ? 'Request pending' : isDeclined ? 'Declined' : 'Locked'}
            </Badge>
          </div>

          {!myConnection && (
            <div className="flex flex-col gap-4">
              <p className="text-sm text-muted">
                Request a connection to unlock the founder&apos;s NDA summary and full
                pitch deck. The founder reviews and accepts or declines each request.
              </p>
              <Button onClick={() => connectM.mutate()} loading={connectM.isPending} className="self-start">
                Request connection
              </Button>
            </div>
          )}

          {isPending && (
            <p className="text-sm text-muted">
              Your request is waiting on the founder&apos;s decision. Check back soon.
            </p>
          )}

          {isDeclined && (
            <p className="text-sm text-muted">The founder declined this connection request.</p>
          )}

          {isAccepted && deckQ.isLoading && <p className="text-sm text-muted">Unlocking…</p>}

          {isAccepted && deckQ.data && (
            <div className="flex flex-col gap-5">
              <div>
                <p className="eyebrow mb-1">NDA summary</p>
                <p className="text-sm text-text leading-relaxed">
                  {deckQ.data.nda_summary || 'The founder has not added an NDA summary yet.'}
                </p>
              </div>
              <div>
                <p className="eyebrow mb-1">Full pitch deck</p>
                <a
                  href={deckQ.data.full_deck_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block px-4 py-2 mt-1 text-sm font-medium text-white bg-accent rounded-md hover:bg-accent/90 transition-colors"
                >
                  View Full Pitch Deck ↗
                </a>
              </div>

              <div className="flex flex-wrap gap-3 pt-2 border-t border-border">
                {role === 'investor' && !interestId && (
                  <>
                    <Button 
                      onClick={() => { setInterestOpen(!interestOpen); setPassOpen(false); }} 
                      variant={interestOpen ? "secondary" : "primary"}
                    >
                      I&apos;m interested
                    </Button>
                    <Button 
                      variant={passOpen ? "primary" : "secondary"} 
                      onClick={() => { setPassOpen(!passOpen); setInterestOpen(false); }}
                    >
                      Pass with a reason
                    </Button>
                  </>
                )}
                {interestId && !passOpen && (
                  <p className="text-sm text-success">Interest logged for this founder.</p>
                )}
              </div>

              {/* NEW: Inline Interest Form */}
              {interestOpen && !interestId && (
                <div className="flex flex-col gap-3 pt-2">
                  <Textarea
                    label="Why are you interested in this startup?"
                    value={interestReason}
                    onChange={(e) => setInterestReason(e.target.value)}
                    placeholder="e.g. We love the logistics space and your traction is impressive."
                    required
                  />
                  <Button
                    onClick={() => interestM.mutate()}
                    loading={interestM.isPending}
                    disabled={!interestReason.trim()}
                    className="self-start"
                  >
                    Submit interest
                  </Button>
                </div>
              )}

              {/* Existing Inline Pass Form */}
              {passOpen && (
                <div className="flex flex-col gap-3 pt-2">
                  <Textarea
                    label="Reason for passing"
                    value={passReason}
                    onChange={(e) => setPassReason(e.target.value)}
                    placeholder="e.g. not the right stage for our fund right now"
                  />
                  <Button
                    variant="danger"
                    onClick={() => passM.mutate()}
                    loading={passM.isPending}
                    disabled={!passReason.trim()}
                    className="self-start"
                  >
                    Submit pass
                  </Button>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>
    </DashboardLayout>
  )
}