import apiClient from './client.js'

export async function getMyProfile() {
  const { data } = await apiClient.get('/profiles/me')
  return data
}

export async function updateMyProfile(patch) {
  const { data } = await apiClient.patch('/profiles/me', patch)
  return data
}
