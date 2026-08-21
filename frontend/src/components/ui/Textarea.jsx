export default function Textarea({ label, error, className = '', id, ...props }) {
  const areaId = id || props.name
  return (
    <div className="flex flex-col gap-2">
      {label && (
        <label htmlFor={areaId} className="eyebrow">
          {label}
        </label>
      )}
      <textarea
        id={areaId}
        className={`w-full bg-surface-2 border border-border rounded-md px-4 py-3 text-sm text-text placeholder:text-muted focus-ring outline-none resize-y min-h-[100px] ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  )
}
