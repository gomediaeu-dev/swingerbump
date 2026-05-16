'use client'

import { useEffect, useState } from 'react'

interface Props {
  userId: string
  compact?: boolean
  clickable?: boolean
}

interface ScoreResponse {
  score: number
  band: { label: string; color: string }
}

const COLOR_CLASSES: Record<string, string> = {
  green: 'bg-green-600/20 text-green-300 border-green-500/40',
  emerald: 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40',
  yellow: 'bg-yellow-600/20 text-yellow-300 border-yellow-500/40',
  orange: 'bg-orange-600/20 text-orange-300 border-orange-500/40',
  red: 'bg-red-600/20 text-red-300 border-red-500/40',
}

export function SafetyScoreBadge({ userId, compact = false, clickable = true }: Props) {
  const [data, setData] = useState<ScoreResponse | null>(null)

  useEffect(() => {
    fetch(`/api/safety-score?userId=${userId}`)
      .then((r) => r.json())
      .then((d) => setData({ score: d.score, band: d.band }))
      .catch(() => setData(null))
  }, [userId])

  if (!data) return null

  const cls = COLOR_CLASSES[data.band.color] || COLOR_CLASSES.yellow
  const content = compact ? (
    <span className={`px-2 py-0.5 rounded text-xs font-semibold border ${cls}`}>
      🛡 {data.score}
    </span>
  ) : (
    <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border ${cls}`}>
      <span className="font-bold">🛡 {data.score}</span>
      <span className="text-xs">{data.band.label}</span>
    </div>
  )

  if (clickable) {
    return (
      <a href={`/app/safety/${userId}`} className="inline-block hover:opacity-80">
        {content}
      </a>
    )
  }
  return content
}
