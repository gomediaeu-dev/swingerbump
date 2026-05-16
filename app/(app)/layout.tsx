import { ReactNode } from 'react'

export const metadata = {
  title: 'NEXUS — Discover',
}

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-dark-bg">
      <nav className="border-b border-dark-border bg-dark-surface sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-nexus-400">NEXUS</h1>
          <div className="flex gap-4 flex-wrap">
            <a href="/app/discover" className="text-gray-400 hover:text-white">Discover</a>
            <a href="/app/serendipity" className="text-nexus-400 hover:text-nexus-300 font-semibold">✨ Serendipity</a>
            <a href="/app/messages" className="text-gray-400 hover:text-white">Messages</a>
            <a href="/app/events" className="text-gray-400 hover:text-white">Events</a>
            <a href="/app/profile" className="text-gray-400 hover:text-white">Profile</a>
            <a href="/app/private-profile" className="text-gray-400 hover:text-white">🔒 Zasebno</a>
            <a href="/app/consent" className="text-gray-400 hover:text-white">⚖️ Meje</a>
            <a href="/app/transparency" className="text-gray-400 hover:text-white">📊 Transparentnost</a>
          </div>
        </div>
      </nav>
      {children}
    </div>
  )
}
