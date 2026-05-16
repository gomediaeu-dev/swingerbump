import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'
import { box } from 'tweetnacl'
import { encodeBase64 } from 'tweetnacl-util'
import dotenv from 'dotenv'
import path from 'path'

// Load .env
dotenv.config({ path: path.resolve(__dirname, '../.env.local') })

async function globalSetup() {
  // Seed database directly before tests
  console.log('🌱 Seeding database with test users...')
  const prisma = new PrismaClient()

  try {
    // Clean up AccessLog for seed users so rate limits start fresh
    await prisma.accessLog.deleteMany({
      where: { user: { email: { startsWith: 'seed' } } },
    }).catch(() => {}) // Ignore if table doesn't exist yet

    for (let i = 0; i < 20; i++) {
      const email = `seed${i}@test.local`
      const keypair = box.keyPair()

      await prisma.user.upsert({
        where: { email },
        update: {},
        create: {
          email,
          passwordHash: await bcrypt.hash('TestPass123!', 10),
          firstName: `Seed${i}`,
          lastName: 'User',
          dateOfBirth: new Date('1985-06-15'),
          gender: 'male',
          location: `City ${i % 5}`,
          isActive: true,
          isVerified: true,
          safetyScore: 50 + Math.floor(Math.random() * 40),
          interests: JSON.stringify(['travel', 'music', 'adventure']),
          lifestyle: 'adventurous',
          publicKeyForMessaging: encodeBase64(keypair.publicKey),
        },
      })
      console.log(`✓ ${email}`)
    }
    console.log('✅ Database seeding complete')
  } finally {
    await prisma.$disconnect()
  }

  // All seed users created directly via Prisma above — no UI registration needed
  console.log('✅ App ready for testing (seed users in database)\n')
}

export default globalSetup
