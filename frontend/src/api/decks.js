import apiClient from './client.js'

export async function getGatedDeck(ideaId) {
  const { data } = await apiClient.get(`/decks/${ideaId}`)
  return data
}
