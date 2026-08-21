import apiClient from './client.js'

export async function listCohorts() {
  const { data } = await apiClient.get('/cohorts')
  return data
}
