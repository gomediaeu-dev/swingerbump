import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcrypt'
import { prisma } from '@/lib/db'
import { createSession } from '@/lib/session'
import { rateLimits } from '@/lib/rate-limit'

export async function POST(req: NextRequest) {
  // Rate limit: 5 attempts per 15 minutes
  const rateLimitResult = await rateLimits.auth(req)
  if (rateLimitResult instanceof NextResponse) {
    return rateLimitResult
  }
  try {
    const { email, password } = await req.json()

    if (!email || !password) {
      return NextResponse.json({ message: 'Email and password required' }, { status: 400 })
    }

    const user = await prisma.user.findUnique({ where: { email } })

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return NextResponse.json({ message: 'Invalid credentials' }, { status: 401 })
    }

    // Create session token
    const userAgent = req.headers.get('user-agent') || undefined
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || req.headers.get('x-real-ip') || undefined
    const sessionToken = await createSession(user.id, userAgent, ip)

    // Set httpOnly cookie
    const response = NextResponse.json(
      { userId: user.id, email: user.email },
      { status: 200 }
    )

    response.cookies.set('nexus_session', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60, // 30 days
    })

    return response
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json({ message: 'Login error' }, { status: 500 })
  }
}
