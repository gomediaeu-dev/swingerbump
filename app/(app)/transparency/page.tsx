'use client'

import { useEffect, useState } from 'react'
import { Card, CardHeader, CardBody } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'

interface Report {
  period: { from: string; to: string; label: string }
  summary: {
    totalAccesses: number
    byAccessor: Record<string, number>
    byResource: Record<string, number>
  }
  recent: Array<{ accessor: string; resourceType: string; action: string; createdAt: string }>
  message: string
}

const ACCESSOR_LABELS: Record<string, string> = {
  self: 'Ti sam(a)',
  system: 'Sistem NEXUS',
  admin: 'Administrator',
  anthropic: 'Claude AI (Anthropic)',
  supabase: 'Baza podatkov (Supabase)',
  stripe: 'Plačila (Stripe)',
  'other-user': 'Drugi uporabnik',
}

const RESOURCE_LABELS: Record<string, string> = {
  profile: 'Profil',
  message: 'Sporočila',
  like: 'Všečki',
  review: 'Ocene',
  'safety-score': 'Ocena zaupanja',
  serendipity: 'Dnevni izbor',
  consent: 'Meje soglasja',
  auth: 'Prijava',
  payment: 'Plačilo',
}

const ACTION_LABELS: Record<string, string> = {
  read: 'branje',
  write: 'zapis',
  delete: 'brisanje',
  export: 'izvoz',
  share: 'deljenje',
  compute: 'izračun',
}

export default function TransparencyPage() {
  const [report, setReport] = useState<Report | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/transparency/report')
      .then((r) => r.json())
      .then(setReport)
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="p-8 text-gray-400">Nalagam dnevnik dostopov...</div>
  if (!report) return <div className="p-8 text-gray-400">Brez podatkov.</div>

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-white mb-2">📊 Transparentnost podatkov</h2>
        <p className="text-gray-400">
          Tu vidiš VSAK dostop do svojih podatkov v zadnjih 30 dneh. Kdo, kdaj, kaj.
          Brez izjem. GDPR na steroidih.
        </p>
      </div>

      <Card>
        <CardBody className="text-center py-8">
          <div className="text-6xl font-bold text-white mb-2">{report.summary.totalAccesses}</div>
          <div className="text-gray-400">dostopov v zadnjih 30 dneh</div>
        </CardBody>
      </Card>

      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-white">Kdo je dostopal</h3>
          </CardHeader>
          <CardBody className="space-y-2">
            {Object.entries(report.summary.byAccessor).map(([key, count]) => (
              <div key={key} className="flex items-center justify-between">
                <span className="text-gray-300">{ACCESSOR_LABELS[key] || key}</span>
                <Badge>{count}×</Badge>
              </div>
            ))}
            {Object.keys(report.summary.byAccessor).length === 0 && (
              <p className="text-gray-500 text-sm">Brez dostopov.</p>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-white">Vrsta podatkov</h3>
          </CardHeader>
          <CardBody className="space-y-2">
            {Object.entries(report.summary.byResource).map(([key, count]) => (
              <div key={key} className="flex items-center justify-between">
                <span className="text-gray-300">{RESOURCE_LABELS[key] || key}</span>
                <Badge>{count}×</Badge>
              </div>
            ))}
            {Object.keys(report.summary.byResource).length === 0 && (
              <p className="text-gray-500 text-sm">Brez dostopov.</p>
            )}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <h3 className="text-lg font-semibold text-white">Zadnjih 50 dogodkov</h3>
        </CardHeader>
        <CardBody>
          <div className="space-y-2">
            {report.recent.length === 0 && (
              <p className="text-gray-500 text-sm">Brez nedavnih dostopov.</p>
            )}
            {report.recent.map((e, i) => (
              <div
                key={i}
                className="flex items-center justify-between text-sm border-b border-dark-border pb-2"
              >
                <div>
                  <span className="text-white">{ACCESSOR_LABELS[e.accessor] || e.accessor}</span>
                  <span className="text-gray-500 mx-2">→</span>
                  <span className="text-gray-300">{RESOURCE_LABELS[e.resourceType] || e.resourceType}</span>
                  <span className="text-gray-500 ml-2">({ACTION_LABELS[e.action] || e.action})</span>
                </div>
                <span className="text-gray-500 text-xs">
                  {new Date(e.createdAt).toLocaleString('sl-SI')}
                </span>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <p className="text-sm text-gray-400">
            <strong className="text-white">Zaveza NEXUS-a:</strong> Anthropic vidi le anonimne agregate
            za izračune ujemanj — nikoli posameznih profilov. Šifrirani podatki iz zasebnega
            profila so neberljivi tudi za nas. Vse dostope arhiviramo 12 mesecev za GDPR revizije.
          </p>
        </CardBody>
      </Card>
    </div>
  )
}
