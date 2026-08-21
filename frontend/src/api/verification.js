import apiClient from './client.js'

export async function myVerificationDocuments() {
  const { data } = await apiClient.get('/verification-documents/mine')
  return data
}

export async function submitVerificationDocument(body) {
  const { data } = await apiClient.post('/verification-documents', body)
  return data
}