export default function StatCard({ icon: Icon, label, value, className = '' }) {
  return (
    <div
      className={`relative bg-surface border border-border rounded-2xl p-6 pt-5 transition-all duration-200 hover:border-accent/30 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_-18px_rgba(0,0,0,0.35)] ${className}`}
    >
      <span className="absolute top-0 left-6 right-6 h-[3px] rounded-b-full bg-gradient-to-r from-accent to-accent-2" />
      <div className="w-10 h-10 rounded-full bg-accent/10 text-accent flex items-center justify-center mb-5">
        <Icon />
      </div>
      <p className="font-display text-3xl leading-none mb-2">{value}</p>
      <p className="eyebrow">{label}</p>
    </div>
  )
}
