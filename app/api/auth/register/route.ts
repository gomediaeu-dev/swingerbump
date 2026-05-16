import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcrypt'
import { prisma } from '@/lib/db'
import { createSession } from '@/lib/session'
import { box } from 'tweetnacl'
import { encodeBase64 } from 'tweetnacl-util'
import { rateLimits } from '@/lib/rate-limit'

export async function POST(req: NextRequest) {
  // Rate limit: 5 attempts per 15 minutes
  const rateLimitResult = await rateLimits.auth(req)
  if (rateLimitResult instanceof NextResponse) {
    return rateLimitResult
  }
  try {
    const body = await req.json()
    const { email, password, firstName, lastName, dateOfBirth } = body

    if (!email || !password) {
      return NextResponse.json({ message: 'Missing fields' }, { status: 400 })
    }

    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      return NextResponse.json({ message: 'Email already exists' }, { status: 400 })
    }

    // Hash password for authentication
    const passwordHash = await bcrypt.hash(password, 10)

    // Generate keypair for messaging (DH key exchange)
    const keypair = box.keyPair()
    const publicKey = encodeBase64(keypair.publicKey)

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        firstName: firstName || email.split('@')[0],
        lastName: lastName || '',
        dateOfBirth: new Date(dateOfBirth || Date.now()),
        gender: 'male',
        location: '',
        publicKeyForMessaging: publicKey,
      },
    })

    // Create session token
    const userAgent = req.headers.get('user-agent') || undefined
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || undefined
    const sessionToken = await createSession(user.id, userAgent, ip)

    // Client will derive encryption key from password: deriveKeyFromPassword(password, email)
    // Server just returns email for client to use in PBKDF2
    const response = NextResponse.json(
      {
        userId: user.id,
        email: user.email,
        publicKey,
        message: 'Registered successfully',
      },
      { status: 201 }
    )

    // Set httpOnly session cookie
    response.cookies.set('nexus_session', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60,
    })

    return response
  } catch (error) {
    console.error('Register error:', error)
    return NextResponse.json({ message: 'Registration error' }, { status: 500 })
  }
}
