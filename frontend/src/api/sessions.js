import apiClient from './client.js'

export async function bookSession(body) {
  const { data } = await apiClient.post('/sessions', body)
  return data
}

export async function getMySessions() {
  const { data } = await apiClient.get('/sessions/mine')
  return data
}

export async function getMyMentors() {
  const { data } = await apiClient.get('/founders/mentors/mine')
  return data
}

export async function submitSessionOutcome(sessionId, body) {
  const { data } = await apiClient.patch(`/sessions/${sessionId}/outcome`, body)
  return data
}