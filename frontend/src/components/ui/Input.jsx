export default function Input({ label, error, className = '', id, ...props }) {
  const inputId = id || props.name

  return (
    <div className="flex flex-col gap-2">
      {label && (
        <label htmlFor={inputId} className="eyebrow">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`w-full bg-surface-2 border border-border rounded-md px-4 py-3 text-sm text-text placeholder:text-muted focus-ring outline-none ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  )
}
