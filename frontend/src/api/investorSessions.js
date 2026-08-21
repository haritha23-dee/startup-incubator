import apiClient from './client.js'

export async function bookInvestorSession(body) {
  const { data } = await apiClient.post('/investor-sessions', body)
  return data
}

export async function getMyInvestorSessions() {
  const { data } = await apiClient.get('/investor-sessions/mine')
  return data
}