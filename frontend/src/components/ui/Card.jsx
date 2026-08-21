export default function Card({ className = '', children, ...props }) {
  return (
    <div
      className={`bg-surface border border-border rounded-xl transition-all duration-200 hover:border-accent/30 hover:shadow-[0_10px_30px_-16px_rgba(0,0,0,0.3)] ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}
