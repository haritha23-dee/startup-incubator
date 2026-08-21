import apiClient from './client.js'

export async function myNotifications(unreadOnly = false) {
  const { data } = await apiClient.get('/notifications/me', {
    params: unreadOnly ? { unread_only: true } : {},
  })
  return data
}

export async function markNotificationRead(notificationId) {
  const { data } = await apiClient.patch(`/notifications/${notificationId}/read`)
  return data
}
