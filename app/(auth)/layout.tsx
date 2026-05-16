import { ReactNode } from 'react'

export const metadata = {
  title: 'NEXUS — Login',
  description: 'Where Authentic Couples Connect',
}

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-dark-bg via-dark-surface to-dark-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md">{children}</div>
    </div>
  )
}
