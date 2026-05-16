import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

interface Params {
  params: Promise<{ id: string }>
}

// GET /api/users/{id}/public-key - fetch user's public key for messaging
export async function GET(req: NextRequest, { params }: Params) {
  try {
    const { id: userId } = await params

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { publicKeyForMessaging: true },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    return NextResponse.json({
      publicKey: user.publicKeyForMessaging,
    })
  } catch (error) {
    console.error('Public key fetch error:', error)
    return NextResponse.json({ error: 'Error fetching public key' }, { status: 500 })
  }
}
