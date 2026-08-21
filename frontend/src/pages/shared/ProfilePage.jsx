import { useEffect, useMemo, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import DashboardLayout from '../../components/layout/DashboardLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import Input from '../../components/ui/Input.jsx'
import Textarea from '../../components/ui/Textarea.jsx'
import Select from '../../components/ui/Select.jsx'
import Button from '../../components/ui/Button.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import { useAuth } from '../../auth/useAuth.js'
import { updateMyProfile } from '../../api/profiles.js'
import { submitVerificationDocument, myVerificationDocuments } from '../../api/verification.js'
import { listSkillTags } from '../../api/founders.js'
import { supabase } from '../../auth/supabaseClient.js'
import Avatar from '../../components/ui/Avatar.jsx'

const STARTUP_STAGE_OPTIONS = [
  { value: 'idea', label: 'Idea' },
  { value: 'mvp', label: 'MVP' },
  { value: 'early_revenue', label: 'Early revenue' },
  { value: 'growth', label: 'Growth' },
]

const DOC_TYPES_BY_ROLE = {
  founder: [
    { value: 'business_reg', label: 'Business registration document' },
    { value: 'college_id', label: 'College / student ID' },
    { value: 'linkedin', label: 'LinkedIn profile' },
  ],
  investor: [
    { value: 'accreditation_proof', label: 'Accredited investor proof' },
    { value: 'business_reg', label: 'Business / fund registration document' },
    { value: 'linkedin', label: 'LinkedIn profile' },
  ],
  mentor: [
    { value: 'experience_document', label: 'Proof of experience (resume, offer letter, certificate)' },
    { value: 'linkedin', label: 'LinkedIn profile' },
  ],
}

function VerificationProofCard({ role }) {
  const DOC_TYPES = DOC_TYPES_BY_ROLE[role] || DOC_TYPES_BY_ROLE.founder
  const queryClient = useQueryClient()
  const [docType, setDocType] = useState(DOC_TYPES[0].value)
  const [linkedinUrl, setLinkedinUrl] = useState('')
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const docsQ = useQuery({
    queryKey: ['verification-documents', 'mine'],
    queryFn: myVerificationDocuments,
  })

  const submitM = useMutation({
    mutationFn: async () => {
      let file_url
      if (docType !== 'linkedin') {
        if (!file) throw new Error('Choose a file to upload')
        setUploading(true)
        const { data: userData } = await supabase.auth.getUser()
        const path = `verification/${userData.user.id}/${Date.now()}-${file.name}`
        const { data: uploadData, error: upErr } = await supabase.storage
          .from('secure_docs')
          .upload(path, file)
        setUploading(false)
        if (upErr) throw new Error(upErr.message)
        file_url = uploadData.path
      }

      return submitVerificationDocument({
        doc_type: docType,
        file_url,
        linkedin_url: docType === 'linkedin' ? linkedinUrl : undefined,
      })
    },
    onSuccess: () => {
      setSuccess('Submitted — an admin will review it shortly.')
      setError('')
      setFile(null)
      setLinkedinUrl('')
      queryClient.invalidateQueries({ queryKey: ['verification-documents', 'mine'] })
    },
    onError: (err) => {
      setError(err.message)
      setSuccess('')
    },
  })

  const LINKEDIN_PATTERN = /^https:\/\/(www\.)?linkedin\.com\/.+/i

  function handleSubmit(e) {
    e.preventDefault()
    setSuccess('')
    setError('')
    if (docType === 'linkedin' && !LINKEDIN_PATTERN.test(linkedinUrl.trim())) {
      setError('Enter a full LinkedIn profile URL, e.g. https://www.linkedin.com/in/yourname')
      return
    }
    submitM.mutate()
  }

  return (
    <Card className="p-6 max-w-xl mt-6">
      <p className="eyebrow mb-4">Verification proof</p>

      {docsQ.data?.length > 0 && (
        <div className="flex flex-col gap-2 mb-6">
          {docsQ.data.map((doc) => (
            <div
              key={doc.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-white/10 px-4 py-2.5"
            >
              <p className="text-sm">
                {DOC_TYPES.find((t) => t.value === doc.doc_type)?.label || doc.doc_type}
              </p>
              <Badge
                tone={
                  doc.status === 'verified' ? 'success' : doc.status === 'rejected' ? 'danger' : 'neutral'
                }
              >
                {doc.status}
              </Badge>
            </div>
          ))}
        </div>
      )}

      {error && <Alert tone="danger" className="mb-4">{error}</Alert>}
      {success && <Alert tone="success" className="mb-4">{success}</Alert>}

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div>
          <label className="eyebrow mb-2 block">Proof type</label>
          <select
            value={docType}
            onChange={(e) => setDocType(e.target.value)}
            className="w-full bg-surface-2 border border-border rounded-md px-4 py-3 text-sm text-text focus-ring outline-none"
          >
            {DOC_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        {docType === 'linkedin' ? (
          <div>
            <Input
              label="LinkedIn profile URL"
              type="url"
              required
              placeholder="https://www.linkedin.com/in/yourname"
              pattern="https://(www\.)?linkedin\.com/.+"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
            />
            <p className="text-xs text-muted mt-1">
              Paste the full profile URL — an admin checks it manually before you're verified.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <label className="eyebrow">
              {docType === 'college_id' ? 'Upload student ID (front, clearly legible)' : 'Upload file'}
            </label>
            <input
              type="file"
              accept=".pdf,image/*"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="text-sm text-muted file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-surface-2 file:text-text file:text-sm"
            />
            {file && <p className="text-xs text-muted">{file.name}</p>}
            <p className="text-xs text-muted">An admin reviews this before you're verified.</p>
          </div>
        )}

        <Button type="submit" loading={submitM.isPending || uploading} className="self-start">
          Submit for review
        </Button>
      </form>
    </Card>
  )
}

function MentorProfileCard({ profile, refreshProfile }) {
  const [headline, setHeadline] = useState(profile.headline || '')
  const [photoFile, setPhotoFile] = useState(null)
  const [skillTags, setSkillTags] = useState(profile.skill_tags || [])
  const [tagInput, setTagInput] = useState('')
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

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

  async function handleSave(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    setSaving(true)
    try {
      let photo_url
      if (photoFile) {
        setUploading(true)
        const { data: userData } = await supabase.auth.getUser()
        const path = `mentors/${userData.user.id}/${Date.now()}-${photoFile.name}`
        const { error: upErr } = await supabase.storage.from('profile_photos').upload(path, photoFile)
        setUploading(false)
        if (upErr) throw new Error(upErr.message)
        photo_url = supabase.storage.from('profile_photos').getPublicUrl(path).data.publicUrl
      }

      await updateMyProfile({
        headline: headline || undefined,
        photo_url,
        skill_tags: skillTags,
      })
      await refreshProfile()
      setSuccess('Profile updated.')
      setPhotoFile(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="p-6 max-w-xl">
      <p className="eyebrow mb-4">Mentor profile</p>

      {error && <Alert tone="danger" className="mb-4">{error}</Alert>}
      {success && <Alert tone="success" className="mb-4">{success}</Alert>}

      <form onSubmit={handleSave} className="flex flex-col gap-5">
        <Input
          label="Headline"
          placeholder="e.g. Ex-founder, growth marketing — helps founders judge fit at a glance"
          value={headline}
          onChange={(e) => setHeadline(e.target.value)}
        />

        <div className="flex flex-col gap-2">
          <label className="eyebrow">Photo</label>
          {!photoFile && (
            <Avatar src={profile.photo_url} name={profile.name} size="lg" />
            )}
            <input
          type="file"
          accept="image/*"
          onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
          className="text-sm text-muted file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-surface-2 file:text-text file:text-sm"/>
          {photoFile && <p className="text-xs text-muted">{photoFile.name}</p>}
          </div>

        <div className="flex flex-col gap-2 relative">
          <label className="eyebrow">Skill tags</label>
          <p className="text-xs text-muted -mt-1">
            Shown to founders on skill-gap requests, so they know what to ask you for.
          </p>
          {skillTags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-1">
              {skillTags.map((name) => (
                <Badge key={name} tone="accent">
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

        <Button type="submit" loading={saving || uploading} className="self-start">
          Save changes
        </Button>
      </form>
    </Card>
  )
}

export default function ProfilePage() {
  const { profile, refreshProfile } = useAuth()
  const [form, setForm] = useState({
    startup_name: '',
    idea_summary: '',
    stage: '',
    sector: '',
    phone_number:'',
    photo_url:'',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [photoFile, setPhotoFile] = useState(null)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    if (profile) {
      setForm((prev) => ({
        startup_name: profile.startup_name || prev.startup_name || '',
        idea_summary: profile.idea_summary || prev.idea_summary || '',
        stage: profile.stage || prev.stage || '',
        sector: profile.sector || prev.sector || '',
        phone_number: profile.phone_number || prev.phone_number || '',
        headline: profile.headline || prev.headline || '',
        photo_url: profile.photo_url || prev.photo_url || '',
      }))
    }
  }, [profile])

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }))
  }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      let photo_url = form.photo_url
      if (photoFile) {
        setUploading(true)
        const { data: userData } = await supabase.auth.getUser()
        const path = `users/${userData.user.id}/${Date.now()}-${photoFile.name}`
        const { error: upErr } = await supabase.storage
          .from('profile_photos')
          .upload(path, photoFile)
        setUploading(false)
        if (upErr) throw new Error(upErr.message)
        photo_url = supabase.storage
          .from('profile_photos')
          .getPublicUrl(path).data.publicUrl
      }

      const updated = await updateMyProfile({
        ...form,
        photo_url,
      })
      await refreshProfile()

      if (updated) {
        setForm((prev) => ({
          ...prev,
          ...updated,
          photo_url: photo_url || prev.photo_url,
        }))
      }

      setPhotoFile(null)
      setSuccess('Profile updated successfully.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
      setUploading(false)
    }
  }

  if (!profile) return null

  return (
    <DashboardLayout>
      <p className="eyebrow mb-2">Profile</p>
      <h1 className="font-display text-3xl mb-8">{profile.name}</h1>

      <Card className="p-6 max-w-xl mb-6">
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <Badge tone="accent">{profile.role}</Badge>
          <Badge tone={profile.verification_status === 'verified' ? 'success' : 'neutral'}>
            {profile.verification_status}
          </Badge>
        </div>
        <dl className="grid grid-cols-[100px_1fr] gap-y-3 text-sm">
          <dt className="text-muted">Email</dt>
          <dd>{profile.email}</dd>
          {profile.execution_score != null && (
            <>
              <dt className="text-muted">Execution</dt>
              <dd>{profile.execution_score}/100</dd>
            </>
          )}
        </dl>
      </Card>

      <Card className="p-6 max-w-xl mb-6">
        <p className="eyebrow mb-4">Profile & Startup Information</p>

        {error && <Alert tone="danger" className="mb-4">{error}</Alert>}
        {success && <Alert tone="success" className="mb-4">{success}</Alert>}

        <form onSubmit={handleSave} className="flex flex-col gap-5">
          <Input
            label="Phone number"
            type="tel"
            placeholder="+1 234 567 8900"
            value={form.phone_number}
            onChange={(e) => update('phone_number', e.target.value)}
          />

          {profile.role === 'investor' && (
            <Input
              label="Headline"
              placeholder="e.g. Seed investor focused on fintech"
              value={form.headline}
              onChange={(e) => update('headline', e.target.value)}
            />
          )}
          
          <div className="flex flex-col gap-2">
            <label className="eyebrow">Profile Photo</label>
            {!photoFile && (
              <Avatar src={form.photo_url} name={profile.name} size="lg" />
              )}
            <input type="file" accept="image/*"
            onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
            className="text-sm text-muted file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-surface-2 file:text-text file:text-sm cursor-pointer"/>
            {photoFile && <p className="text-xs text-muted">{photoFile.name}</p>}
            </div>

          {profile.role === 'founder' && (
            <>
              <div className="border-t border-white/10 pt-4 mt-2">
                <p className="eyebrow mb-4">Startup Details</p>
              </div>
              <Input
                label="Startup name"
                value={form.startup_name}
                onChange={(e) => update('startup_name', e.target.value)}
              />
              <Textarea
                label="Idea summary"
                value={form.idea_summary}
                onChange={(e) => update('idea_summary', e.target.value)}
              />
              <Select
                label="Stage"
                value={form.stage}
                onChange={(e) => update('stage', e.target.value)}
              >
                <option value="" disabled>
                  Select a stage
                </option>
                {STARTUP_STAGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
              <Input
                label="Sector"
                placeholder="e.g. Fintech, Healthtech"
                value={form.sector}
                onChange={(e) => update('sector', e.target.value)}
              />
            </>
          )}

          <Button type="submit" loading={saving || uploading} className="self-start mt-2">
            Save all changes
          </Button>
        </form>
      </Card>
      
      {profile.role === 'mentor' && (
        <MentorProfileCard profile={profile} refreshProfile={refreshProfile} />
      )}

      {(profile.role === 'founder' || profile.role === 'investor' || profile.role === 'mentor') && (
        <VerificationProofCard role={profile.role} />
      )}
    </DashboardLayout>
  )
}