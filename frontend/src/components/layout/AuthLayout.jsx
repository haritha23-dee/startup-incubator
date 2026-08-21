import ThemeToggle from './ThemeToggle.jsx'

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen grid md:grid-cols-2 bg-bg">
      {/* Left: brand / marketing panel */}
      <div className="relative flex flex-col justify-between px-8 py-10 md:px-16 md:py-16 border-b md:border-b-0 md:border-r border-border">
        <div>
          <p className="eyebrow mb-8">Startup Incubator</p>
          <h1 className="font-display font-bold leading-[0.98] text-text text-5xl md:text-6xl">
            Where founders
            <br />
            find their next
            <br />
            move.
          </h1>
          <p className="mt-6 max-w-sm text-muted text-base leading-relaxed">
            One platform for founders, mentors, investors, and admins —
            applications, matching, sessions, and deal flow, all in one place.
          </p>
        </div>

        <img
          src="https://images.pexels.com/photos/6914432/pexels-photo-6914432.jpeg?auto=compress&cs=tinysrgb&w=1000"
          alt="Founders and mentors collaborating"
          className="w-full max-w-sm h-auto mx-auto md:mx-0 mt-16 md:mt-0 rounded-2xl border border-border shadow-2xl object-cover aspect-[4/3]"
          loading="lazy"
        />

        <div className="flex items-center gap-4 text-xs uppercase tracking-widest text-muted mt-10">
          <span>Founders</span>
          <span className="opacity-40">—</span>
          <span>Mentors</span>
          <span className="opacity-40">—</span>
          <span>Investors</span>
          <span className="opacity-40">—</span>
          <span>Admin</span>
        </div>
      </div>

      {/* Right: form panel */}
      <div className="relative flex flex-col justify-center px-8 py-16 md:px-16">
        <div className="absolute top-6 right-6 md:top-10 md:right-10">
          <ThemeToggle />
        </div>
        <div className="w-full max-w-sm mx-auto md:mx-0">{children}</div>
      </div>
    </div>
  )
}
