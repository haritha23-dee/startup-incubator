import apiClient from './client.js'

export async function applyToProgram(cohortName) {
  const { data } = await apiClient.post('/applications', { cohort_name: cohortName })
  return data
}

export async function myApplications() {
  const { data } = await apiClient.get('/applications/mine')
  return data
}

export async function listApplications(status) {
  const { data } = await apiClient.get('/applications', { params: status ? { status } : {} })
  return data
}

export async function decideApplication(applicationId, decision) {
  const { data } = await apiClient.patch(`/applications/${applicationId}/decision`, { decision })
  return data
}
