import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getCurrentUser } from '@/lib/session'
import { rateLimits } from '@/lib/rate-limit'

export async function POST(req: NextRequest) {
  // Rate limit: 100 per minute
  const rateLimitResult = await rateLimits.api(req)
  if (rateLimitResult instanceof NextResponse) {
    return rateLimitResult
  }
  try {
    const userId = await getCurrentUser(req)
    if (!userId) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
    }

    const { likedId } = await req.json()
    if (!likedId) {
      return NextResponse.json({ message: 'likedId required' }, { status: 400 })
    }

    // Upsert like (update if exists, create if not)
    await prisma.like.upsert({
      where: { likerId_likedId: { likerId: userId, likedId } },
      update: {},
      create: { likerId: userId, likedId },
    })

    return NextResponse.json({ success: true }, { status: 200 })
  } catch (error) {
    console.error('Like error:', error)
    return NextResponse.json({ message: 'Error' }, { status: 500 })
  }
}
