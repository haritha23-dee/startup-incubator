export default function EmptyState({ title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center gap-3 py-16 px-6 border border-dashed border-border rounded-xl">
      <p className="font-display text-lg text-text">{title}</p>
      {description && <p className="text-sm text-muted max-w-sm">{description}</p>}
      {action}
    </div>
  )
}
