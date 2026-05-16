'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'

interface SerendipityProfile {
  id: string
  firstName: string
  lastName: string
  age: number
  location: string
  interests: string[]
  avatar: string
  discretionLevel: string
  isVerified: boolean
}

export default function SerendipityPage() {
  const router = useRouter()
  const [selection, setSelection] = useState<any>(null)
  const [current, setCurrent] = useState<SerendipityProfile | null>(null)
  const [remaining, setRemaining] = useState(0)
  const [loading, setLoading] = useState(true)
  const [animating, setAnimating] = useState(false)

  useEffect(() => {
    fetchSerendipity()
  }, [])

  const fetchSerendipity = async () => {
    try {
      setLoading(true)
      const userId = localStorage.getItem('userId')
      const res = await fetch('/api/discover/serendipity', {
        headers: {
          'x-user-id': userId || '',
        },
      })

      if (!res.ok) {
        router.push('/discover')
        return
      }

      const data = await res.json()
      setSelection(data.selection)
      setCurrent(data.selection.current)
      setRemaining(data.selection.remaining)
    } catch (error) {
      console.error('Failed to fetch serendipity:', error)
      router.push('/discover')
    } finally {
      setLoading(false)
    }
  }

  const handleAction = async (action: 'like' | 'pass') => {
    if (!current || !selection || animating) return

    setAnimating(true)

    try {
      const userId = localStorage.getItem('userId')
      const res = await fetch('/api/discover/serendipity', {
        method: 'POST',
        headers: {
          'x-user-id': userId || '',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action,
          selectedUserId: current.id,
          selectionId: selection.id,
        }),
      })

      if (!res.ok) {
        throw new Error('Failed to update')
      }

      const data = await res.json()

      // Move to next
      if (data.selection.allMatches[data.selection.allMatches.length - data.selection.remaining]) {
        setCurrent(
          data.selection.allMatches[data.selection.allMatches.length - data.selection.remaining]
        )
        setRemaining(data.selection.remaining - 1)
      } else {
        // All done for today
        setRemaining(0)
      }
    } catch (error) {
      console.error('Action failed:', error)
    } finally {
      setAnimating(false)
    }
  }

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-nexus-500" />
      </div>
    )
  }

  if (!current || remaining === 0) {
    return (
      <div className="h-screen flex flex-col items-center justify-center gap-6 px-4">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-white mb-2">Serendipity Complete!</h1>
          <p className="text-gray-400">You've explored today's matches. Come back tomorrow for fresh discoveries.</p>
        </div>
        <Button onClick={() => router.push('/discover')} variant="primary">
          Back to Discover
        </Button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-dark-surface pt-20 pb-8 px-4">
      <div className="max-w-md mx-auto">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-white mb-2">Today's Serendipity</h1>
          <p className="text-gray-400 text-sm">{remaining} match left today</p>
        </div>

        {/* Main Card */}
        <div
          className={`bg-dark-bg rounded-2xl overflow-hidden shadow-2xl transition-all duration-300 ${
            animating ? 'scale-95 opacity-50' : 'scale-100 opacity-100'
          }`}
        >
          {/* Image */}
          {current.avatar && (
            <div className="relative w-full aspect-square bg-gray-900">
              <Image
                src={current.avatar}
                alt={current.firstName}
                fill
                className="object-cover"
              />
              {/* Gradient overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-dark-bg via-transparent to-transparent" />

              {/* Verified badge */}
              {current.isVerified && (
                <div className="absolute top-4 right-4 bg-green-500 text-white rounded-full p-2">
                  ✓
                </div>
              )}
            </div>
          )}

          {/* Profile Info */}
          <div className="p-6">
            {/* Name & Age */}
            <div className="mb-4">
              <h2 className="text-3xl font-bold text-white">
                {current.firstName}, {current.age}
              </h2>
              <p className="text-gray-400 text-sm">{current.location}</p>
            </div>

            {/* Interests */}
            {current.interests.length > 0 && (
              <div className="mb-6">
                <p className="text-gray-500 text-xs uppercase tracking-wide mb-2">Interests</p>
                <div className="flex flex-wrap gap-2">
                  {current.interests.slice(0, 5).map((interest) => (
                    <Badge key={interest} variant="default">
                      {interest}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Discretion Level */}
            {current.discretionLevel && (
              <p className="text-gray-400 text-xs mb-6">
                Discretion: <span className="text-nexus-400">{current.discretionLevel}</span>
              </p>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button
                onClick={() => handleAction('pass')}
                variant="secondary"
                className="flex-1"
                disabled={animating}
              >
                💭 Pass
              </Button>
              <Button
                onClick={() => handleAction('like')}
                variant="primary"
                className="flex-1"
                disabled={animating}
              >
                💜 Like
              </Button>
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-8">
          <div className="bg-dark-bg rounded-full h-2 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-nexus-500 to-nexus-400 transition-all duration-500"
              style={{
                width: `${remaining > 0 ? ((5 - remaining) / 5) * 100 : 100}%`,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
