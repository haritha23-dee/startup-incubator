import { useState, useRef, useEffect } from 'react'
import { useNotifications } from '../../hooks/useNotifications.js'
import { getNotificationTitle, getNotificationDetail } from '../../utils/notificationLabels.js'

export default function NotificationBell() {
  const { notifications, unreadCount, markRead } = useNotifications()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    function onClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifications"
        className="relative h-9 w-9 flex items-center justify-center rounded-full border border-border bg-surface hover:bg-surface-2 transition focus-ring"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text)" strokeWidth="1.8">
          <path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M13.73 21a2 2 0 01-3.46 0" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-accent text-accent-ink text-[0.6rem] font-bold flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-surface border border-border rounded-xl shadow-2xl overflow-hidden z-40">
          <div className="px-4 py-3 border-b border-border eyebrow">Notifications</div>
          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 && (
              <p className="px-4 py-6 text-sm text-muted text-center">No notifications yet.</p>
            )}
            {notifications.map((n) => (
              <button
                key={n.id}
                onClick={() => markRead(n.id)}
                className={`w-full text-left px-4 py-3 border-b border-border last:border-0 hover:bg-surface-2 transition ${
                  n.is_read ? 'opacity-60' : ''
                }`}
              >
                <p className="text-sm text-text">{getNotificationTitle(n)}</p>
                {getNotificationDetail(n) && (
                  <p className="text-xs text-muted mt-0.5">{getNotificationDetail(n)}</p>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
