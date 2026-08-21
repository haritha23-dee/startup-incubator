import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import DashboardLayout from '../../components/layout/DashboardLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import Select from '../../components/ui/Select.jsx'
import Button from '../../components/ui/Button.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { myApplications, applyToProgram } from '../../api/applications.js'
import { listCohorts } from '../../api/cohorts.js'

const TONE = { accepted: 'success', rejected: 'danger', waitlisted: 'accent', pending: 'neutral' }

export default function ApplicationsPage() {
  const queryClient = useQueryClient()
  const appsQ = useQuery({ queryKey: ['applications', 'mine'], queryFn: myApplications })
  const cohortsQ = useQuery({ queryKey: ['cohorts', 'open'], queryFn: listCohorts })
  const [cohortName, setCohortName] = useState('')
  const [error, setError] = useState('')

  const applyM = useMutation({
    mutationFn: applyToProgram,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications', 'mine'] })
      setCohortName('')
      setError('')
    },
    onError: (err) => setError(err.message),
  })

  function handleSubmit(e) {
    e.preventDefault()
    applyM.mutate(cohortName)
  }

  return (
    <DashboardLayout>
      <p className="eyebrow mb-2">Founder</p>
      <h1 className="font-display text-3xl mb-8">Applications</h1>

      <Card className="p-6 max-w-xl mb-8">
        <p className="eyebrow mb-4">Apply to a cohort</p>
        {error && <Alert tone="danger" className="mb-4">{error}</Alert>}
        {!cohortsQ.isLoading && !cohortsQ.data?.length && (
          <Alert tone="neutral" className="mb-4">
            No cohorts are open for applications right now — check back later.
          </Alert>
        )}
        <form onSubmit={handleSubmit} className="flex items-end gap-3">
          <div className="flex-1">
            <Select
              label="Cohort"
              required
              disabled={!cohortsQ.data?.length}
              value={cohortName}
              onChange={(e) => setCohortName(e.target.value)}
            >
              <option value="" disabled>
                {cohortsQ.isLoading ? 'Loading cohorts...' : 'Select a cohort'}
              </option>
              {cohortsQ.data?.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <Button type="submit" loading={applyM.isPending} disabled={!cohortName}>
            Apply
          </Button>
        </form>
      </Card>

      <p className="eyebrow mb-4">Your applications</p>
      {appsQ.isLoading ? (
        <Spinner />
      ) : appsQ.data?.length ? (
        <div className="flex flex-col gap-3 max-w-2xl">
          {appsQ.data.map((a) => (
            <Card key={a.id} className="p-5 flex items-center justify-between">
              <p className="text-sm font-medium">{a.cohort_name}</p>
              <Badge tone={TONE[a.status] || 'neutral'}>{a.status}</Badge>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="No applications yet" description="Apply to a cohort above to get the process started." />
      )}
    </DashboardLayout>
  )
}
