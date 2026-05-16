// Prisma client initialization
// In production, this will be connected to Supabase PostgreSQL
// During build, this is a stub that will be replaced at runtime

let prisma: any = null

if (typeof window === 'undefined') {
  try {
    const { PrismaClient } = require('@prisma/client')
    prisma = new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
    })
  } catch (err) {
    // Prisma client not generated yet (build time)
    // Will be available at runtime
    prisma = {
      user: { findUnique: () => null, findMany: () => [] },
      serendipitySelection: { findFirst: () => null, create: () => null, findUnique: () => null, update: () => null },
      like: { upsert: () => null },
    }
  }
}

export const db = prisma
export { prisma }
