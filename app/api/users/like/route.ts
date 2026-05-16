import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const { likedId } = await req.json()
    const userId = 'user-123' // TODO: get from session

    await prisma.like.create({
      data: { likerId: userId, likedId },
    })

    return Response.json({ success: true })
  } catch (error) {
    return Response.json({ message: 'Error' }, { status: 500 })
  }
}
