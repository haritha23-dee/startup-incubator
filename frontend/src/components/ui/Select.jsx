export default function Select({ label, error, className = '', id, children, ...props }) {
  const selectId = id || props.name
  return (
    <div className="flex flex-col gap-2">
      {label && (
        <label htmlFor={selectId} className="eyebrow">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={`w-full bg-surface-2 border border-border rounded-md px-4 py-3 text-sm text-text focus-ring outline-none ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  )
}
