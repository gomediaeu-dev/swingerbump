import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/session'
import { verifyFaceWithLiveness, isFaceDuplicate } from '@/lib/rekognition'
import { prisma } from '@/lib/db'
import { rateLimits } from '@/lib/rate-limit'

export async function POST(req: NextRequest) {
  // Rate limit: 10 attempts per 60 minutes (critical operation)
  const rateLimitResult = await rateLimits.strict(req)
  if (rateLimitResult instanceof NextResponse) {
    return rateLimitResult
  }
  try {
    const userId = await getCurrentUser(req)
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { imageBase64 } = await req.json()
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return NextResponse.json({ error: 'Invalid image data' }, { status: 400 })
    }

    // Verify face with liveness check
    const verification = await verifyFaceWithLiveness(imageBase64)

    if (!verification.verified) {
      return NextResponse.json({
        verified: false,
        error: verification.error || 'Face verification failed',
        confidence: verification.confidence,
      }, { status: 400 })
    }

    // Check for duplicate face
    if (verification.faceId) {
      const isDuplicate = await isFaceDuplicate(verification.faceId)
      if (isDuplicate) {
        return NextResponse.json({
          verified: false,
          error: 'This face is already registered. Please use a different photo.',
        }, { status: 409 })
      }

      // Store face vector ID and mark as verified
      await prisma.user.update({
        where: { id: userId },
        data: {
          faceVectorId: verification.faceId,
          isVerified: true,
          verifiedAt: new Date(),
        },
      })
    }

    return NextResponse.json({
      verified: true,
      confidence: verification.confidence,
      message: 'Face verification successful. Your profile is now verified.',
    }, { status: 200 })
  } catch (error) {
    console.error('Face verification error:', error)
    return NextResponse.json({
      error: error instanceof Error ? error.message : 'Face verification failed',
    }, { status: 500 })
  }
}
