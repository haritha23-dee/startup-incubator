import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import DashboardLayout from '../../components/layout/DashboardLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import Select from '../../components/ui/Select.jsx'
import Textarea from '../../components/ui/Textarea.jsx'
import Button from '../../components/ui/Button.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Badge from '../../components/ui/Badge.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import { mySkillGaps, createSkillGap, listSkillTags } from '../../api/founders.js'

export default function SkillGapRequestPage() {
  const queryClient = useQueryClient()
  const gapsQ = useQuery({ queryKey: ['skill-gaps', 'mine'], queryFn: mySkillGaps })
  const skillTagsQ = useQuery({ queryKey: ['skill-tags'], queryFn: listSkillTags })
  const [form, setForm] = useState({ skill_tag_id: '', description: '' })
  const [error, setError] = useState('')

  const createM = useMutation({
    mutationFn: createSkillGap,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['skill-gaps', 'mine'] })
      setForm({ skill_tag_id: '', description: '' })
      setError('')
    },
    onError: (err) => setError(err.message),
  })

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    createM.mutate(form)
  }

  return (
    <DashboardLayout>
      <p className="eyebrow mb-2">Founder</p>
      <h1 className="font-display text-3xl mb-8">Mentor request</h1>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <p className="eyebrow mb-4">Request skill-gap mentorship</p>
          {error && <Alert tone="danger" className="mb-4">{error}</Alert>}
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <Select
              label="Skill you need help with"
              required
              disabled={!skillTagsQ.data?.length}
              value={form.skill_tag_id}
              onChange={(e) => update('skill_tag_id', e.target.value)}
            >
              <option value="" disabled>
                {skillTagsQ.isLoading
                  ? 'Loading skills...'
                  : skillTagsQ.data?.length
                  ? 'Select a skill'
                  : 'No skill tags configured yet'}
              </option>
              {skillTagsQ.data?.map((tag) => (
                <option key={tag.id} value={tag.id}>
                  {tag.name}
                </option>
              ))}
            </Select>
            <Textarea
              label="What do you need help with?"
              required
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
            />
            <Button type="submit" loading={createM.isPending} className="self-start">
              Submit request
            </Button>
          </form>
        </Card>

        <Card className="p-6">
          <p className="eyebrow mb-4">Your requests</p>
          {gapsQ.isLoading ? (
            <Spinner />
          ) : gapsQ.data?.length ? (
            <div className="flex flex-col gap-3">
              {gapsQ.data.map((g) => (
                <div key={g.id} className="border border-border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium">
                      {skillTagsQ.data?.find((t) => t.id === g.skill_tag_id)?.name || 'Request'}
                    </p>
                    <Badge tone={g.status === 'matched' ? 'success' : 'accent'}>{g.status}</Badge>
                  </div>
                  <p className="text-xs text-muted">{g.description}</p>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="No requests yet" description="Submit a skill-gap request to get matched with a mentor." />
          )}
        </Card>
      </div>
    </DashboardLayout>
  )
}
