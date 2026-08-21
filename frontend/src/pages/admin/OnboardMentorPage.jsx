import { useState, useMemo } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import DashboardLayout from '../../components/layout/DashboardLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import Input from '../../components/ui/Input.jsx'
import Button from '../../components/ui/Button.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Badge from '../../components/ui/Badge.jsx'
import { onboardMentor } from '../../api/admin.js'
import { listSkillTags } from '../../api/founders.js'
import { supabase } from '../../auth/supabaseClient.js'

const BLANK = { name: '', email: '', password: '', headline: '' }

export default function OnboardMentorPage() {
  const [form, setForm] = useState(BLANK)
  const [photoFile, setPhotoFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(null)

  const [skillTags, setSkillTags] = useState([])
  const [tagInput, setTagInput] = useState('')

  const { data: existingTags = [] } = useQuery({
    queryKey: ['skill-tags'],
    queryFn: listSkillTags,
  })

  const suggestions = useMemo(() => {
    const query = tagInput.trim().toLowerCase()
    if (!query) return []
    return existingTags
      .filter((t) => t.name.toLowerCase().includes(query))
      .filter((t) => !skillTags.some((s) => s.toLowerCase() === t.name.toLowerCase()))
      .slice(0, 6)
  }, [tagInput, existingTags, skillTags])

  function addTag(rawName) {
    const name = rawName.trim()
    if (!name) return
    setSkillTags((prev) =>
      prev.some((t) => t.toLowerCase() === name.toLowerCase()) ? prev : [...prev, name]
    )
    setTagInput('')
  }

  function removeTag(name) {
    setSkillTags((prev) => prev.filter((t) => t !== name))
  }

  function handleTagInputKeyDown(e) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addTag(tagInput)
    } else if (e.key === 'Backspace' && !tagInput && skillTags.length) {
      removeTag(skillTags[skillTags.length - 1])
    }
  }

  const onboardM = useMutation({
    mutationFn: async () => {
      let photo_url
      if (photoFile) {
        setUploading(true)
        const path = `mentors/${Date.now()}-${photoFile.name}`
        const { error: upErr } = await supabase.storage
          .from('profile_photos')
          .upload(path, photoFile)
        setUploading(false)
        if (upErr) throw new Error(upErr.message)
        photo_url = supabase.storage.from('profile_photos').getPublicUrl(path).data.publicUrl
      }
      return onboardMentor({
        name: form.name,
        email: form.email,
        password: form.password,
        photo_url,
        headline: form.headline || undefined,
        skill_tags: skillTags,
      })
    },
    onSuccess: (data) => {
      setSuccess(data)
      setError('')
      setForm(BLANK)
      setPhotoFile(null)
      setSkillTags([])
      setTagInput('')
    },
    onError: (err) => setError(err.message),
  })

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    setSuccess(null)
    onboardM.mutate()
  }

  return (
    <DashboardLayout>
      <p className="eyebrow mb-2">Admin</p>
      <h1 className="font-display text-3xl mb-8">Onboard mentor</h1>

      <Card className="p-6 max-w-xl">
        {error && <Alert tone="danger" className="mb-4">{error}</Alert>}
        {success && (
          <Alert tone="success" className="mb-4">
            Mentor account created for {success.name} ({success.email}).
            {success.skill_tags?.length > 0 && (
              <> Skills: {success.skill_tags.join(', ')}.</>
            )}
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <Input
            label="Full name"
            required
            value={form.name}
            onChange={(e) => update('name', e.target.value)}
          />
          <Input
            label="Email"
            type="email"
            required
            value={form.email}
            onChange={(e) => update('email', e.target.value)}
          />
          <Input
            label="Temporary password"
            type="password"
            minLength={8}
            required
            value={form.password}
            onChange={(e) => update('password', e.target.value)}
          />
          <Input
            label="Headline (optional)"
            placeholder="e.g. Ex-founder, growth marketing"
            value={form.headline}
            onChange={(e) => update('headline', e.target.value)}
          />

          <div className="flex flex-col gap-2">
            <label className="eyebrow">Photo (optional)</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
              className="text-sm text-muted file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-surface-2 file:text-text file:text-sm"
            />
            {photoFile && <p className="text-xs text-muted">{photoFile.name}</p>}
          </div>

          <div className="flex flex-col gap-2 relative">
            <label className="eyebrow">Skills (optional)</label>
            {skillTags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-1">
                {skillTags.map((name) => (
                  <Badge key={name} tone="accent" className="cursor-pointer" >
                    {name}
                    <button
                      type="button"
                      onClick={() => removeTag(name)}
                      aria-label={`Remove ${name}`}
                      className="ml-1 hover:text-danger"
                    >
                      &times;
                    </button>
                  </Badge>
                ))}
              </div>
            )}
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleTagInputKeyDown}
              placeholder="Type a skill and press Enter (e.g. Growth Marketing)"
              className="w-full bg-surface-2 border border-border rounded-md px-4 py-3 text-sm text-text focus-ring outline-none"
            />
            <p className="text-xs text-muted">
              New skills you type here will be created automatically — no need to pick from an existing list.
            </p>
            {suggestions.length > 0 && (
              <div className="absolute top-full mt-1 w-full bg-surface border border-border rounded-md shadow-xl z-10 overflow-hidden">
                {suggestions.map((tag) => (
                  <button
                    type="button"
                    key={tag.id}
                    onClick={() => addTag(tag.name)}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-surface-2 transition"
                  >
                    {tag.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <Button type="submit" loading={onboardM.isPending || uploading} className="self-start">
            Create mentor account
          </Button>
        </form>
      </Card>
    </DashboardLayout>
  )
}
