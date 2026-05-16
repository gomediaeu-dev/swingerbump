import { prisma } from './db'

// Verified Safety Score — transparent 0-100 algorithm.
// Every factor is visible to the user behind a paywall ("why 87?").
export interface SafetyFactor {
  key: string
  label: string
  weight: number
  value: number
  contribution: number
  explanation: string
}

export interface SafetyScoreBreakdown {
  score: number
  factors: SafetyFactor[]
  algorithmVersion: string
  computedAt: string
}

const ALGORITHM_VERSION = '2026.05.16-v1'

export async function computeSafetyScore(userId: string): Promise<SafetyScoreBreakdown> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      isVerified: true,
      verifiedAt: true,
      createdAt: true,
      reportCount: true,
      messagesSent: true,
      messagesAnswered: true,
      reviewedBy: { select: { rating: true, reliability: true, discretion: true } },
    },
  })

  if (!user) {
    throw new Error('user not found')
  }

  const factors: SafetyFactor[] = []

  // Face verification — strongest signal
  const faceVerified = user.isVerified ? 1 : 0
  factors.push({
    key: 'face_verification',
    label: 'Preverjen obraz',
    weight: 30,
    value: faceVerified,
    contribution: faceVerified * 30,
    explanation: faceVerified
      ? 'Račun ima preverjen obraz prek AWS Rekognition (živost + ujemanje s selfijem).'
      : 'Račun NIMA preverjenega obraza. Močno priporočamo verifikacijo.',
  })

  // Account age — older = more trusted (logistic ramp, plateau at 90 days)
  const ageDays = Math.max(0, (Date.now() - user.createdAt.getTime()) / 86400000)
  const ageScore = Math.min(1, ageDays / 90)
  factors.push({
    key: 'account_age',
    label: 'Starost računa',
    weight: 15,
    value: ageScore,
    contribution: Math.round(ageScore * 15),
    explanation: `Račun obstaja ${Math.floor(ageDays)} dni (cilj: 90+ dni za polni rezultat).`,
  })

  // Response rate — engagement signal
  const responseRate = user.messagesSent > 0 ? user.messagesAnswered / user.messagesSent : 0
  factors.push({
    key: 'response_rate',
    label: 'Stopnja odzivnosti',
    weight: 15,
    value: responseRate,
    contribution: Math.round(responseRate * 15),
    explanation: user.messagesSent > 0
      ? `Odgovor na ${Math.round(responseRate * 100)} % prejetih sporočil.`
      : 'Nezadostni podatki o odzivnosti (premalo poslanih sporočil).',
  })

  // Reviews — peer trust
  const reviews = user.reviewedBy as Array<{ rating: number }>
  const avgRating = reviews.length > 0
    ? reviews.reduce((sum: number, r: { rating: number }) => sum + r.rating, 0) / reviews.length
    : 0
  const reviewScore = avgRating > 0 ? (avgRating - 1) / 4 : 0
  factors.push({
    key: 'peer_reviews',
    label: 'Ocene drugih uporabnikov',
    weight: 20,
    value: reviewScore,
    contribution: Math.round(reviewScore * 20),
    explanation: reviews.length > 0
      ? `Povprečna ocena ${avgRating.toFixed(1)}/5 iz ${reviews.length} ocen po srečanjih.`
      : 'Brez ocen po srečanjih (zaupanje na podlagi ostalih faktorjev).',
  })

  // Report-free record — penalty signal
  const reportPenalty = Math.min(1, user.reportCount / 5)
  const reportScore = 1 - reportPenalty
  factors.push({
    key: 'reports',
    label: 'Brez prijav',
    weight: 20,
    value: reportScore,
    contribution: Math.round(reportScore * 20),
    explanation: user.reportCount === 0
      ? 'Račun nima prijav drugih uporabnikov.'
      : `Račun ima ${user.reportCount} prijav (po 5 prijavah ta del 0).`,
  })

  const score = Math.min(100, Math.max(0, factors.reduce((sum, f) => sum + f.contribution, 0)))

  await prisma.user.update({
    where: { id: userId },
    data: { safetyScore: score, safetyScoreUpdatedAt: new Date() },
  })

  return {
    score,
    factors,
    algorithmVersion: ALGORITHM_VERSION,
    computedAt: new Date().toISOString(),
  }
}

export function safetyBand(score: number): { label: string; color: string } {
  if (score >= 85) return { label: 'Zelo zaupanja vredno', color: 'green' }
  if (score >= 70) return { label: 'Zaupanja vredno', color: 'emerald' }
  if (score >= 50) return { label: 'Povprečno', color: 'yellow' }
  if (score >= 30) return { label: 'Nizko zaupanje', color: 'orange' }
  return { label: 'Pozor', color: 'red' }
}
