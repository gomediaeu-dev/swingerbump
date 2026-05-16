import { ReactNode } from 'react'

interface BadgeProps {
  variant?: 'default' | 'success' | 'warning' | 'error'
  children: ReactNode
  className?: string
}

export function Badge({ variant = 'default', children, className = '' }: BadgeProps) {
  const variantStyles = {
    default: 'bg-nexus-600/20 text-nexus-300',
    success: 'bg-green-600/20 text-green-300',
    warning: 'bg-yellow-600/20 text-yellow-300',
    error: 'bg-red-600/20 text-red-300',
  }

  return (
    <span className={`inline-block px-3 py-1 text-xs font-medium rounded-full ${variantStyles[variant]} ${className}`}>
      {children}
    </span>
  )
}
