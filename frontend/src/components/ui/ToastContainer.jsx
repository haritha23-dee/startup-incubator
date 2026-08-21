import { createPortal } from 'react-dom'
import Toast from './Toast.jsx'

export default function ToastContainer({ toasts, onDismiss }) {
  if (toasts.length === 0) return null

  return createPortal(
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto">
          <Toast {...t} onDismiss={() => onDismiss(t.id)} />
        </div>
      ))}
    </div>,
    document.body
  )
}
