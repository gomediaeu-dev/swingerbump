import crypto from 'crypto'
import { prisma } from '@/lib/db'

const SESSION_EXPIRY_DAYS = 30

/**
 * Generate a random 32-byte session token (64 hex chars)
 */
export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('hex')
}

/**
 * Create a new session for a user
 */
export async function createSession(
  userId: string,
  userAgent?: string,
  ip?: string
): Promise<string> {
  const token = generateSessionToken()
  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + SESSION_EXPIRY_DAYS)

  await prisma.session.create({
    data: {
      token,
      userId,
      expiresAt,
      userAgent,
      ip,
    },
  })

  return token
}

/**
 * Validate a session token and return the user ID if valid
 */
export async function validateSession(token: string): Promise<string | null> {
  try {
    const session = await prisma.session.findUnique({
      where: { token },
    })

    if (!session) return null
    if (new Date() > session.expiresAt) {
      await prisma.session.delete({ where: { token } })
      return null
    }

    return session.userId
  } catch {
    return null
  }
}

/**
 * Delete a session
 */
export async function deleteSession(token: string): Promise<void> {
  await prisma.session.delete({
    where: { token },
  }).catch(() => {})
}

/**
 * Delete all sessions for a user (logout from all devices)
 */
export async function deleteAllSessions(userId: string): Promise<void> {
  await prisma.session.deleteMany({
    where: { userId },
  })
}

/**
 * Get current user from session token (via cookie or header)
 */
export async function getCurrentUser(req: Request): Promise<string | null> {
  const cookieHeader = req.headers.get('cookie') || ''
  const cookies = Object.fromEntries(
    cookieHeader
      .split(';')
      .map((c) => c.trim().split('='))
      .filter((c) => c.length === 2)
  )

  const token = cookies['nexus_session']
  if (!token) return null

  return validateSession(token)
}
