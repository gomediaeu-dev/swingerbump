import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getCurrentUser } from '@/lib/session'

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
  try {
    const userId = await getCurrentUser(req)
    if (!userId) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
    }

    // Fetch current user's plan to determine safety score threshold
    const currentUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { plan: true },
    })

    // Free tier: safety score >= 40, Premium: >= 20
    const minScore = currentUser?.plan === 'free' ? 40 : 20

    const users = await prisma.user.findMany({
      where: {
        id: { not: userId }, // Exclude self
        isActive: true,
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

    return NextResponse.json(profiles, { status: 200 })
  } catch (error) {
    console.error('Discover error:', error)
    return NextResponse.json({ message: 'Error' }, { status: 500 })
  }
}
