import apiClient from './client.js'

export async function myInterests() {
  const { data } = await apiClient.get('/investors/interests/mine')
  return data
}

export async function logInterest(founderId, reason) {
  const { data } = await apiClient.post('/investors/interests', { founder_id: founderId, reason })
  return data
}

export async function passInterest(interestId, reason) {
  const { data } = await apiClient.post(`/investors/interests/${interestId}/pass`, { reason })
  return data
}
