import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import DashboardLayout from '../../components/layout/DashboardLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import Select from '../../components/ui/Select.jsx'
import Button from '../../components/ui/Button.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { listApplications, decideApplication } from '../../api/applications.js'

const TONE = { accepted: 'success', rejected: 'danger', waitlisted: 'accent', pending: 'neutral' }
const STATUSES = ['', 'pending', 'accepted', 'rejected', 'waitlisted']

export default function ApplicationsQueuePage() {
  const [status, setStatus] = useState('')
  const queryClient = useQueryClient()

  const appsQ = useQuery({
    queryKey: ['applications', 'all', status],
    queryFn: () => listApplications(status || undefined),
  })

  const decideM = useMutation({
    mutationFn: ({ id, decision }) => decideApplication(id, decision),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['applications', 'all'] }),
  })

  return (
    <DashboardLayout>
      <p className="eyebrow mb-2">Admin</p>
      <h1 className="font-display text-3xl mb-8">Applications queue</h1>

      <div className="max-w-xs mb-6">
        <Select label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s === '' ? 'All statuses' : s}
            </option>
          ))}
        </Select>
      </div>

      {appsQ.isLoading ? (
        <Spinner />
      ) : appsQ.data?.length ? (
        <div className="flex flex-col gap-3 max-w-2xl">
          {appsQ.data.map((a) => (
            <Card key={a.id} className="p-5 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">{a.cohort_name}</p>
                <p className="text-xs text-muted mt-1">Founder: {a.founder_id}</p>
              </div>
              <div className="flex items-center gap-3">
                <Badge tone={TONE[a.status] || 'neutral'}>{a.status}</Badge>
                {a.status === 'pending' && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={decideM.isPending}
                      onClick={() => decideM.mutate({ id: a.id, decision: 'accepted' })}
                    >
                      Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={decideM.isPending}
                      onClick={() => decideM.mutate({ id: a.id, decision: 'waitlisted' })}
                    >
                      Waitlist
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      loading={decideM.isPending}
                      onClick={() => decideM.mutate({ id: a.id, decision: 'rejected' })}
                    >
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="No applications" description="No applications match this filter yet." />
      )}
    </DashboardLayout>
  )
}
