const tones = {
  info: 'border-border bg-surface',
  danger: 'border-danger/40 bg-danger/10',
  success: 'border-success/40 bg-success/10',
}

export default function Toast({ title, description, tone = 'info', onDismiss }) {
  return (
    <div
      role="status"
      className={`w-80 border rounded-xl shadow-2xl px-4 py-3 flex items-start gap-3 animate-toast-in ${tones[tone]}`}
    >
      <span className="mt-0.5 h-2 w-2 rounded-full bg-accent shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-text truncate">{title}</p>
        {description && <p className="text-xs text-muted mt-0.5">{description}</p>}
      </div>
      <button
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="text-muted hover:text-text transition focus-ring rounded shrink-0"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  )
}
