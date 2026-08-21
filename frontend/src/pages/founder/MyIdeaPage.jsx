import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import DashboardLayout from '../../components/layout/DashboardLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import Input from '../../components/ui/Input.jsx'
import Textarea from '../../components/ui/Textarea.jsx'
import Button from '../../components/ui/Button.jsx'
import Alert from '../../components/ui/Alert.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import Badge from '../../components/ui/Badge.jsx'
import { useAuth } from '../../auth/useAuth.js'
import { supabase } from '../../auth/supabaseClient.js'
import { myIdeas, createIdea, updateIdea } from '../../api/ideas.js'

const BLANK = { title: '', teaser_text: '', nda_summary: '', full_deck_url: '' }
const MAX_IDEAS = 3

function IdeaForm({ initial, onSave, saving, error }) {
  const [form, setForm] = useState(initial || BLANK)
  const [deckFile, setDeckFile] = useState(null)
  const update = (field, value) => setForm((f) => ({ ...f, [field]: value }))

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSave(form, deckFile)
      }}
      className="flex flex-col gap-5"
    >
      {error && <Alert tone="danger">{error}</Alert>}
      <Input
        label="Title"
        required
        value={form.title}
        onChange={(e) => update('title', e.target.value)}
      />
      <div>
        <Textarea
          label="Stage 1 — Public teaser"
          required
          value={form.teaser_text}
          onChange={(e) => update('teaser_text', e.target.value)}
        />
        <p className="text-xs text-muted mt-1">Anyone signed in — founders, mentors, investors — can see this.</p>
      </div>
      <div>
        <Textarea
          label="Stage 2 — NDA summary"
          value={form.nda_summary}
          onChange={(e) => update('nda_summary', e.target.value)}
        />
        <p className="text-xs text-muted mt-1">
          Only shown to a mentor/investor after you accept their connection request.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <label className="eyebrow">Stage 3 — Full pitch deck</label>
        {form.full_deck_url && (
          <a
            href={form.full_deck_url}
            target="_blank"
            rel="noreferrer"
            className="text-xs text-accent hover:underline w-fit"
          >
            View current deck
          </a>
        )}
        <input
          type="file"
          accept=".pdf,.ppt,.pptx,.key"
          onChange={(e) => setDeckFile(e.target.files?.[0] ?? null)}
          className="text-sm text-muted file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-surface-2 file:text-text file:text-sm"
        />
        {deckFile && <p className="text-xs text-muted">{deckFile.name}</p>}
        <p className="text-xs text-muted mt-1">
          Unlocked at the same time as the NDA summary, once you accept a connection.
          {form.full_deck_url ? ' Upload a new file to replace it.' : ''}
        </p>
      </div>
      <Button type="submit" loading={saving} className="self-start">
        {initial ? 'Save changes' : 'Post idea'}
      </Button>
    </form>
  )
}

export default function MyIdeaPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const ideasQ = useQuery({ queryKey: ['ideas', 'mine'], queryFn: myIdeas })
  const [activeId, setActiveId] = useState('new')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function resolveDeckUrl(form, deckFile) {
    if (!deckFile) return form.full_deck_url || undefined
    const path = `decks/${user.id}/${Date.now()}-${deckFile.name}`
    const { error: uploadError } = await supabase.storage.from('secure_docs').upload(path, deckFile)
    if (uploadError) throw new Error(uploadError.message)
    const { data: signed, error: signedError } = await supabase.storage
      .from('secure_docs')
      .createSignedUrl(path, 60 * 60 * 24 * 365)
    if (signedError) throw new Error(signedError.message)
    return signed.signedUrl
  }

  const createM = useMutation({
    mutationFn: async ({ form, deckFile }) => {
      const full_deck_url = await resolveDeckUrl(form, deckFile)
      return createIdea({ ...form, full_deck_url })
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['ideas', 'mine'] })
      setActiveId(data.id)
      setSuccess('Idea posted.')
      setError('')
    },
    onError: (err) => setError(err.message),
  })

  const updateM = useMutation({
    mutationFn: async ({ id, form, deckFile }) => {
      const full_deck_url = await resolveDeckUrl(form, deckFile)
      return updateIdea(id, { ...form, full_deck_url })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ideas', 'mine'] })
      setSuccess('Idea updated.')
      setError('')
    },
    onError: (err) => setError(err.message),
  })

  if (ideasQ.isLoading) {
    return (
      <DashboardLayout>
        <Spinner />
      </DashboardLayout>
    )
  }

  const ideas = ideasQ.data || []
  const activeIdea = ideas.find((i) => i.id === activeId)
  const canAddMore = ideas.length < MAX_IDEAS

  return (
    <DashboardLayout>
      <p className="eyebrow mb-2">Founder</p>
      <h1 className="font-display text-3xl mb-2">My ideas</h1>
      <p className="text-sm text-muted mb-8 max-w-xl">
        Pitch up to {MAX_IDEAS} ideas. Each has three stages: a public teaser,
        an NDA-gated summary, and the full pitch deck — the last two unlock
        together once you accept a mentor or investor&apos;s connection request.
      </p>

      <div className="flex flex-wrap gap-2 mb-6">
        {ideas.map((i) => (
          <button
            key={i.id}
            onClick={() => setActiveId(i.id)}
            className={`text-xs uppercase tracking-widest px-3 py-2 rounded-lg border transition ${
              activeId === i.id ? 'border-accent text-accent bg-accent/10' : 'border-border text-muted hover:text-text'
            }`}
          >
            {i.title || 'Untitled'}
          </button>
        ))}
        {canAddMore && (
          <button
            onClick={() => setActiveId('new')}
            className={`text-xs uppercase tracking-widest px-3 py-2 rounded-lg border transition ${
              activeId === 'new' ? 'border-accent text-accent bg-accent/10' : 'border-border text-muted hover:text-text'
            }`}
          >
            + New idea
          </button>
        )}
        {!canAddMore && <Badge tone="neutral">{MAX_IDEAS} of {MAX_IDEAS} used</Badge>}
      </div>

      <Card className="p-6 max-w-2xl">
        {success && <Alert tone="success" className="mb-4">{success}</Alert>}

        {activeId === 'new' && !canAddMore && (
          <EmptyState
            title={`You've reached the ${MAX_IDEAS}-idea limit`}
            description="Select an existing idea above to edit it instead."
          />
        )}

        {activeId === 'new' && canAddMore && (
          <IdeaForm
            key="new"
            onSave={(form, deckFile) => createM.mutate({ form, deckFile })}
            saving={createM.isPending}
            error={error}
          />
        )}

        {activeIdea && (
          <IdeaForm
            key={activeIdea.id}
            initial={{
              title: activeIdea.title || '',
              teaser_text: activeIdea.teaser_text || '',
              nda_summary: activeIdea.nda_summary || '',
              full_deck_url: activeIdea.full_deck_url || '',
            }}
            onSave={(form, deckFile) => updateM.mutate({ id: activeIdea.id, form, deckFile })}
            saving={updateM.isPending}
            error={error}
          />
        )}

        {!ideas.length && activeId !== 'new' && (
          <EmptyState
            title="No ideas posted yet"
            description="Post your first idea — it'll appear as a teaser to mentors and investors."
          />
        )}
      </Card>
    </DashboardLayout>
  )
}
