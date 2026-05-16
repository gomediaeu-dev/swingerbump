'use client'

import { useEffect, useState } from 'react'
import { Card, CardHeader, CardBody } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'

interface Boundary {
  id: string
  topic: string
  severity: string
  notes: string | null
  createdAt: string
}

const COMMON_BOUNDARIES = [
  'spol in intimnost (preprostega tipa "pošlji sliko")',
  'finančne ponudbe',
  'fetish brez pogovora',
  'srečanja brez verifikacije',
  'alkohol in droge',
  'religija in politika',
]

export default function ConsentPage() {
  const [boundaries, setBoundaries] = useState<Boundary[]>([])
  const [loading, setLoading] = useState(true)
  const [newTopic, setNewTopic] = useState('')
  const [newSeverity, setNewSeverity] = useState<'hard' | 'soft'>('hard')
  const [newNotes, setNewNotes] = useState('')

  useEffect(() => {
    void load()
  }, [])

  async function load() {
    setLoading(true)
    const res = await fetch('/api/consent/boundaries')
    const data = await res.json()
    setBoundaries(data.boundaries || [])
    setLoading(false)
  }

  async function add() {
    if (!newTopic.trim()) return
    await fetch('/api/consent/boundaries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: newTopic.trim(), severity: newSeverity, notes: newNotes }),
    })
    setNewTopic('')
    setNewNotes('')
    setNewSeverity('hard')
    await load()
  }

  async function remove(id: string) {
    await fetch(`/api/consent/boundaries?id=${id}`, { method: 'DELETE' })
    await load()
  }

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-white mb-2">⚖️ Soglasje in meje</h2>
        <p className="text-gray-400">
          Razglasiš teme, o katerih NE želiš razpravljati. AI samodejno preveri vsako
          dohodno sporočilo. Kršitev mehke meje (soft) sproži opozorilo. Kršitev trde meje (hard)
          sproži takojšen blok in 48-urno ohlajanje.
        </p>
      </div>

      <Card>
        <CardHeader>
          <h3 className="text-xl font-semibold text-white">Dodaj novo mejo</h3>
        </CardHeader>
        <CardBody className="space-y-4">
          <Input
            placeholder="Tema (npr. politika, fetish brez pogovora, ...)"
            value={newTopic}
            onChange={(e) => setNewTopic(e.target.value)}
          />
          <div className="flex gap-3">
            <label className="flex items-center gap-2 text-gray-300">
              <input
                type="radio"
                checked={newSeverity === 'hard'}
                onChange={() => setNewSeverity('hard')}
              />
              Trda (samodejni blok + 48 h)
            </label>
            <label className="flex items-center gap-2 text-gray-300">
              <input
                type="radio"
                checked={newSeverity === 'soft'}
                onChange={() => setNewSeverity('soft')}
              />
              Mehka (le opozorilo)
            </label>
          </div>
          <textarea
            placeholder="Opcijska opomba — zakaj ti je ta meja pomembna"
            className="w-full bg-dark-bg border border-dark-border rounded-lg px-3 py-2 text-white"
            rows={2}
            value={newNotes}
            onChange={(e) => setNewNotes(e.target.value)}
          />
          <Button onClick={add}>Shrani mejo</Button>

          <div className="pt-4">
            <p className="text-sm text-gray-500 mb-2">Pogoste meje (klikni za hitro dodajanje):</p>
            <div className="flex flex-wrap gap-2">
              {COMMON_BOUNDARIES.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setNewTopic(b)}
                  className="text-xs px-3 py-1 bg-dark-bg border border-dark-border rounded-full text-gray-400 hover:text-white"
                >
                  {b}
                </button>
              ))}
            </div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h3 className="text-xl font-semibold text-white">Aktivne meje</h3>
        </CardHeader>
        <CardBody className="space-y-3">
          {loading && <p className="text-gray-400">Nalagam meje...</p>}
          {!loading && boundaries.length === 0 && (
            <p className="text-gray-500">Še nimaš nastavljenih mej.</p>
          )}
          {boundaries.map((b) => (
            <div
              key={b.id}
              className="flex items-start justify-between border-b border-dark-border pb-3"
            >
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-white font-medium">{b.topic}</span>
                  <Badge variant={b.severity === 'hard' ? 'error' : 'warning'}>
                    {b.severity === 'hard' ? 'TRDA' : 'mehka'}
                  </Badge>
                </div>
                {b.notes && <p className="text-sm text-gray-400">{b.notes}</p>}
              </div>
              <button
                onClick={() => remove(b.id)}
                className="text-sm text-red-400 hover:text-red-300"
              >
                Odstrani
              </button>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  )
}
