import { useEffect, useState, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/useAuth.js'
import { supabase } from '../auth/supabaseClient.js'
import { myNotifications, markNotificationRead } from '../api/notifications.js'
import { useToast } from '../context/useToast.js'
import { getNotificationTitle, getNotificationDetail } from '../utils/notificationLabels.js'

function invalidateForNotification(queryClient, notif) {
  switch (notif?.type) {
    case 'founder_approved':
    case 'kyc_document_approved':
    case 'kyc_document_rejected':
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
      queryClient.invalidateQueries({ queryKey: ['admin-analytics'] })
      queryClient.invalidateQueries({ queryKey: ['admin-user-overview'] })
      break

    case 'mentor_matched':
    case 'mentor_assigned_by_admin':
      queryClient.invalidateQueries({ queryKey: ['founder-my-mentor'] })
      queryClient.invalidateQueries({ queryKey: ['admin-skill-gaps-open'] })
      queryClient.invalidateQueries({ queryKey: ['admin-active-assignments'] })
      queryClient.invalidateQueries({ queryKey: ['admin-analytics'] })
      break

    case 'new_mentee_assigned':
      queryClient.invalidateQueries({ queryKey: ['admin-active-assignments'] })
      queryClient.invalidateQueries({ queryKey: ['admin-analytics'] })
      break

    case 'connection_request':
      queryClient.invalidateQueries({ queryKey: ['admin-analytics'] })
      break

    case 'application_update':
      queryClient.invalidateQueries({ queryKey: ['admin-analytics'] })
      break

    case 'session_booked':
    case 'mentor_feedback_ready':
      queryClient.invalidateQueries({ queryKey: ['admin-analytics'] })
      break

    default:
      // Unmapped types just show the toast/badge — no query to refresh.
      break
  }
}

export function useNotifications() {
  const { user, session } = useAuth()
  const { showToast } = useToast()
  const queryClient = useQueryClient()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!session) return
    try {
      const data = await myNotifications()
      setNotifications(data)
    } catch {
      // silent — bell just stays empty if the call fails
    } finally {
      setLoading(false)
    }
  }, [session])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (!user) return
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {
        // ignore — worst case the toast-only path still works
      })
    }

    const channel = supabase
      .channel(`notifications-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          setNotifications((prev) => [payload.new, ...prev])
          try {
            showToast({ title: getNotificationTitle(payload.new), description: getNotificationDetail(payload.new) })
          } catch (err) {
            console.error('showToast failed:', err)
            alert(getNotificationTitle(payload.new)) 
          }
          invalidateForNotification(queryClient, payload.new)
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.visibilityState !== 'visible') {
            new Notification(getNotificationTitle(payload.new), { body: getNotificationDetail(payload.new) })
          }
        }
      ).subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [user, showToast, queryClient])

  const unreadCount = notifications.filter((n) => !n.is_read).length

  const markRead = useCallback(async (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)))
    try {
      await markNotificationRead(id)
    } catch {
      // revert silently is not critical for a badge counter
    }
  }, [])

  return { notifications, unreadCount, loading, markRead, refresh: load }
}