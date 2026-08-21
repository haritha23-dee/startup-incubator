const SIZE_CLASSES = {
  sm: 'h-8 w-8 text-sm',
  md: 'h-12 w-12 text-lg',
  lg: 'h-16 w-16 text-xl',
}

export default function Avatar({ src, name, size = 'md', className = '' }) {
  const sizeClasses = SIZE_CLASSES[size] || SIZE_CLASSES.md
  const initial = name?.trim()?.[0]?.toUpperCase() || '?'

  if (src) {
    return (
      <img
        src={src}
        alt={name ? `${name}'s avatar` : 'Profile avatar'}
        className={`${sizeClasses} rounded-full object-cover border border-border shrink-0 ${className}`}
      />
    )
  }

  return (
    <div
      className={`${sizeClasses} rounded-full bg-surface-2 border border-border flex items-center justify-center font-display shrink-0 ${className}`}
      aria-label={name ? `${name}'s avatar` : 'Profile avatar'}
    >
      {initial}
    </div>
  )
}