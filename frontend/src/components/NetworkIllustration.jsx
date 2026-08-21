export default function NetworkIllustration({ className = '' }) {
  const chips = [
    { key: 'founder', label: 'FOUNDER', top: '80%', left: '2%', delay: '0s' },
    { key: 'mentor', label: 'MENTOR', top: '-2%', left: '56%', delay: '0.7s' },
    { key: 'investor', label: 'INVESTOR', top: '30%', left: '88%', delay: '1.4s' },
    { key: 'admin', label: 'ADMIN', top: '88%', left: '66%', delay: '2.1s' },
  ]

  const bars = [38, 64, 48, 82, 58]

  return (
    <div className={`relative ${className}`} aria-hidden="true">
      <style>{`
        .hi-blob { filter: blur(46px); }
        .hi-float { animation: hi-float 5.5s ease-in-out infinite; }
        @keyframes hi-float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        .hi-bar { animation: hi-grow 1s cubic-bezier(.22,1,.36,1) both; transform-origin: bottom; }
        @keyframes hi-grow {
          from { transform: scaleY(0); }
          to { transform: scaleY(1); }
        }
        .hi-window { animation: hi-in .7s cubic-bezier(.22,1,.36,1) both; }
        @keyframes hi-in {
          from { opacity: 0; transform: translateY(14px) rotate(-3deg); }
          to { opacity: 1; transform: translateY(0) rotate(-3deg); }
        }
        @media (prefers-reduced-motion: reduce) {
          .hi-float, .hi-bar, .hi-window { animation: none; }
        }
      `}</style>

      {/* soft background glow */}
      <div className="hi-blob absolute -top-8 -left-8 w-56 h-56 rounded-full bg-accent/25 pointer-events-none" />
      <div className="hi-blob absolute bottom-2 right-2 w-64 h-64 rounded-full bg-accent-2/20 pointer-events-none" />

      {/* mock dashboard window */}
      <div className="hi-window relative mx-auto w-full max-w-md -rotate-3 rounded-2xl border border-border bg-surface shadow-2xl overflow-hidden">
        <div className="flex items-center gap-1.5 px-4 py-3 border-b border-border bg-surface-2/60">
          <span className="w-2.5 h-2.5 rounded-full bg-danger/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-accent/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-success/70" />
          <span className="ml-3 text-[0.62rem] font-mono tracking-widest text-muted">
            STARTUP INCUBATOR
          </span>
        </div>

        <div className="flex">
          <div className="w-12 border-r border-border py-4 flex flex-col items-center gap-3 shrink-0">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={`w-5 h-5 rounded-md ${i === 0 ? 'bg-accent/70' : 'bg-surface-2'}`}
              />
            ))}
          </div>

          <div className="flex-1 p-5 min-w-0">
            <p className="eyebrow mb-4">Overview</p>
            <div className="flex items-end gap-2.5 h-24 mb-5">
              {bars.map((h, i) => (
                <div
                  key={i}
                  className="hi-bar flex-1 rounded-t-md bg-gradient-to-t from-accent to-accent-2"
                  style={{ height: `${h}%`, animationDelay: `${0.3 + i * 0.1}s` }}
                />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-surface-2 px-3 py-2.5">
                <p className="text-[0.6rem] text-muted font-mono tracking-widest mb-1">IDEAS</p>
                <p className="font-display text-lg text-text">128</p>
              </div>
              <div className="rounded-lg bg-surface-2 px-3 py-2.5">
                <p className="text-[0.6rem] text-muted font-mono tracking-widest mb-1">MATCHED</p>
                <p className="font-display text-lg text-text">94</p>
              </div>
            </div>
          </div>
        </div>

        <div className="absolute -top-3 -right-3 w-9 h-9 rounded-full bg-accent flex items-center justify-center shadow-lg border-4 border-bg">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--accent-ink)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 13l4 4L19 7" />
          </svg>
        </div>
      </div>

      {/* floating role chips */}
      {chips.map((c) => (
        <div
          key={c.key}
          className="hi-float absolute flex flex-col items-center gap-1.5"
          style={{ top: c.top, left: c.left, animationDelay: c.delay }}
        >
          <div className="w-11 h-11 rounded-full bg-surface border border-border shadow-md flex items-center justify-center">
            <span className="w-2 h-2 rounded-full bg-accent" />
          </div>
          <span className="text-[0.6rem] font-mono tracking-widest text-muted whitespace-nowrap">
            {c.label}
          </span>
        </div>
      ))}
    </div>
  )
}
