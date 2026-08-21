export const NOTIFICATION_TITLES = {
  connection_request: 'Connection request',
  application_update: 'Application update',
  mentor_feedback_ready: 'Mentor feedback ready',
  session_booked: 'New session booked',
  kyc_document_approved: 'Document approved',
  kyc_document_rejected: 'Document rejected',
  founder_approved: 'Account approved',
  account_approved: 'Account approved',

  mentor_assigned_by_admin: 'Mentor Assigned',
  new_mentee_assigned: 'Founder Assigned',

  new_user_pending: 'New User Registration',
  founder_pending: 'Founder Approval Required',
  kyc_document_submitted: 'Verification Document Submitted',
  application_submitted: 'New Program Application',
  mentor_request_submitted: 'New Mentor Request',

  session_reminder: 'Upcoming session reminder',
  investor_interest: 'Investor interested',
  mentor_matched: 'Mentor matched',
  rating_received: 'New rating received',
  milestone_created: 'New milestone',
  dispute_filed: 'Dispute filed',
  dispute_resolved: 'Dispute resolved',
}

export function getNotificationTitle(notification) {
  const type = notification?.type
  if (!type) return 'Notification'
  return NOTIFICATION_TITLES[type] || type.replace(/_/g, ' ')
}

export function getNotificationDetail(notification) {
  const payload = notification?.payload
  if (!payload) return null

  if (payload.message) return payload.message

  const parts = []
  if (payload.founder_name) parts.push(payload.founder_name)
  if (payload.mentor_name) parts.push(payload.mentor_name)
  if (payload.cohort_name) parts.push(payload.cohort_name)
  if (payload.status) parts.push(`Status: ${payload.status}`)
  if (payload.doc_type) parts.push(payload.doc_type.replace(/_/g, ' '))
  if (payload.reason) parts.push(payload.reason)

  return parts.length ? parts.join(' — ') : null
}