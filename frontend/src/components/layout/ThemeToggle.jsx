import { useTheme } from '../../theme/useTheme.js'

export default function ThemeToggle({ className = '' }) {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <button
      onClick={toggleTheme}
      aria-label="Toggle theme"
      className={`h-9 w-9 flex items-center justify-center rounded-full border border-border bg-surface hover:bg-surface-2 hover:border-accent/30 hover:scale-105 active:scale-95 transition-all duration-200 focus-ring overflow-hidden ${className}`}
    >
      <span
        key={theme}
        className="flex items-center justify-center"
        style={{ animation: 'theme-icon-in 0.35s cubic-bezier(.22,1,.36,1) both' }}
      >
        {isDark ? (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text)" strokeWidth="1.8">
            <circle cx="12" cy="12" r="4.5" />
            <path d="M12 2v2M12 20v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2 12h2M20 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" strokeLinecap="round" />
          </svg>
        ) : (
          <svg width="15" height="15" viewBox="0 0 24 24" fill="var(--text)">
            <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
          </svg>
        )}
      </span>
    </button>
  )
}
