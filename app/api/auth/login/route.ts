import { NextRequest } from 'next/server'
import bcrypt from 'bcrypt'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json()
    const user = await prisma.user.findUnique({ where: { email } })

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return Response.json({ message: 'Invalid credentials' }, { status: 401 })
    }

    return Response.json({ userId: user.id, email: user.email }, { status: 200 })
  } catch (error) {
    return Response.json({ message: 'Login error' }, { status: 500 })
  }
}
