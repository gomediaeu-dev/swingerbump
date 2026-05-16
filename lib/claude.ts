import Anthropic from '@anthropic-ai/sdk'

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})

interface UserPreferences {
  interests: string[]
  lookingFor: string[]
  discretionLevel?: string
  lifestyle?: string
}

interface MatchCandidate {
  id: string
  firstName: string
  interests: string[]
  lookingFor: string[]
  location: string
}

// AI-powered matching using Claude
export async function generateMatches(
  userPrefs: UserPreferences,
  candidates: MatchCandidate[]
): Promise<{ candidateId: string; score: number; reason: string }[]> {
  const prompt = `
You are an expert relationship advisor for the NEXUS swinger platform. 
Given a user's preferences and interests, rank candidates by compatibility.

User Preferences:
- Interests: ${userPrefs.interests.join(', ')}
- Looking for: ${userPrefs.lookingFor.join(', ')}
- Discretion: ${userPrefs.discretionLevel || 'not specified'}
- Lifestyle: ${userPrefs.lifestyle || 'not specified'}

Candidates to rank:
${candidates
  .map(
    (c) =>
      `ID: ${c.id}, ${c.firstName} from ${c.location}
  Interests: ${c.interests.join(', ')}
  Looking for: ${c.lookingFor.join(', ')}`
  )
  .join('\n\n')}

Return a JSON array with format: [{"candidateId": "...", "score": 0-100, "reason": "..."}]
Rank by genuine compatibility, not just overlap. Score 0-30 = poor, 30-70 = decent, 70+ = excellent.
Return top 10 only.
`

  const message = await anthropic.messages.create({
    model: 'claude-opus-4-7',
    max_tokens: 1024,
    messages: [{ role: 'user', content: prompt }],
  })

  try {
    const text = message.content[0]?.type === 'text' ? message.content[0].text : ''
    const jsonMatch = text.match(/\[[\s\S]*\]/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }
  } catch (error) {
    console.error('Failed to parse Claude response:', error)
  }

  return []
}

// Generate AI intro message
export async function generateIntroMessage(
  fromName: string,
  toName: string,
  fromInterests: string[],
  toInterests: string[]
): Promise<string> {
  const prompt = `You are helping ${fromName} write a charming, authentic intro message to ${toName} on NEXUS (a swinger community platform).

${fromName}'s interests: ${fromInterests.join(', ')}
${toName}'s interests: ${toInterests.join(', ')}

Write a short (2-3 sentences), genuine, flirty message that references shared interests or common ground. 
Tone: friendly, respectful, not pushy. Avoid generic openers.`

  const message = await anthropic.messages.create({
    model: 'claude-opus-4-7',
    max_tokens: 256,
    messages: [{ role: 'user', content: prompt }],
  })

  return message.content[0]?.type === 'text' ? message.content[0].text : 'Hey there!'
}

// Moderate content for inappropriate material
export async function moderateContent(text: string): Promise<{ safe: boolean; reason?: string }> {
  const prompt = `Moderate this message for a adult/swinger community platform. Check for:
1. Non-consensual requests or coercion
2. Hate speech or discrimination
3. Spam or scam patterns
4. Links to external sites (flag as suspicious)

Text: "${text}"

Respond JSON: {"safe": true/false, "reason": "..."}`

  const message = await anthropic.messages.create({
    model: 'claude-opus-4-7',
    max_tokens: 256,
    messages: [{ role: 'user', content: prompt }],
  })

  try {
    const text = message.content[0]?.type === 'text' ? message.content[0].text : ''
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }
  } catch (error) {
    console.error('Failed to parse moderation response:', error)
  }

  return { safe: true }
}
