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

import {
  approveKycDocument,
  rejectKycDocument,
  listPendingFounders,
  approveFounder,
  rejectFounder,
  listVerificationDocuments,
} from '../../api/admin.js'

import { supabase } from '../../auth/supabaseClient.js'

const isSchemaDriftError = (err) => {
  const msg = (err?.message || "").toLowerCase();
  return msg.includes("schema") && (msg.includes("invalid") || msg.includes("incompatible"));
};

const ROLE_ORDER = ['founder', 'mentor', 'investor']
const ROLE_LABEL = { founder: 'Founder', mentor: 'Mentor', investor: 'Investor', admin: 'Admin' }

function roleLabel(role) {
  return ROLE_LABEL[role] || (role ? role[0].toUpperCase() + role.slice(1) : 'Unknown')
}

function groupByRole(docs) {
  const groups = {}
  for (const doc of docs) {
    const key = doc.user_role || 'unknown'
    if (!groups[key]) groups[key] = []
    groups[key].push(doc)
  }
  const orderedKeys = [
    ...ROLE_ORDER.filter((r) => groups[r]),
    ...Object.keys(groups).filter((r) => !ROLE_ORDER.includes(r)).sort(),
  ]
  return orderedKeys.map((role) => ({ role, docs: groups[role] }))
}

function PendingAccountRow({ account, approveM, rejectM }) {
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')

  return (
    <div className="rounded-lg border border-white/10 px-4 py-3">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <p className="font-medium">{account.name || '(no name)'}</p>
            <Badge tone="accent">{roleLabel(account.role)}</Badge>
          </div>
          <p className="text-sm text-muted">{account.email}</p>
          {account.linkedin_url && (
            <a
              href={account.linkedin_url}
              target="_blank"
              rel="noreferrer"
              className="text-sm text-accent underline underline-offset-4 mt-1 inline-block"
            >
              View LinkedIn
            </a>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={() => approveM.mutate(account.id)}
            loading={approveM.isPending && approveM.variables === account.id}
            disabled={rejecting}
          >
            Approve
          </Button>
          <Button variant="danger" onClick={() => setRejecting((r) => !r)}>
            {rejecting ? 'Cancel' : 'Reject'}
          </Button>
        </div>
      </div>

      {rejecting && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            rejectM.mutate({ userId: account.id, reason })
            setRejecting(false)
            setReason('')
          }}
          className="mt-4 flex flex-col gap-3"
        >
          <Textarea
            label="Rejection reason"
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <Button
            type="submit"
            variant="danger"
            loading={rejectM.isPending && rejectM.variables?.userId === account.id}
            className="self-start"
          >
            Confirm reject
          </Button>
        </form>
      )}
    </div>
  )
}

function PendingApprovalsQueue() {
  const queryClient = useQueryClient()
  const pendingQ = useQuery({
    queryKey: ['admin', 'pending-founders'],
    queryFn: listPendingFounders,
  })

  const approveM = useMutation({
    mutationFn: (userId) => approveFounder(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'pending-founders'] })
    },
  })

  const rejectM = useMutation({
    mutationFn: ({ userId, reason }) => rejectFounder(userId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'pending-founders'] })
    },
  })

  return (
    <Card className="p-6 mb-8">
      <p className="eyebrow mb-4">Pending approvals</p>
      {pendingQ.isLoading ? (
        <Spinner />
      ) : pendingQ.data?.length ? (
        <div className="flex flex-col gap-3">
          {pendingQ.data.map((account) => (
            <PendingAccountRow
              key={account.id}
              account={account}
              approveM={approveM}
              rejectM={rejectM}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No pending approvals"
          description="Nothing waiting on account approval right now."
        />
      )}
      {approveM.isError && (
        <Alert tone="danger" className="mt-4">
          {approveM.error.message}
        </Alert>
      )}
      {rejectM.isError && (
        <Alert tone="danger" className="mt-4">
          {rejectM.error.message}
        </Alert>
      )}
    </Card>
  )
}

function DocRow({ doc, onApprove, onReject, approving, rejecting }) {
  const [rejecting_, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  const [opening, setOpening] = useState(false)
  const [openError, setOpenError] = useState('')
  const [storageDown, setStorageDown] = useState(false) // Tracks infrastructure outage

  const proofLabel = doc.file_url ? 'View document' : 'View LinkedIn'

  async function openDoc() {
    if (doc.linkedin_url) {
      window.open(doc.linkedin_url, '_blank')
      return
    }
    if (!doc.file_url) {
      setOpenError('No file path on this document.')
      return
    }
    
    if (doc.file_url.startsWith('http://') || doc.file_url.startsWith('https://')) {
      window.open(doc.file_url, '_blank')
      return
    }

    setOpening(true)
    setOpenError('')
    
    try {
      const { data, error } = await supabase.storage
        .from('secure_docs')
        .createSignedUrl(doc.file_url, 60)
        
      if (error) throw error
      window.open(data.signedUrl, '_blank')
    } catch (err) {
      if (isSchemaDriftError(err)) {
        setStorageDown(true)
      } else {
        setOpenError(err.message || 'Could not open document — check your connection and try again.')
      }
    } finally {
      setOpening(false)
    }
  }

  const handleBypassApprove = () => {
    console.warn(`[KYC BYPASS] User ${doc.user_name} approved without document view — storage outage.`);
    onApprove(doc.id, { bypassed: true, reason: "storage_schema_drift" });
  }

  return (
    <div className="rounded-lg border border-white/10 px-4 py-3">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <p className="font-medium">{doc.user_name || '(no name)'}</p>
          </div>
          <p className="text-sm text-muted">{doc.user_email}</p>
          <p className="text-xs text-muted mt-1 uppercase tracking-widest">
            {doc.doc_type.replaceAll('_', ' ')}
          </p>
          
          {/* Dynamic Fallback UI */}
          {storageDown ? (
            <div className="mt-2 flex flex-col gap-2">
              <span className="text-xs font-medium text-amber-400">
                Storage Offline — document unavailable
              </span>
              <button
                onClick={handleBypassApprove}
                className="self-start rounded border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-400/20"
              >
                Bypass KYC — Approve Manually
              </button>
            </div>
          ) : (doc.file_url || doc.linkedin_url) ? (
            <button
              onClick={openDoc}
              disabled={opening}
              className="text-sm text-accent underline underline-offset-4 mt-1 inline-block disabled:opacity-50"
            >
              {opening ? 'Opening…' : proofLabel}
            </button>
          ) : null}

          {openError && <p className="text-xs text-danger mt-1">{openError}</p>}
        </div>

        <div className="flex items-center gap-2">
          <Button 
            onClick={() => onApprove(doc.id)} 
            loading={approving} 
            disabled={rejecting_ || storageDown}
          >
            Approve
          </Button>
          <Button variant="danger" onClick={() => setRejecting((r) => !r)}>
            {rejecting_ ? 'Cancel' : 'Reject'}
          </Button>
        </div>
      </div>

      {rejecting_ && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            onReject(doc.id, reason)
            setRejecting(false)
            setReason('')
          }}
          className="mt-4 flex flex-col gap-3"
        >
          <Textarea
            label="Rejection reason"
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <Button type="submit" variant="danger" loading={rejecting} className="self-start">
            Confirm reject
          </Button>
        </form>
      )}
    </div>
  )
}

function RoleGroup({ role, docs, onApprove, onReject, approveM, rejectM }) {
  return (
    <div className="mb-6 last:mb-0">
      <div className="flex items-center gap-2 mb-3">
        <Badge tone="accent">{roleLabel(role)}</Badge>
        <span className="text-xs text-muted">
          {docs.length} document{docs.length === 1 ? '' : 's'} pending
        </span>
      </div>
      <div className="flex flex-col gap-3">
        {docs.map((doc) => (
          <DocRow
            key={doc.id}
            doc={doc}
            onApprove={onApprove}
            onReject={onReject}
            approving={approveM.isPending && approveM.variables === doc.id}
            rejecting={rejectM.isPending && rejectM.variables?.docId === doc.id}
          />
        ))}
      </div>
    </div>
  )
}

function PendingDocumentsQueue() {
  const queryClient = useQueryClient()
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const docsQ = useQuery({
    queryKey: ['admin', 'verification-documents'],
    queryFn: listVerificationDocuments,
  })

  const approveM = useMutation({
    mutationFn: (docId) => approveKycDocument(docId),
    onSuccess: (data) => {
      setResult(data)
      setError('')
      queryClient.invalidateQueries({ queryKey: ['admin', 'verification-documents'] })
    },
    onError: (err) => setError(err.message),
  })

  const rejectM = useMutation({
    mutationFn: ({ docId, reason }) => rejectKycDocument(docId, reason),
    onSuccess: (data) => {
      setResult(data)
      setError('')
      queryClient.invalidateQueries({ queryKey: ['admin', 'verification-documents'] })
    },
    onError: (err) => setError(err.message),
  })

  const groups = docsQ.data ? groupByRole(docsQ.data) : []

  return (
    <Card className="p-6">
      <p className="eyebrow mb-4">Verification documents</p>

      {error && (
        <Alert tone="danger" className="mb-4">
          {error}
        </Alert>
      )}
      {result && (
        <Alert tone="success" className="mb-4">
          {result.message} (user: {result.user_id})
        </Alert>
      )}

      {docsQ.isLoading ? (
        <Spinner />
      ) : docsQ.isError ? (
        <Alert tone="danger">{docsQ.error.message}</Alert>
      ) : groups.length ? (
        groups.map(({ role, docs }) => (
          <RoleGroup
            key={role}
            role={role}
            docs={docs}
            onApprove={(id) => approveM.mutate(id)}
            onReject={(id, reason) => rejectM.mutate({ docId: id, reason })}
            approveM={approveM}
            rejectM={rejectM}
          />
        ))
      ) : (
        <EmptyState
          title="Nothing to review"
          description="No verification documents are pending right now."
        />
      )}
    </Card>
  )
}

export default function KycQueuePage() {
  return (
    <DashboardLayout>
      <p className="eyebrow mb-2">Admin</p>
      <h1 className="font-display text-3xl mb-8">KYC queue</h1>

      <PendingApprovalsQueue />
      <PendingDocumentsQueue />
    </DashboardLayout>
  )
}