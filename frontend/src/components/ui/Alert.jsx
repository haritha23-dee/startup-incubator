const tones = {
  info: 'border-border bg-surface-2 text-text',
  danger: 'border-danger/40 bg-danger/10 text-danger',
  success: 'border-success/40 bg-success/10 text-success',
}

export default function Alert({ tone = 'info', children, className = '' }) {
  return (
    <div className={`border rounded-md px-4 py-3 text-sm ${tones[tone]} ${className}`}>
      {children}
    </div>
  )
}
