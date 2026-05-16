import { NextRequest } from 'next/server'
import bcrypt from 'bcrypt'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { email, password, firstName, lastName, dateOfBirth } = body

    if (!email || !password) {
      return Response.json({ message: 'Missing fields' }, { status: 400 })
    }

    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      return Response.json({ message: 'Email exists' }, { status: 400 })
    }

    const hash = await bcrypt.hash(password, 10)
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: hash,
        firstName: firstName || email.split('@')[0],
        lastName: lastName || '',
        dateOfBirth: new Date(dateOfBirth || Date.now()),
        gender: 'male',
        location: '',
      },
    })

    return Response.json({ userId: user.id }, { status: 201 })
  } catch (error) {
    console.error(error)
    return Response.json({ message: 'Error' }, { status: 500 })
  }
}
