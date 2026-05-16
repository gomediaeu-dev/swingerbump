import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/session'
import { buildTransparencyReport } from '@/lib/access-log'

export async function GET(req: NextRequest) {
  try {
    const userId = await getCurrentUser(req)
    if (!userId) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
    }

    // Get last 30 days report
    const now = new Date()
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

    const report = await buildTransparencyReport(userId, thirtyDaysAgo, now)

    return NextResponse.json({
      period: {
        from: thirtyDaysAgo.toISOString(),
        to: now.toISOString(),
        label: 'Last 30 days',
      },
      summary: {
        totalAccesses: report.totalAccesses,
        byAccessor: report.byAccessor,
        byResource: report.byResource,
      },
      recent: report.recent,
      message: `Your data was accessed ${report.totalAccesses} times in the last 30 days.`,
    }, { status: 200 })
  } catch (error) {
    console.error('Transparency report error:', error)
    return NextResponse.json({ message: 'Error' }, { status: 500 })
  }
}
