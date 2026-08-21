import apiClient from './client.js'

export async function listPendingFounders() {
  const { data } = await apiClient.get('/admin/pending-founders')
  return data
}

export async function approveFounder(userId) {
  const { data } = await apiClient.post(`/admin/founders/${userId}/approve`)
  return data
}

export async function approveKycDocument(docId) {
  const { data } = await apiClient.post(`/admin/kyc/${docId}/approve`)
  return data
}

export async function rejectFounder(userId, reason) {
  const { data } = await apiClient.post(`/admin/founders/${userId}/reject`, { reason })
  return data
}

export async function rejectKycDocument(docId, reason) {
  const { data } = await apiClient.post(`/admin/kyc/${docId}/reject`, { reason })
  return data
}

export async function onboardMentor(body) {
  const { data } = await apiClient.post('/admin/onboard/mentor', body)
  return data
}

export async function listVerificationDocuments(){
  const { data } = await apiClient.get('/admin/verification-documents')
  return data
}

export async function listUsers(params = {}) {
  const { data } = await apiClient.get('/admin/users', { params })
  return data
}

export async function getUserOverview(userId) {
  const { data } = await apiClient.get(`/admin/users/${userId}`)
  return data
}

export async function listSkillGapRequests(params = {}) {
  const { data } = await apiClient.get('/admin/skill-gaps', { params })
  return data
}

export async function getAnalytics() {
  const { data } = await apiClient.get('/admin/analytics')
  return data
}

export async function listVerifiedMentors() {
  const { data } = await apiClient.get('/admin/mentors/verified')
  return data
}

export async function assignMentorToGap(gapId, mentorId) {
  const { data } = await apiClient.post(`/admin/skill-gaps/${gapId}/assign`, { mentor_id: mentorId })
  return data
}

export async function listActiveAssignments() {
  const { data } = await apiClient.get('/admin/mentor-assignments/active')
  return data
}
