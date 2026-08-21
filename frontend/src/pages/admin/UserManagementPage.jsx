import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import DashboardLayout from '../../components/layout/DashboardLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import Button from '../../components/ui/Button.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Select from '../../components/ui/Select.jsx'
import Input from '../../components/ui/Input.jsx'
import Modal from '../../components/ui/Modal.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import AnalyticsCharts from '../../components/admin/AnalyticsCharts.jsx'
import { recalculateExecutionScore } from '../../api/scoring.js'
import { listUsers, getUserOverview, getAnalytics } from '../../api/admin.js'
import Avatar from '../../components/ui/Avatar.jsx'

const VERIFICATION_TONE = {
  verified: 'success',
  pending: 'neutral',
  rejected: 'danger',
}

function verificationTone(status) {
  return VERIFICATION_TONE[status] || 'neutral'
}

function StatRow({ label, value }) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-border last:border-0">
      <span className="text-sm text-muted">{label}</span>
      <span className="text-sm font-medium">{value}</span>
    </div>
  )
}

function AnalyticsSection() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: getAnalytics,
    refetchInterval: 30000,
  })

  return (
    <Card className="p-6 mb-8">
      <div className="flex items-center justify-between mb-4">
        <p className="eyebrow">Live analytics</p>
        {isLoading && <Spinner className="py-0" />}
      </div>

      {error && <Alert tone="danger">{error.message}</Alert>}

      {data && (
        <>
          <AnalyticsCharts analytics={data} />
          <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-x-8 mt-6 pt-6 border-t border-border">
            <StatRow label="Skill gaps open" value={data.skill_gaps_by_status?.open ?? 0} />
            <StatRow label="Sessions completed" value={data.sessions_completed} />
            <StatRow label="Sessions scheduled" value={data.sessions_scheduled} />
            <StatRow label="Active mentor assignments" value={data.active_mentor_assignments} />
            <StatRow
              label="Avg founder rating"
              value={data.average_founder_rating != null ? `${data.average_founder_rating}/5` : '—'}
            />
            <StatRow
              label="Avg execution score"
              value={data.average_execution_score != null ? `${data.average_execution_score}/100` : '—'}
            />
          </div>
        </>
      )}
    </Card>
  )
}

export function UserOverviewModal({ userId, onClose }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-user-overview', userId],
    queryFn: () => getUserOverview(userId),
    enabled: !!userId,
  })

  return (
    <Modal open={!!userId} onClose={onClose} title="Profile overview">
      {isLoading && <Spinner />}
      {error && <Alert tone="danger">{error.message}</Alert>}
      {data && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            {data.photo_url ? (
              <img
                src={data.photo_url}
                alt={data.name}
                className="h-12 w-12 rounded-full object-cover border border-border"
              />
            ) : (
              <div className="h-12 w-12 rounded-full bg-surface-2 border border-border flex items-center justify-center font-display text-lg">
                {data.name?.[0]?.toUpperCase() || '?'}
              </div>
            )}
            <div>
              <p className="font-display text-lg leading-tight">{data.name}</p>
              <p className="text-xs text-muted">{data.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge tone="accent">{data.role}</Badge>
            <Badge tone={verificationTone(data.verification_status)}>{data.verification_status}</Badge>
          </div>

          {data.headline && <p className="text-sm text-muted">{data.headline}</p>}

          <div className="border-t border-border pt-4">
            {data.role === 'founder' && (
              <div className="flex flex-col gap-1">
                {data.startup_name && <StatRow label="Startup" value={data.startup_name} />}
                {data.stage && <StatRow label="Stage" value={data.stage} />}
                {data.sector && <StatRow label="Sector" value={data.sector} />}
                {data.idea_summary && (
                  <p className="text-sm text-muted pt-2">{data.idea_summary}</p>
                )}
                <StatRow
                  label="Execution score"
                  value={data.execution_score != null ? `${data.execution_score}/100` : '—'}
                />
                <StatRow label="Open skill-gap requests" value={data.open_skill_gaps ?? 0} />

                <div className="pt-2">
                  <p className="text-xs text-muted uppercase tracking-widest mb-2">
                    Assigned mentors ({data.assigned_mentor_count ?? 0})
                  </p>
                  {data.assigned_mentors?.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {data.assigned_mentors.map((m) => (
                        <Badge key={m.id} tone="neutral">{m.name}</Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted">No mentor matched yet.</p>
                  )}
                </div>

                <StatRow label="Sessions completed" value={data.sessions_completed ?? 0} />
              </div>
            )}

            {data.role === 'mentor' && (
              <div className="flex flex-col gap-1">
                <div className="pb-2">
                  <p className="text-xs text-muted uppercase tracking-widest mb-2">
                    Assigned founders ({data.assigned_founder_count ?? 0})
                  </p>
                  {data.assigned_founders?.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {data.assigned_founders.map((f) => (
                        <Badge key={f.id} tone="neutral">{f.name}</Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted">No founders assigned yet.</p>
                  )}
                </div>
                <StatRow label="Sessions hosted" value={data.sessions_hosted ?? 0} />
                {data.skill_tags?.length > 0 && (
                  <div className="pt-2">
                    <p className="text-xs text-muted uppercase tracking-widest mb-2">Skills</p>
                    <div className="flex flex-wrap gap-2">
                      {data.skill_tags.map((s) => (
                        <Badge key={s} tone="neutral">{s}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {data.role === 'investor' && (
              <div className="flex flex-col gap-1">
                <StatRow label="Interests logged" value={data.interests_logged ?? 0} />
                <StatRow label="Connections accepted" value={data.connections_accepted ?? 0} />
              </div>
            )}

            {data.role === 'admin' && (
              <p className="text-sm text-muted">No additional profile data for admin accounts.</p>
            )}
          </div>
        </div>
      )}
    </Modal>
  )
}

function UsersDirectory({ onSelectUser }) {
  const [role, setRole] = useState('')
  const [verification, setVerification] = useState('')
  const [search, setSearch] = useState('')

  const { data: users = [], isLoading, error } = useQuery({
    queryKey: ['admin-users', role, verification, search],
    queryFn: () =>
      listUsers({
        role: role || undefined,
        verification_status: verification || undefined,
        search: search || undefined,
      }),
  })

  return (
    <Card className="p-6 mb-8">
      <p className="eyebrow mb-4">Users directory</p>

      <div className="grid sm:grid-cols-3 gap-4 mb-5">
        <Select label="Role" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">All roles</option>
          <option value="founder">Founder</option>
          <option value="mentor">Mentor</option>
          <option value="investor">Investor</option>
          <option value="admin">Admin</option>
        </Select>
        <Select
          label="Verification"
          value={verification}
          onChange={(e) => setVerification(e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="verified">Verified</option>
          <option value="pending">Pending</option>
          <option value="rejected">Rejected</option>
        </Select>
        <Input
          label="Search name or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="e.g. priya or @demo.local"
        />
      </div>

      {isLoading && <Spinner />}
      {error && <Alert tone="danger">{error.message}</Alert>}
      {!isLoading && !error && users.length === 0 && (
        <EmptyState title="No users match these filters" />
      )}

      {users.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted border-b border-border">
                <th className="py-2 pr-4 font-medium">Name</th>
                <th className="py-2 pr-4 font-medium">Email</th>
                <th className="py-2 pr-4 font-medium">Role</th>
                <th className="py-2 pr-4 font-medium">Verification</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr
                  key={u.id}
                  onClick={() => onSelectUser(u.id)}
                  className="border-b border-border last:border-0 cursor-pointer hover:bg-surface-2 transition"
                >
                  <td className="py-2.5 pr-4">{u.name}</td>
                  <td className="py-2.5 pr-4 text-muted">{u.email}</td>
                  <td className="py-2.5 pr-4">
                    <Badge tone="accent">{u.role}</Badge>
                  </td>
                  <td className="py-2.5 pr-4">
                    <Badge tone={verificationTone(u.verification_status)}>
                      {u.verification_status}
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

function RecalculateScoreCard() {
  const [founderId, setFounderId] = useState('')
  const [error, setError] = useState('')
  const [scoreResult, setScoreResult] = useState(null)

  const { data: founders = [], isLoading } = useQuery({
    queryKey: ['admin-users', 'founder-dropdown'],
    queryFn: () => listUsers({ role: 'founder' }),
  })

  const scoreM = useMutation({
    mutationFn: () => recalculateExecutionScore(founderId),
    onSuccess: (data) => {
      setScoreResult(data)
      setError('')
    },
    onError: (err) => setError(err.message),
  })

  return (
    <Card className="p-6">
      <p className="eyebrow mb-4">Recalculate execution score</p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          scoreM.mutate()
        }}
        className="flex flex-col gap-5"
      >
        <Select
          label="Founder"
          required
          value={founderId}
          onChange={(e) => setFounderId(e.target.value)}
        >
          <option value="">
            {isLoading ? 'Loading…' : founders.length ? 'Select a founder' : 'No founders found'}
          </option>
          {founders.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name} ({f.email})
            </option>
          ))}
        </Select>
        <Button type="submit" loading={scoreM.isPending} disabled={!founderId} className="self-start">
          Recalculate
        </Button>
      </form>
      {scoreResult && (
        <Alert tone="success" className="mt-4">
          Score: {scoreResult.execution_score}/100 — {scoreResult.milestones_done}/
          {scoreResult.milestones_total} milestones, {scoreResult.sessions_completed} sessions
        </Alert>
      )}
      {error && <Alert tone="danger" className="mt-4">{error}</Alert>}
    </Card>
  )
}

export default function UserManagementPage() {
  const [selectedUserId, setSelectedUserId] = useState(null)

  return (
    <DashboardLayout>
      <p className="eyebrow mb-2">Admin</p>
      <h1 className="font-display text-3xl mb-8">Users</h1>

      <AnalyticsSection />

      <UsersDirectory onSelectUser={setSelectedUserId} />

      {/* Manual mentor matching moved to its own page — see MentorRequestsPage.jsx */}
      <div className="max-w-md">
        <RecalculateScoreCard />
      </div>

      <UserOverviewModal userId={selectedUserId} onClose={() => setSelectedUserId(null)} />
    </DashboardLayout>
  )
}
