import apiClient from './client.js'

export async function listSkillTags() {
  const { data } = await apiClient.get('/founders/skill-tags')
  return data
}

export async function createSkillGap(body) {
  const { data } = await apiClient.post('/founders/skill-gaps', body)
  return data
}

export async function mySkillGaps() {
  const { data } = await apiClient.get('/founders/skill-gaps/mine')
  return data
}

export async function getMyMentor() {
  const { data } = await apiClient.get('/founders/my-mentor')
  return data
}
