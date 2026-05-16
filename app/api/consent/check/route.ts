import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getCurrentUser } from '@/lib/session'
import { checkBoundary, isOnCooldown, recordViolation } from '@/lib/consent'
import { logAccess } from '@/lib/access-log'
import { rateLimits } from '@/lib/rate-limit'

// Called by messages API before persisting a message.
// Returns { allowed, reason, cooldownUntil? }
export async function POST(req: NextRequest) {
  // Rate limit: 100 per minute
  const rateLimitResult = await rateLimits.api(req)
  if (rateLimitResult instanceof NextResponse) {
    return rateLimitResult
  }
  const senderId = await getCurrentUser(req)
  if (!senderId) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })

  const { recipientId, content } = await req.json()
  if (!recipientId || typeof content !== 'string') {
    return NextResponse.json({ error: 'invalid payload' }, { status: 400 })
  }

  if (await isOnCooldown(senderId, recipientId)) {
    const existing = await prisma.consentViolation.findFirst({
      where: { violatorId: senderId, victimId: recipientId, resolved: false },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json({
      allowed: false,
      reason: 'cooldown',
      cooldownUntil: existing?.cooldownUntil,
      previousBoundary: existing?.boundaryTopic,
    })
  }

  const boundaries = await prisma.consentBoundary.findMany({
    where: { userId: recipientId },
    select: { topic: true, severity: true },
  })

  const violated = await checkBoundary(content, boundaries)
  if (violated) {
    const violation = await recordViolation(senderId, recipientId, violated, content)

    await logAccess({
      userId: recipientId,
      accessor: 'system',
      resourceType: 'consent',
      action: 'write',
      metadata: { type: 'violation_detected', boundary: violated, violatorId: senderId },
    })

    return NextResponse.json({
      allowed: false,
      reason: 'boundary_violation',
      boundary: violated,
      cooldownUntil: violation.cooldownUntil,
    })
  }

  return NextResponse.json({ allowed: true })
}
