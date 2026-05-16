import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/session'
import { prisma } from '@/lib/db'
import { logAccess } from '@/lib/access-log'

// GET /api/messages - fetch all messages for current user (encrypted)
// Optional: ?withUserId=X to filter conversations with specific user
export async function GET(req: NextRequest) {
  try {
    const userId = await getCurrentUser(req)
    if (!userId) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })

    const { searchParams } = new URL(req.url)
    const withUserId = searchParams.get('withUserId')

    let whereClause: any = {
      OR: [
        { senderId: userId },
        { receiverId: userId },
      ],
    }

    if (withUserId) {
      whereClause = {
        OR: [
          { AND: [{ senderId: userId }, { receiverId: withUserId }] },
          { AND: [{ senderId: withUserId }, { receiverId: userId }] },
        ],
      }
    }

    const messages = await prisma.message.findMany({
      where: whereClause,
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        senderId: true,
        receiverId: true,
        encryptedContent: true,
        ivNonce: true,
        createdAt: true,
      },
      take: 100,
    })

    await logAccess({
      userId,
      accessor: 'self',
      resourceType: 'message',
      action: 'read',
      metadata: { count: messages.length, withUserId },
    })

    // Fetch sender/receiver public keys for decryption
    const userIds = new Set<string>()
    messages.forEach((m: typeof messages[number]) => {
      userIds.add(m.senderId)
      userIds.add(m.receiverId)
    })

    const users = await prisma.user.findMany({
      where: { id: { in: Array.from(userIds) } },
      select: { id: true, publicKeyForMessaging: true },
    })

    const publicKeyMap = Object.fromEntries(
      users.map((u: typeof users[number]) => [u.id, u.publicKeyForMessaging])
    )

    // Return messages with public keys for decryption
    return NextResponse.json({
      messages: messages.map((m: typeof messages[number]) => ({
        id: m.id,
        senderId: m.senderId,
        receiverId: m.receiverId,
        ciphertext: m.encryptedContent,
        nonce: m.ivNonce,
        createdAt: m.createdAt,
        isOwn: m.senderId === userId,
        senderPublicKey: publicKeyMap[m.senderId],
      })),
    })
  } catch (error) {
    console.error('Messages GET error:', error)
    return NextResponse.json({ error: 'Failed to fetch messages' }, { status: 500 })
  }
}
