import { prisma } from './db'

// Data Transparency — every read/write of user data goes through this logger.
// User sees the full log in /transparency.
export type Accessor = 'self' | 'system' | 'admin' | 'anthropic' | 'supabase' | 'stripe' | 'other-user'
export type ResourceType = 'profile' | 'message' | 'like' | 'review' | 'safety-score' | 'serendipity' | 'discover' | 'consent' | 'auth' | 'payment'
export type Action = 'read' | 'write' | 'delete' | 'export' | 'share' | 'compute'

export interface AccessLogEntry {
  userId: string
  accessor: Accessor
  resourceType: ResourceType
  action: Action
  metadata?: Record<string, unknown>
}

export async function logAccess(entry: AccessLogEntry): Promise<void> {
  try {
    await prisma.accessLog.create({
      data: {
        userId: entry.userId,
        accessor: entry.accessor,
        resourceType: entry.resourceType,
        action: entry.action,
        metadata: entry.metadata ? JSON.stringify(entry.metadata) : null,
      },
    })
  } catch (err) {
    console.error('access log failed (non-fatal):', err)
  }
}

export interface TransparencyReport {
  userId: string
  from: Date
  to: Date
  totalAccesses: number
  byAccessor: Record<string, number>
  byResource: Record<string, number>
  recent: Array<{ accessor: string; resourceType: string; action: string; createdAt: Date }>
}

export async function buildTransparencyReport(
  userId: string,
  from: Date,
  to: Date,
): Promise<TransparencyReport> {
  const logs = await prisma.accessLog.findMany({
    where: { userId, createdAt: { gte: from, lte: to } },
    orderBy: { createdAt: 'desc' },
  })

  const byAccessor: Record<string, number> = {}
  const byResource: Record<string, number> = {}
  for (const log of logs) {
    byAccessor[log.accessor] = (byAccessor[log.accessor] || 0) + 1
    byResource[log.resourceType] = (byResource[log.resourceType] || 0) + 1
  }

  return {
    userId,
    from,
    to,
    totalAccesses: logs.length,
    byAccessor,
    byResource,
    recent: logs.slice(0, 50).map((l: { accessor: string; resourceType: string; action: string; createdAt: Date }) => ({
      accessor: l.accessor,
      resourceType: l.resourceType,
      action: l.action,
      createdAt: l.createdAt,
    })),
  }
}
