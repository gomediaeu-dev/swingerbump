import Link from 'next/link'
import { Button } from '@/components/ui/Button'

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-dark-bg via-nexus-900/20 to-dark-bg">
      <div className="max-w-4xl mx-auto px-4 py-20">
        <div className="text-center space-y-8">
          <h1 className="text-6xl font-bold text-white">NEXUS</h1>
          <p className="text-2xl text-gray-300">
            Where Authentic Couples Connect
          </p>
          <p className="text-gray-400 max-w-2xl mx-auto text-lg">
            Experience the most modern, verified, and private swinger platform. 
            Built for real connections with privacy-first technology.
          </p>

          <div className="flex gap-4 justify-center pt-8">
            <Link href="/login">
              <Button variant="primary" size="lg">
                Login
              </Button>
            </Link>
            <Link href="/register">
              <Button variant="secondary" size="lg">
                Join NEXUS
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-8 pt-16 text-left">
            <div>
              <h3 className="text-xl font-bold text-nexus-400 mb-2">Verified</h3>
              <p className="text-gray-400">
                Liveness detection ensures only real people on the platform
              </p>
            </div>
            <div>
              <h3 className="text-xl font-bold text-nexus-400 mb-2">Private</h3>
              <p className="text-gray-400">
                End-to-end encryption for all messages and interactions
              </p>
            </div>
            <div>
              <h3 className="text-xl font-bold text-nexus-400 mb-2">Modern</h3>
              <p className="text-gray-400">
                Beautiful design with AI-powered matching
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
