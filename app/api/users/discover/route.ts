import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getCurrentUser } from '@/lib/session'
import { getRateLimitRemaining } from '@/lib/feature-gate'
import { logAccess } from '@/lib/access-log'
import { rateLimits } from '@/lib/rate-limit'

interface UserSelect {
  id: string
  firstName: string
  avatar: string | null
  location: string
  interests: string // JSON string from SQLite
  lifestyle: string | null
  dateOfBirth: Date
  safetyScore: number
  isVerified: boolean
}

export async function GET(req: NextRequest) {
  // Rate limit: 100 per minute
  const rateLimitResult = await rateLimits.api(req)
  if (rateLimitResult instanceof NextResponse) {
    return rateLimitResult
  }

  try {
    const userId = await getCurrentUser(req)
    console.log('[discover] userId:', userId)
    if (!userId) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
    }

    // Fetch current user's plan and check rate limit
    const currentUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { plan: true, planExpiresAt: true },
    })

    if (!currentUser) {
      return NextResponse.json({ message: 'User not found' }, { status: 404 })
    }

    // Check rate limit for free tier (20 profiles/day)
    let remainingDiscoveries = 20
    try {
      remainingDiscoveries = await getRateLimitRemaining(userId, 'discover_per_day')
    } catch (e) {
      console.error('getRateLimitRemaining error:', e instanceof Error ? e.message : String(e))
      remainingDiscoveries = 20 // Default to allowing access
    }

    if (remainingDiscoveries <= 0) {
      try {
        await logAccess({
          userId,
          accessor: 'self',
          resourceType: 'discover',
          action: 'read',
          metadata: { rateLimitExceeded: true },
        })
      } catch (e) {
        console.error('logAccess error (rate limit):', e instanceof Error ? e.message : String(e))
      }
      return NextResponse.json(
        { message: 'Daily discover limit reached. Upgrade to premium for unlimited access.' },
        { status: 429 }
      )
    }

    // Free tier: safety score >= 40, Premium: >= 20
    const minScore = currentUser.plan === 'free' ? 40 : 20

    const users = await prisma.user.findMany({
      where: {
        id: { not: userId }, // Exclude self
        safetyScore: { gte: minScore },
      },
      select: {
        id: true,
        firstName: true,
        avatar: true,
        location: true,
        interests: true,
        lifestyle: true,
        dateOfBirth: true,
        safetyScore: true,
        isVerified: true,
      },
      take: 50,
    })

    console.log('[discover] found users:', users.length, 'minScore:', minScore, 'plan:', currentUser.plan)

    // Randomize order
    const shuffled = users.sort(() => Math.random() - 0.5)

    const profiles = shuffled.map((u: UserSelect) => ({
      id: u.id,
      firstName: u.firstName,
      avatar: u.avatar || 'https://via.placeholder.com/400',
      age: new Date().getFullYear() - u.dateOfBirth.getFullYear(),
      location: u.location,
      interests: u.interests ? JSON.parse(u.interests) : [],
      lifestyle: u.lifestyle || 'curious',
      verified: u.isVerified,
      safetyScore: u.safetyScore,
    }))

    // Log successful discover access
    try {
      await logAccess({
        userId,
        accessor: 'self',
        resourceType: 'discover',
        action: 'read',
        metadata: { profilesReturned: profiles.length, premium: currentUser.plan === 'premium' },
      })
    } catch (e) {
      console.error('logAccess error (success):', e instanceof Error ? e.message : String(e))
      // Don't fail the request if logging fails
    }

    return NextResponse.json(profiles, { status: 200 })
  } catch (error) {
    console.error('Discover error:', error instanceof Error ? error.message : String(error))
    return NextResponse.json({ message: error instanceof Error ? error.message : 'Error' }, { status: 500 })
  }
}
