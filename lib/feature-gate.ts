import { prisma } from './db'

export type FeatureName =
  | 'serendipity'
  | 'unlimited_messaging'
  | 'advanced_filters'
  | 'group_access'
  | 'event_hosting'
  | 'safety_score_full'
  | 'data_transparency'

const PREMIUM_FEATURES: Record<FeatureName, boolean> = {
  serendipity: true,
  unlimited_messaging: true,
  advanced_filters: true,
  group_access: true,
  event_hosting: true,
  safety_score_full: true,
  data_transparency: false, // Free for all
}

const FREE_LIMITS = {
  discover_per_day: 20,
  messages_per_day: 10,
  likes_per_day: 50,
}

export async function checkFeatureAccess(userId: string, feature: FeatureName): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { plan: true, planExpiresAt: true },
  })

  if (!user) return false
  if (user.plan === 'premium') {
    if (!user.planExpiresAt || new Date() < user.planExpiresAt) {
      return true
    } else {
      // Expired subscription — downgrade to free
      await prisma.user.update({
        where: { id: userId },
        data: { plan: 'free', planExpiresAt: null },
      })
    }
  }

  return !PREMIUM_FEATURES[feature]
}

export async function canAccessFeature(userId: string, feature: FeatureName): Promise<{ allowed: boolean; reason?: string }> {
  const allowed = await checkFeatureAccess(userId, feature)

  if (!allowed && PREMIUM_FEATURES[feature]) {
    return {
      allowed: false,
      reason: `${feature} requires premium subscription`,
    }
  }

  return { allowed: true }
}

export async function getRateLimitRemaining(userId: string, limitType: keyof typeof FREE_LIMITS): Promise<number> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { plan: true, planExpiresAt: true },
  })

  if (!user) return 0
  if (user.plan === 'premium' && (!user.planExpiresAt || new Date() < user.planExpiresAt)) return 999

  const limit = FREE_LIMITS[limitType] || 0
  const resourceType = limitType === 'discover_per_day' ? 'discover'
    : limitType === 'messages_per_day' ? 'message'
    : 'like'

  const startOfDay = new Date()
  startOfDay.setHours(0, 0, 0, 0)

  const usedToday = await prisma.accessLog.count({
    where: {
      userId,
      resourceType,
      action: 'read',
      createdAt: { gte: startOfDay },
      metadata: { not: { contains: '"rateLimitExceeded":true' } },
    },
  })

  return Math.max(0, limit - usedToday)
}

export function isPremiumUser(user: { plan: string; planExpiresAt: Date | null }): boolean {
  if (user.plan !== 'premium') return false
  if (!user.planExpiresAt || new Date() >= user.planExpiresAt) {
    return false
  }
  return true
}
