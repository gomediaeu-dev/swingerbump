import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/session'
import { computeSafetyScore, safetyBand } from '@/lib/safety-score'
import { logAccess } from '@/lib/access-log'
import { prisma } from '@/lib/db'

// Safety Score API
// GET /api/safety-score?userId=X        — public: returns score + band (no factors)
// GET /api/safety-score?userId=X&full=1 — premium or self: returns full breakdown

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const targetUserId = searchParams.get('userId')
  const wantsFull = searchParams.get('full') === '1'
  const requesterId = await getCurrentUser(req)

  if (!targetUserId) {
    return NextResponse.json({ error: 'userId required' }, { status: 400 })
  }

  const breakdown = await computeSafetyScore(targetUserId)
  const band = safetyBand(breakdown.score)

  if (!wantsFull) {
    if (requesterId) {
      await logAccess({
        userId: targetUserId,
        accessor: requesterId === targetUserId ? 'self' : 'other-user',
        resourceType: 'safety-score',
        action: 'read',
        metadata: { full: false, requesterId },
      })
    }
    return NextResponse.json({ score: breakdown.score, band })
  }

  // Full breakdown gated: self or premium.
  const isSelf = requesterId === targetUserId
  let canViewFull = isSelf
  if (!canViewFull && requesterId) {
    const requester = await prisma.user.findUnique({
      where: { id: requesterId },
      select: { plan: true, planExpiresAt: true },
    })
    canViewFull = requester?.plan === 'premium' &&
      (!requester.planExpiresAt || requester.planExpiresAt > new Date())
  }

  if (!canViewFull) {
    return NextResponse.json({
      score: breakdown.score,
      band,
      gated: true,
      message: 'Polna razčlenitev je na voljo le lastniku računa ali premium uporabnikom.',
    }, { status: 402 })
  }

  await logAccess({
    userId: targetUserId,
    accessor: isSelf ? 'self' : 'other-user',
    resourceType: 'safety-score',
    action: 'read',
    metadata: { full: true, requesterId },
  })

  return NextResponse.json({ ...breakdown, band })
}
