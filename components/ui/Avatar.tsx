interface AvatarProps {
  src?: string
  alt: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  verified?: boolean
}

export function Avatar({ src, alt, size = 'md', verified = false }: AvatarProps) {
  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-12 h-12',
    lg: 'w-16 h-16',
    xl: 'w-32 h-32',
  }

  return (
    <div className={`relative ${sizeClasses[size]}`}>
      <img
        src={src || `https://ui-avatars.com/api/?name=${encodeURIComponent(alt)}&background=8B3DFF&color=fff`}
        alt={alt}
        className={`${sizeClasses[size]} rounded-full object-cover border-2 border-nexus-600`}
      />
      {verified && (
        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-dark-bg" />
      )}
    </div>
  )
}
