import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/session'
import { listBoundaries, setBoundary, deleteBoundary } from '@/lib/consent'
import { logAccess } from '@/lib/access-log'

export async function GET(req: NextRequest) {
  const userId = await getCurrentUser(req)
  if (!userId) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })

  const boundaries = await listBoundaries(userId)
  await logAccess({ userId, accessor: 'self', resourceType: 'consent', action: 'read' })
  return NextResponse.json({ boundaries })
}

export async function POST(req: NextRequest) {
  const userId = await getCurrentUser(req)
  if (!userId) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })

  const { topic, severity, notes } = await req.json()
  if (typeof topic !== 'string' || topic.trim().length === 0) {
    return NextResponse.json({ error: 'topic required' }, { status: 400 })
  }
  const sev = severity === 'soft' ? 'soft' : 'hard'

  const created = await setBoundary(userId, topic.trim(), sev, notes)
  await logAccess({
    userId,
    accessor: 'self',
    resourceType: 'consent',
    action: 'write',
    metadata: { topic: topic.trim(), severity: sev },
  })
  return NextResponse.json({ boundary: created })
}

export async function DELETE(req: NextRequest) {
  const userId = await getCurrentUser(req)
  if (!userId) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const boundaryId = searchParams.get('id')
  if (!boundaryId) return NextResponse.json({ error: 'id required' }, { status: 400 })

  await deleteBoundary(userId, boundaryId)
  await logAccess({
    userId,
    accessor: 'self',
    resourceType: 'consent',
    action: 'delete',
    metadata: { boundaryId },
  })
  return NextResponse.json({ ok: true })
}
