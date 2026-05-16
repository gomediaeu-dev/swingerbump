import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getCurrentUser } from '@/lib/session'
import { computeSafetyScore, safetyBand } from '@/lib/safety-score'

interface Params {
  params: Promise<{ id: string }>
}

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const userId = await getCurrentUser(req)
    if (!userId) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
    }

    const { id: targetUserId } = await params

    // Get current user's plan
    const currentUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { plan: true },
    })

    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: {
        safetyScore: true,
        safetyScoreUpdatedAt: true,
      },
    })

    if (!targetUser) {
      return NextResponse.json({ message: 'User not found' }, { status: 404 })
    }

    const band = safetyBand(targetUser.safetyScore)

    // If Premium, include full breakdown
    if (currentUser?.plan === 'premium' || userId === targetUserId) {
      const breakdown = await computeSafetyScore(targetUserId)
      return NextResponse.json(
        {
          score: targetUser.safetyScore,
          band,
          breakdown: breakdown.factors,
          updatedAt: targetUser.safetyScoreUpdatedAt,
        },
        { status: 200 }
      )
    }

    // Free tier: only score + band
    return NextResponse.json(
      {
        score: targetUser.safetyScore,
        band,
        message: 'Upgrade to Premium to see detailed breakdown',
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Safety score error:', error)
    return NextResponse.json({ message: 'Error' }, { status: 500 })
  }
}
