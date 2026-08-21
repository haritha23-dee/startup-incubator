import apiClient from './client.js'

export async function uploadDocumentMetadata(body) {
  const { data } = await apiClient.post('/documents', body)
  return data
}

export async function myDocuments() {
  const { data } = await apiClient.get('/documents/mine')
  return data
}
