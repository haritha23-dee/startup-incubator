export default function Spinner({ className = '' }) {
  return (
    <div className={`flex items-center justify-center py-10 ${className}`}>
      <span className="h-6 w-6 rounded-full border-2 border-accent border-t-transparent animate-spin" />
    </div>
  )
}
