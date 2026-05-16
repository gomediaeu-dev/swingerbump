import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getCurrentUser } from '@/lib/session'

/**
 * GET /api/users/profile — get current user's encrypted profile
 * Returns: { encryptedProfile, encryptedProfileNonce, publicFields }
 */
export async function GET(req: NextRequest) {
  try {
    const userId = await getCurrentUser(req)
    if (!userId) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        encryptedProfile: true,
        encryptedProfileNonce: true,
        publicProfileFields: true,
        safetyScore: true,
        isVerified: true,
        createdAt: true,
      },
    })

    if (!user) {
      return NextResponse.json({ message: 'User not found' }, { status: 404 })
    }

    // Parse JSON strings back to arrays for API response
    return NextResponse.json({
      ...user,
      publicProfileFields: user.publicProfileFields ? JSON.parse(user.publicProfileFields) : [],
    }, { status: 200 })
  } catch (error) {
    console.error('Profile GET error:', error)
    return NextResponse.json({ message: 'Error' }, { status: 500 })
  }
}

/**
 * PATCH /api/users/profile — update encrypted profile
 * Expects: { encryptedProfile, encryptedProfileNonce, publicProfileFields }
 */
export async function PATCH(req: NextRequest) {
  try {
    const userId = await getCurrentUser(req)
    if (!userId) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const { encryptedProfile, encryptedProfileNonce, publicProfileFields } = body

    if (!encryptedProfile || !encryptedProfileNonce) {
      return NextResponse.json(
        { message: 'encryptedProfile and encryptedProfileNonce required' },
        { status: 400 }
      )
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        encryptedProfile,
        encryptedProfileNonce,
        publicProfileFields: JSON.stringify(publicProfileFields || []),
      },
      select: {
        id: true,
        email: true,
        encryptedProfile: true,
        encryptedProfileNonce: true,
        publicProfileFields: true,
      },
    })

    // Parse JSON string back to array for API response
    return NextResponse.json({
      ...user,
      publicProfileFields: user.publicProfileFields ? JSON.parse(user.publicProfileFields) : [],
    }, { status: 200 })
  } catch (error) {
    console.error('Profile PATCH error:', error)
    return NextResponse.json({ message: 'Error' }, { status: 500 })
  }
}
