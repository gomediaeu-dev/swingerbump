'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Card, CardBody } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'

interface Profile {
  id: string
  firstName: string
  avatar: string
  age: number
  location: string
  interests: string[]
  lifestyle: string
  verified: boolean
  safetyScore: number
}

export default function DiscoverPage() {
  const router = useRouter()
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [rateLimited, setRateLimited] = useState(false)

  useEffect(() => {
    loadProfiles()
  }, [])

  async function loadProfiles() {
    setLoading(true)
    try {
      const res = await fetch('/api/users/discover')
      if (res.status === 429) {
        setRateLimited(true)
        return
      }
      if (!res.ok) throw new Error('Failed to load')
      const data = await res.json()
      setProfiles(data)
      setRateLimited(false)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-nexus-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Loading profiles...</p>
        </div>
      </div>
    )
  }

  if (rateLimited) {
    return (
      <div className="flex items-center justify-center min-h-screen p-4">
        <Card>
          <CardBody>
            <div className="text-center space-y-4 py-4">
              <div className="text-5xl">🔒</div>
              <h2 className="text-xl font-bold text-white">Daily Limit Reached</h2>
              <p className="text-gray-400 text-sm">
                You&apos;ve browsed your 20 free profiles for today.<br />
                Upgrade to Premium for unlimited access.
              </p>
              <div className="space-y-2">
                <Button onClick={() => router.push('/upgrade')} variant="primary" size="lg" className="w-full">
                  ✨ Upgrade to Premium
                </Button>
                <p className="text-gray-500 text-xs">Resets at midnight · $9.99/month</p>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>
    )
  }

  if (profiles.length === 0 || currentIndex >= profiles.length) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Card>
          <CardBody>
            <div className="text-center">
              <p className="text-white mb-4">No more profiles right now</p>
              <Button onClick={loadProfiles} variant="primary">Refresh</Button>
            </div>
          </CardBody>
        </Card>
      </div>
    )
  }

  const profile = profiles[currentIndex]
  const progress = ((currentIndex + 1) / profiles.length) * 100

  function handleLike() {
    fetch('/api/users/like', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ likedId: profile.id }),
    }).catch(console.error)
    nextProfile()
  }

  function handlePass() {
    nextProfile()
  }

  function nextProfile() {
    setCurrentIndex((prev) => prev + 1)
  }

  return (
    <div className="max-w-2xl mx-auto p-4 py-8">
      <div className="mb-6">
        <div className="w-full bg-dark-border rounded-full h-1 overflow-hidden">
          <div
            className="bg-nexus-600 h-full transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <Card>
        <CardBody>
          <div className="space-y-4">
            <div className="aspect-square bg-dark-bg rounded-xl overflow-hidden">
              <img
                src={profile.avatar}
                alt={profile.firstName}
                className="w-full h-full object-cover"
              />
            </div>

            <div>
              <div className="flex items-center gap-2 mb-2">
                <h2 className="text-2xl font-bold text-white">
                  {profile.firstName}, {profile.age}
                </h2>
                {profile.verified && (
                  <Badge variant="success">✓ Verified</Badge>
                )}
              </div>
              <div className="flex items-center gap-2 mb-2">
                <p className="text-gray-400">{profile.location}</p>
                <Badge variant={profile.safetyScore >= 70 ? 'success' : profile.safetyScore >= 40 ? 'default' : 'error'}>
                  🛡️ {profile.safetyScore}
                </Badge>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {profile.interests.map((interest) => (
                <Badge key={interest} variant="default">
                  {interest}
                </Badge>
              ))}
            </div>

            <div className="p-4 bg-dark-bg rounded-lg">
              <p className="text-gray-400 text-sm">Lifestyle</p>
              <p className="text-white capitalize">{profile.lifestyle}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-4 border-t border-dark-border">
              <Button onClick={handlePass} variant="secondary" size="lg" className="w-full">
                Pass
              </Button>
              <Button onClick={handleLike} variant="primary" size="lg" className="w-full">
                Like ♥
              </Button>
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  )
}
