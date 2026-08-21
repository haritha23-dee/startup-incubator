import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import DashboardLayout from '../../components/layout/DashboardLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import Button from '../../components/ui/Button.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Select from '../../components/ui/Select.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { listSkillGapRequests } from '../../api/admin.js'
import { listVerifiedMentors, assignMentorToGap, listActiveAssignments } from '../../api/admin.js'
import { UserOverviewModal } from './UserManagementPage.jsx'

function AssignRow({ gap, mentors, mentorsLoading }) {
  const [mentorId, setMentorId] = useState('')
  const queryClient = useQueryClient()

  const assignM = useMutation({
    mutationFn: () => assignMentorToGap(gap.id, mentorId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-skill-gaps-open'] })
      queryClient.invalidateQueries({ queryKey: ['admin-active-assignments'] })
    },
  })

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 py-4 border-b border-border last:border-0">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium">
          {gap.founder_name} <span className="text-muted">wants help with</span>{' '}
          <Badge tone="accent">{gap.skill_tag_name}</Badge>
        </p>
        <p className="text-xs text-muted mt-1 line-clamp-2">{gap.description}</p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Select
          value={mentorId}
          onChange={(e) => setMentorId(e.target.value)}
          className="min-w-[220px]"
        >
          <option value="">
            {mentorsLoading ? 'Loading mentors…' : mentors.length ? 'Select verified mentor' : 'No verified mentors'}
          </option>
          {mentors.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} — {m.active_load} active{m.skill_tags.length ? ` · ${m.skill_tags.join(', ')}` : ''}
            </option>
          ))}
        </Select>
        <Button
          size="sm"
          disabled={!mentorId}
          loading={assignM.isPending}
          onClick={() => assignM.mutate()}
        >
          Assign
        </Button>
      </div>
      {assignM.isError && (
        <p className="text-xs text-danger w-full">{assignM.error.message}</p>
      )}
    </div>
  )
}

function OpenRequestsSection() {
  const { data: gaps = [], isLoading: gapsLoading, error: gapsError } = useQuery({
    queryKey: ['admin-skill-gaps-open'],
    queryFn: () => listSkillGapRequests({ status: 'open' }),
  })
  const { data: mentors = [], isLoading: mentorsLoading } = useQuery({
    queryKey: ['admin-mentors-verified'],
    queryFn: listVerifiedMentors,
  })

  return (
    <Card className="p-6 mb-8">
      <p className="eyebrow mb-1">Open skill-gap requests</p>
      <p className="text-sm text-muted mb-4">
        Manually pair a verified mentor with a founder's open request. The founder and mentor
        each get a notification with the match context as soon as you assign.
      </p>

      {gapsLoading && <Spinner />}
      {gapsError && <Alert tone="danger">{gapsError.message}</Alert>}
      {!gapsLoading && !gapsError && gaps.length === 0 && (
        <EmptyState title="No open requests" description="Every skill-gap request currently has a mentor." />
      )}

      {gaps.map((gap) => (
        <AssignRow key={gap.id} gap={gap} mentors={mentors} mentorsLoading={mentorsLoading} />
      ))}
    </Card>
  )
}

function ActiveAssignmentsSection({ onSelectUser }) {
  const { data: assignments = [], isLoading, error } = useQuery({
    queryKey: ['admin-active-assignments'],
    queryFn: listActiveAssignments,
  })

  return (
    <Card className="p-6">
      <p className="eyebrow mb-4">Active assignments</p>

      {isLoading && <Spinner />}
      {error && <Alert tone="danger">{error.message}</Alert>}
      {!isLoading && !error && assignments.length === 0 && (
        <EmptyState title="No active assignments yet" />
      )}

      {assignments.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted border-b border-border">
                <th className="py-2 pr-4 font-medium">Founder</th>
                <th className="py-2 pr-4 font-medium">Mentor</th>
                <th className="py-2 pr-4 font-medium">Source</th>
              </tr>
            </thead>
            <tbody>
              {assignments.map((a) => (
                <tr key={a.id} className="border-b border-border last:border-0">
                  <td
                    className="py-2.5 pr-4 cursor-pointer hover:text-accent transition"
                    onClick={() => onSelectUser(a.founder_id)}
                  >
                    {a.founder_name}
                  </td>
                  <td
                    className="py-2.5 pr-4 cursor-pointer hover:text-accent transition"
                    onClick={() => onSelectUser(a.mentor_id)}
                  >
                    {a.mentor_name}
                  </td>
                  <td className="py-2.5 pr-4">
                    <Badge tone={a.source === 'admin_manual' ? 'accent' : 'neutral'}>
                      {a.source === 'admin_manual' ? 'manual' : a.source === 'auto_match' ? 'auto' : a.source || '—'}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}

export default function MentorRequestsPage() {
  const [selectedUserId, setSelectedUserId] = useState(null)

  return (
    <DashboardLayout>
      <p className="eyebrow mb-2">Admin</p>
      <h1 className="font-display text-3xl mb-8">Mentor requests</h1>

      <OpenRequestsSection />
      <ActiveAssignmentsSection onSelectUser={setSelectedUserId} />

      <UserOverviewModal userId={selectedUserId} onClose={() => setSelectedUserId(null)} />
    </DashboardLayout>
  )
}
