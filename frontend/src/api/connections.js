import apiClient from './client.js'

export async function requestConnection(body) {
  const { data } = await apiClient.post('/connections', body)
  return data
}

export async function myConnections() {
  const { data } = await apiClient.get('/connections/mine')
  return data
}

export async function decideConnection(connectionId, decision) {
  const { data } = await apiClient.patch(`/connections/${connectionId}/decision`, { decision })
  return data
}
