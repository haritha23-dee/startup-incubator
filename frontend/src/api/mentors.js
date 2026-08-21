import apiClient from './client.js'

export async function openSkillGaps() {
  const { data } = await apiClient.get('/mentors/skill-gaps/open')
  return data
}

export async function expressInterest(gapRequestId, relevanceNote) {
  const { data } = await apiClient.post('/mentors/interests', {
    gap_request_id: gapRequestId,
    relevance_note: relevanceNote,
  })
  return data
}

export async function getMyAssignedFounders() {
  const { data } = await apiClient.get('/mentors/founders/mine')
  return data
}

export async function myMentorInterests() {
  const { data } = await apiClient.get('/mentors/interests/mine')
  return data
}
