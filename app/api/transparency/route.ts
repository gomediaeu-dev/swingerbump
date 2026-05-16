import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/session'
import { buildTransparencyReport } from '@/lib/access-log'

// User-facing transparency dashboard data source.
// Defaults to last 30 days. ?from=ISO&to=ISO for custom range.
export async function GET(req: NextRequest) {
  const userId = await getCurrentUser(req)
  if (!userId) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const fromParam = searchParams.get('from')
  const toParam = searchParams.get('to')

  const to = toParam ? new Date(toParam) : new Date()
  const from = fromParam
    ? new Date(fromParam)
    : new Date(to.getTime() - 30 * 24 * 3600 * 1000)

  const report = await buildTransparencyReport(userId, from, to)
  return NextResponse.json(report)
}
