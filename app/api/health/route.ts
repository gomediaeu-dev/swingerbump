import { prisma } from '@/lib/db'

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`
    return Response.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'NEXUS API',
      version: '0.1.0',
      uptime: process.uptime(),
      database: 'connected',
    })
  } catch (error) {
    console.error('Health check failed:', error)
    return Response.json(
      {
        status: 'error',
        message: error instanceof Error ? error.message : 'Unknown error',
        database: 'disconnected',
      },
      { status: 503 }
    )
  }
}
