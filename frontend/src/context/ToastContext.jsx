import { createContext, useCallback, useMemo, useRef, useState } from 'react' // 1. useMemo-ah import pannunga
import ToastContainer from '../components/ui/ToastContainer.jsx'

export const ToastContext = createContext(null)

let idCounter = 0

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timers = useRef({})

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
    clearTimeout(timers.current[id])
    delete timers.current[id]
  }, [])

  const showToast = useCallback(
    ({ title, description, tone = 'info', duration = 5000 }) => {
      const id = ++idCounter
      setToasts((prev) => [...prev, { id, title, description, tone }])

      if (duration > 0) {
        timers.current[id] = setTimeout(() => removeToast(id), duration)
      }
      return id
    },
    [removeToast]
  )

  const value = useMemo(
    () => ({ showToast, removeToast }),
    [showToast, removeToast]
  )

  return (
    <ToastContext.Provider value={value}> 
      {children}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </ToastContext.Provider>
  )
}