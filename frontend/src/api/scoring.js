import apiClient from './client.js'

export async function recalculateExecutionScore(founderId) {
  const { data } = await apiClient.post(`/founders/${founderId}/execution-score/recalculate`)
  return data
}
