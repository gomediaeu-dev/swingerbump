import { ReactNode } from 'react'

interface BadgeProps {
  variant?: 'default' | 'success' | 'warning' | 'error'
  children: ReactNode
}

export function Badge({ variant = 'default', children }: BadgeProps) {
  const variantStyles = {
    default: 'bg-nexus-600/20 text-nexus-300',
    success: 'bg-green-600/20 text-green-300',
    warning: 'bg-yellow-600/20 text-yellow-300',
    error: 'bg-red-600/20 text-red-300',
  }

  return (
    <span className={`inline-block px-3 py-1 text-xs font-medium rounded-full ${variantStyles[variant]}`}>
      {children}
    </span>
  )
}
