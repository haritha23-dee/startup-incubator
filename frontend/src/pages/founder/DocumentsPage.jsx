import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import DashboardLayout from '../../components/layout/DashboardLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import Input from '../../components/ui/Input.jsx'
import Select from '../../components/ui/Select.jsx'
import Button from '../../components/ui/Button.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { supabase } from '../../auth/supabaseClient.js'
import { useAuth } from '../../auth/useAuth.js'
import { myDocuments, uploadDocumentMetadata } from '../../api/documents.js'

const DOC_TYPES = ['pitch_deck', 'business_plan', 'report', 'other']

export default function DocumentsPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const docsQ = useQuery({ queryKey: ['documents', 'mine'], queryFn: myDocuments })
  const [docType, setDocType] = useState('pitch_deck')
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  const saveMetaM = useMutation({
    mutationFn: uploadDocumentMetadata,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents', 'mine'] })
      setFile(null)
      setError('')
    },
    onError: (err) => setError(err.message),
  })

  async function handleUpload(e) {
    e.preventDefault()
    if (!file) return
    setUploading(true)
    setError('')

    try {
      const path = `${user.id}/${Date.now()}-${file.name}`
      const { error: uploadError } = await supabase.storage
        .from('secure_docs')
        .upload(path, file)

      if (uploadError) throw uploadError

      const { data: signed, error: signedError } = await supabase.storage
        .from('secure_docs')
        .createSignedUrl(path, 60 * 60 * 24 * 365)

      if (signedError) throw signedError

      await saveMetaM.mutateAsync({
        doc_type: docType,
        file_url: signed.signedUrl,
        version: 1,
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <DashboardLayout>
      <p className="eyebrow mb-2">Founder</p>
      <h1 className="font-display text-3xl mb-8">Documents</h1>

      <Card className="p-6 max-w-xl mb-8">
        <p className="eyebrow mb-4">Upload a document</p>
        {error && <Alert tone="danger" className="mb-4">{error}</Alert>}
        <form onSubmit={handleUpload} className="flex flex-col gap-5">
          <Select label="Document type" value={docType} onChange={(e) => setDocType(e.target.value)}>
            {DOC_TYPES.map((t) => (
              <option key={t} value={t}>
                {t.replace('_', ' ')}
              </option>
            ))}
          </Select>
          <Input
            label="File"
            type="file"
            required
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
          <Button type="submit" loading={uploading} className="self-start">
            Upload
          </Button>
        </form>
      </Card>

      <p className="eyebrow mb-4">Your documents</p>
      {docsQ.isLoading ? (
        <Spinner />
      ) : docsQ.data?.length ? (
        <div className="flex flex-col gap-3 max-w-2xl">
          {docsQ.data.map((d) => (
            <Card key={d.id} className="p-5 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium capitalize">{d.doc_type.replace('_', ' ')}</p>
                <p className="text-xs text-muted mt-1">v{d.version}</p>
              </div>
              <a
                href={d.file_url}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-accent hover:underline"
              >
                Open
              </a>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="No documents uploaded" description="Upload your pitch deck or business plan to share with mentors and investors." />
      )}
    </DashboardLayout>
  )
}
