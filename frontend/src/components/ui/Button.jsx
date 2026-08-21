const variants = {
  primary:
    'bg-accent text-accent-ink hover:brightness-95 active:brightness-90 border border-transparent',
  secondary:
    'bg-surface-2 text-text hover:bg-surface-2/70 border border-border',
  ghost: 'bg-transparent text-text hover:bg-surface-2 border border-transparent',
  danger: 'bg-transparent text-danger hover:bg-danger/10 border border-danger/40',
}

export default function Button({
  as: Component = 'button',
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  loading = false,
  children,
  ...props
}) {
  const sizes = {
    sm: 'text-xs px-3 py-1.5',
    md: 'text-sm px-4 py-2.5',
    lg: 'text-sm px-6 py-3.5',
  }

  return (
    <Component
      className={`inline-flex items-center justify-center gap-2 rounded-md font-medium tracking-wide transition-all duration-150 active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 focus-ring ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && (
        <span className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
      )}
      {children}
    </Component>
  )
}
