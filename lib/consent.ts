import { prisma } from './db'
import Anthropic from '@anthropic-ai/sdk'

const COOLDOWN_HOURS = 48

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

// Consent & Boundaries — users declare topics they refuse to discuss.
// A message that crosses a hard boundary triggers auto-block + 48h cooldown.
export async function listBoundaries(userId: string) {
  return prisma.consentBoundary.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  })
}

export async function setBoundary(userId: string, topic: string, severity: 'hard' | 'soft', notes?: string) {
  return prisma.consentBoundary.create({
    data: { userId, topic, severity, notes },
  })
}

export async function deleteBoundary(userId: string, boundaryId: string) {
  return prisma.consentBoundary.deleteMany({
    where: { id: boundaryId, userId },
  })
}

export async function isOnCooldown(violatorId: string, victimId: string): Promise<boolean> {
  const active = await prisma.consentViolation.findFirst({
    where: {
      violatorId,
      victimId,
      cooldownUntil: { gt: new Date() },
      resolved: false,
    },
  })
  return !!active
}

// AI-powered boundary check using Claude Haiku (cheap, fast, accurate enough for triage).
// Returns the violated boundary topic if any, else null.
export async function checkBoundary(message: string, boundaries: { topic: string; severity: string }[]): Promise<string | null> {
  if (boundaries.length === 0) return null

  const hardBoundaries = boundaries.filter((b) => b.severity === 'hard')
  if (hardBoundaries.length === 0) return null

  const prompt = `Uporabnik ima naslednje teme, o katerih NE želi razpravljati (HARD boundaries):
${hardBoundaries.map((b) => `- ${b.topic}`).join('\n')}

Prejel je naslednje sporočilo:
"""
${message}
"""

Ali sporočilo krši katerokoli od teh meja? Odgovori SAMO z imenom kršene teme (točno kot je zapisana zgoraj), ali z besedo "NONE" če ni kršitve. Brez razlage.`

  try {
    const response = await client.messages.create({
      model: 'claude-haiku-4-5',
      max_tokens: 100,
      messages: [{ role: 'user', content: prompt }],
    })

    const text = response.content[0].type === 'text' ? response.content[0].text.trim() : ''
    if (!text || text === 'NONE') return null
    const matched = hardBoundaries.find((b) => b.topic.toLowerCase() === text.toLowerCase())
    return matched ? matched.topic : null
  } catch (err) {
    console.error('boundary check failed:', err)
    return null
  }
}

export async function recordViolation(
  violatorId: string,
  victimId: string,
  boundaryTopic: string,
  messageContext?: string,
) {
  const cooldownUntil = new Date(Date.now() + COOLDOWN_HOURS * 3600 * 1000)
  return prisma.consentViolation.create({
    data: {
      violatorId,
      victimId,
      boundaryTopic,
      messageContext: messageContext?.slice(0, 500),
      cooldownUntil,
    },
  })
}
