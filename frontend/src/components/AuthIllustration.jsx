export default function AuthIllustration({ className = '' }) {
  return (
    <div className={`relative ${className}`} aria-hidden="true">
      <style>{`
        .ai-spin { animation: ai-spin 24s linear infinite; transform-origin: 50% 50%; }
        @keyframes ai-spin { to { transform: rotate(360deg); } }
        @media (prefers-reduced-motion: reduce) {
          .ai-spin { animation: none; }
        }
      `}</style>
      <div className="absolute inset-0 rounded-full bg-accent/10 blur-3xl" />
      <svg viewBox="0 0 240 240" className="relative w-full h-full" fill="none">
        <circle cx="120" cy="120" r="96" stroke="var(--border)" strokeWidth="1.5" />
        <circle cx="120" cy="120" r="68" stroke="var(--border)" strokeWidth="1.5" />
        <circle cx="120" cy="120" r="40" stroke="var(--accent)" strokeWidth="1.5" />
        <circle cx="120" cy="120" r="5" fill="var(--accent)" />

        <g className="ai-spin">
          <circle cx="120" cy="24" r="7" fill="var(--surface)" stroke="var(--accent)" strokeWidth="1.5" />
          <circle cx="212" cy="150" r="7" fill="var(--surface)" stroke="var(--accent)" strokeWidth="1.5" />
          <circle cx="45" cy="168" r="7" fill="var(--surface)" stroke="var(--accent)" strokeWidth="1.5" />
        </g>
      </svg>
    </div>
  )
}
