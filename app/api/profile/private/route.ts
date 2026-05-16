import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/session'
import { prisma } from '@/lib/db'
import { logAccess } from '@/lib/access-log'

// Zero-Knowledge Profile API.
// Server NEVER sees plaintext — it stores opaque ciphertext + nonce.
// Client encrypts before POST and decrypts after GET.

export async function GET(req: NextRequest) {
  const userId = await getCurrentUser(req)
  if (!userId) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      encryptedProfile: true,
      encryptedProfileNonce: true,
      publicProfileFields: true,
    },
  })

  if (!user) return NextResponse.json({ error: 'not found' }, { status: 404 })

  await logAccess({
    userId,
    accessor: 'self',
    resourceType: 'profile',
    action: 'read',
    metadata: { layer: 'encrypted' },
  })

  return NextResponse.json({
    ciphertext: user.encryptedProfile,
    nonce: user.encryptedProfileNonce,
    publicFields: user.publicProfileFields,
  })
}

export async function POST(req: NextRequest) {
  const userId = await getCurrentUser(req)
  if (!userId) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })

  const body = await req.json()
  const { ciphertext, nonce, publicFields } = body

  if (typeof ciphertext !== 'string' || typeof nonce !== 'string') {
    return NextResponse.json({ error: 'invalid payload' }, { status: 400 })
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      encryptedProfile: ciphertext,
      encryptedProfileNonce: nonce,
      publicProfileFields: Array.isArray(publicFields) ? publicFields : [],
    },
  })

  await logAccess({
    userId,
    accessor: 'self',
    resourceType: 'profile',
    action: 'write',
    metadata: { layer: 'encrypted', publicFieldsCount: publicFields?.length || 0 },
  })

  return NextResponse.json({ ok: true })
}
