'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { Card, CardHeader, CardBody } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'

interface SafetyData {
  score: number
  band: string
  breakdown?: any[]
  updatedAt?: string
  message?: string
}

export default function SafetyScorePage() {
  const params = useParams<{ userId: string }>()
  const [data, setData] = useState<SafetyData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/users/${params.userId}/safety-score`)
      .then(async (r) => await r.json())
      .then(setData)
      .finally(() => setLoading(false))
  }, [params.userId])

  if (loading) return <div className="p-8 text-gray-400">Računam zaupanje...</div>
  if (!data) return <div className="p-8 text-gray-400">Brez podatkov.</div>

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-white mb-2">🛡 Ocena zaupanja</h2>
        <p className="text-gray-400">
          Algoritem je preglazen — vsak dejavnik in njegova teža sta javna.
        </p>
      </div>

      <Card>
        <CardBody className="text-center py-10">
          <div className="text-7xl font-bold text-white mb-2">{data.score}</div>
          <Badge variant={data.band === 'green' ? 'success' : data.band === 'red' ? 'error' : 'warning'}>
            {data.band}
          </Badge>
        </CardBody>
      </Card>

      {data.message ? (
        <Card>
          <CardBody>
            <p className="text-yellow-300 mb-2">🔒 Razčlenitev je zaklenjena</p>
            <p className="text-gray-400 text-sm">{data.message}</p>
            <a href="/app/settings" className="text-nexus-400 hover:text-nexus-300 mt-3 inline-block">
              Nadgradi v Premium →
            </a>
          </CardBody>
        </Card>
      ) : data.breakdown ? (
        <Card>
          <CardHeader>
            <h3 className="text-xl font-semibold text-white">Razčlenitev po dejavnikih</h3>
          </CardHeader>
          <CardBody className="space-y-4">
            {(data.breakdown || []).map((f: any) => (
              <div key={f.key} className="border-l-2 border-nexus-500/40 pl-4">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-white font-medium">{f.label}</span>
                  <span className="text-sm text-gray-400">
                    {f.contribution} / {f.weight} točk
                  </span>
                </div>
                <div className="w-full bg-dark-bg rounded-full h-2 mb-2">
                  <div
                    className="bg-nexus-500 h-2 rounded-full"
                    style={{ width: `${(f.contribution / f.weight) * 100}%` }}
                  />
                </div>
                <p className="text-sm text-gray-400">{f.explanation}</p>
              </div>
            ))}
          </CardBody>
        </Card>
      ) : null}

      {data.updatedAt && (
        <p className="text-xs text-gray-500 text-center">
          Izračunano: {new Date(data.updatedAt).toLocaleString('sl-SI')}
        </p>
      )}
    </div>
  )
}
