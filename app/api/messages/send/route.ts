import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/session'
import { prisma } from '@/lib/db'
import { checkBoundary, isOnCooldown, recordViolation } from '@/lib/consent'
import { logAccess } from '@/lib/access-log'
import { rateLimits } from '@/lib/rate-limit'

// Send message — runs through consent gate first.
// Server stores only encrypted ciphertext + nonce (client encrypts before POST).
// Plaintext is sent to AI ONLY for boundary triage (Haiku), then discarded.
export async function POST(req: NextRequest) {
  // Rate limit: 100 per minute
  const rateLimitResult = await rateLimits.api(req)
  if (rateLimitResult instanceof NextResponse) {
    return rateLimitResult
  }
  const senderId = await getCurrentUser(req)
  if (!senderId) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })

  const { receiverId, ciphertext, ivNonce, contentHash, plaintextForGate } = await req.json()

  if (!receiverId || typeof ciphertext !== 'string' || typeof ivNonce !== 'string') {
    return NextResponse.json({ error: 'invalid payload' }, { status: 400 })
  }

  if (await isOnCooldown(senderId, receiverId)) {
    return NextResponse.json({
      error: 'cooldown',
      message: 'Na ohlajanju zaradi prejšnje kršitve meje. Sporočilo zavrnjeno.',
    }, { status: 403 })
  }

  if (typeof plaintextForGate === 'string' && plaintextForGate.length > 0) {
    const boundaries = await prisma.consentBoundary.findMany({
      where: { userId: receiverId },
      select: { topic: true, severity: true },
    })
    const violated = await checkBoundary(plaintextForGate, boundaries)
    if (violated) {
      const violation = await recordViolation(senderId, receiverId, violated, plaintextForGate)
      await logAccess({
        userId: receiverId,
        accessor: 'system',
        resourceType: 'consent',
        action: 'write',
        metadata: { type: 'auto_block', boundary: violated, violatorId: senderId },
      })
      return NextResponse.json({
        error: 'boundary_violation',
        boundary: violated,
        cooldownUntil: violation.cooldownUntil,
        message: `Sporočilo krši mejo prejemnika ("${violated}"). Blokirano za 48 ur.`,
      }, { status: 403 })
    }
  }

  // Get sender's public key for recipient to decrypt
  const sender = await prisma.user.findUnique({
    where: { id: senderId },
    select: { publicKeyForMessaging: true },
  })

  const message = await prisma.message.create({
    data: {
      senderId,
      receiverId,
      contentHash: contentHash || '',
      ivNonce,
      encryptedContent: ciphertext,
      senderPublicKey: sender?.publicKeyForMessaging || '',
    },
  })

  await prisma.user.update({
    where: { id: senderId },
    data: { messagesSent: { increment: 1 } },
  })

  await logAccess({
    userId: senderId,
    accessor: 'self',
    resourceType: 'message',
    action: 'write',
    metadata: { receiverId, encrypted: true },
  })
  await logAccess({
    userId: receiverId,
    accessor: 'other-user',
    resourceType: 'message',
    action: 'write',
    metadata: { senderId, encrypted: true },
  })

  return NextResponse.json({ id: message.id, ok: true })
}
