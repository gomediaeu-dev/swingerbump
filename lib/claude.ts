import Anthropic from '@anthropic-ai/sdk'

// Fallback: read API key from .env.local if not in process.env
function getApiKey(): string | undefined {
  let key = process.env.ANTHROPIC_API_KEY
  if (!key || key.includes('your_claude_api_key')) {
    try {
      const fs = require('fs') as typeof import('fs')
      const path = require('path') as typeof import('path')
      for (const name of ['.env.local', '.env']) {
        const p = path.join(process.cwd(), name)
        if (!fs.existsSync(p)) continue
        const content = fs.readFileSync(p, 'utf8')
        const m = content.match(/^\s*ANTHROPIC_API_KEY\s*=\s*"?([^"\s]+)"?/m)
        if (m && m[1] && m[1].length > 10 && !m[1].includes('your_')) {
          return m[1]
        }
      }
    } catch { /* ignore */ }
  }
  return key && key.length > 10 ? key : undefined
}

const anthropic = new Anthropic({
  apiKey: getApiKey(),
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

// Generate Serendipity daily matches (randomized top 5)
export async function generateSerendipityMatches(
  user: { firstName: string; interests: string[]; lookingFor: string[]; discretionLevel?: string; location: string },
  candidates: any[]
): Promise<{ id: string }[]> {
  const prompt = `You are a matchmaking AI for NEXUS Serendipity — a surprise daily match feature.
Your job is to find the TOP 5 most compatible profiles for ${user.firstName}, focusing on genuine chemistry over obvious overlaps.

${user.firstName}'s Profile:
- Interests: ${user.interests.join(', ')}
- Looking for: ${user.lookingFor.join(', ')}
- Location: ${user.location}
- Discretion: ${user.discretionLevel || 'standard'}

Available Candidates:
${candidates
  .map(
    (c) =>
      `ID: ${c.id}, ${c.firstName} from ${c.location}
Interests: ${c.interests.join(', ')}
Looking for: ${c.lookingFor.join(', ')}`
  )
  .join('\n\n')}

Pick the 5 best matches. Prioritize:
1. Shared core interests (not surface overlap)
2. Mutual looking-for alignment
3. Discretion level match
4. Geographic feasibility

Return JSON array: [{"id": "user_id"}, {"id": "user_id"}, ...]
Return ONLY the JSON, no other text.`

  const message = await anthropic.messages.create({
    model: 'claude-opus-4-7',
    max_tokens: 512,
    messages: [{ role: 'user', content: prompt }],
  })

  try {
    const text = message.content[0]?.type === 'text' ? message.content[0].text : ''
    const jsonMatch = text.match(/\[[\s\S]*\]/)
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0])
      // Shuffle slightly for serendipity feel
      return parsed.sort(() => Math.random() - 0.5).slice(0, 5)
    }
  } catch (error) {
    console.error('Failed to parse serendipity response:', error)
  }

  // Fallback: random 5 from candidates
  return candidates.sort(() => Math.random() - 0.5).slice(0, 5).map((c) => ({ id: c.id }))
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
