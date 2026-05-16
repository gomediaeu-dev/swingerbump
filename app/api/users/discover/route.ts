import { prisma } from '@/lib/db'

export async function GET() {
  try {
    const users = await prisma.user.findMany({
      where: { isVerified: true, isActive: true },
      select: {
        id: true,
        firstName: true,
        avatar: true,
        bio: true,
        location: true,
        interests: true,
        lifestyle: true,
        dateOfBirth: true,
      },
      take: 50,
    })

    const profiles = users.map((u) => ({
      id: u.id,
      firstName: u.firstName,
      avatar: u.avatar || 'https://via.placeholder.com/400',
      age: new Date().getFullYear() - u.dateOfBirth.getFullYear(),
      location: u.location,
      interests: u.interests,
      lifestyle: u.lifestyle || 'curious',
      verified: true,
    }))

    return Response.json(profiles)
  } catch (error) {
    return Response.json({ message: 'Error' }, { status: 500 })
  }
}
