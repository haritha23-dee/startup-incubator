import { useQuery } from '@tanstack/react-query'
import DashboardLayout from '../../components/layout/DashboardLayout.jsx'
import Card from '../../components/ui/Card.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import Alert from '../../components/ui/Alert.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { getMyMentor } from '../../api/founders.js'

function MentorCard({ mentor }) {
  return (
    <Card className="p-6 flex flex-col sm:flex-row gap-5">
      {mentor.photo_url ? (
        <img
          src={mentor.photo_url}
          alt={mentor.name}
          className="h-16 w-16 rounded-full object-cover border border-border shrink-0"
        />
      ) : (
        <div className="h-16 w-16 rounded-full bg-surface-2 border border-border flex items-center justify-center font-display text-xl shrink-0">
          {mentor.name?.[0]?.toUpperCase() || '?'}
        </div>
      )}
      <div className="min-w-0">
        <p className="font-display text-lg leading-tight">{mentor.name}</p>
        <p className="text-xs text-muted mb-2">{mentor.email}</p>
        {mentor.headline && <p className="text-sm text-muted mb-3">{mentor.headline}</p>}
        {mentor.skill_tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {mentor.skill_tags.map((s) => (
              <Badge key={s} tone="neutral">{s}</Badge>
            ))}
          </div>
        )}
        {mentor.source && (
          <Badge tone={mentor.source === 'admin_manual' ? 'accent' : 'neutral'}>
            {mentor.source === 'admin_manual' ? 'Matched by admin' : 'Auto-matched'}
          </Badge>
        )}
      </div>
    </Card>
  )
}

export default function MyMentorPage() {
  const { data: mentors = [], isLoading, error } = useQuery({
    queryKey: ['founder-my-mentor'],
    queryFn: getMyMentor,
  })

  return (
    <DashboardLayout>
      <p className="eyebrow mb-2">Founder</p>
      <h1 className="font-display text-3xl mb-8">My mentor</h1>

      {isLoading && <Spinner />}
      {error && <Alert tone="danger">{error.message}</Alert>}

      {!isLoading && !error && mentors.length === 0 && (
        <EmptyState
          title="No mentor matched yet"
          description="Once an admin matches you with a mentor — or the auto-match runs on one of your open skill-gap requests — their details will show up here."
        />
      )}

      <div className="flex flex-col gap-5">
        {mentors.map((m) => (
          <MentorCard key={m.assignment_id} mentor={m} />
        ))}
      </div>
    </DashboardLayout>
  )
}
