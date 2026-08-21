import apiClient from './client.js'

export async function listIdeas() {
  const { data } = await apiClient.get('/ideas')
  return data
}

export async function myIdeas() {
  const { data } = await apiClient.get('/ideas/mine')
  return data
}

export async function createIdea(body) {
  const { data } = await apiClient.post('/ideas', body)
  return data
}

export async function updateIdea(ideaId, body) {
  const { data } = await apiClient.patch(`/ideas/${ideaId}`, body)
  return data
}
