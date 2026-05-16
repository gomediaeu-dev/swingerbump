'use client'

import { useEffect, useState } from 'react'
import { Card, CardHeader, CardBody } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import {
  getUserEncryptionKey,
  encryptProfile,
  decryptProfile,
  generateRecoveryPhrase,
  type PrivateProfile,
} from '@/lib/encryption'

const FIELD_LABELS: Record<keyof PrivateProfile, string> = {
  fullBio: 'Polni opis (zaupno)',
  realName: 'Pravo ime',
  phone: 'Telefonska številka',
  privateNotes: 'Zasebne opombe',
  preferences: 'Preference (JSON)',
  experiences: 'Izkušnje (po vrsticah)',
  customFields: 'Lastna polja',
}

export default function PrivateProfilePage() {
  const [profile, setProfile] = useState<PrivateProfile>({})
  const [publicFields, setPublicFields] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [recovery, setRecovery] = useState<string | null>(null)

  useEffect(() => {
    void load()
  }, [])

  async function load() {
    setLoading(true)
    const key = getUserEncryptionKey()
    const res = await fetch('/api/profile/private')
    const data = await res.json()
    if (data.ciphertext && data.nonce) {
      const decrypted = decryptProfile(data.ciphertext, data.nonce, key)
      if (decrypted) setProfile(decrypted)
    }
    setPublicFields(data.publicFields || [])
    setLoading(false)
  }

  async function save() {
    setSaving(true)
    setStatus(null)
    try {
      const key = getUserEncryptionKey()
      const { ciphertext, nonce } = encryptProfile(profile, key)
      const res = await fetch('/api/profile/private', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ciphertext, nonce, publicFields }),
      })
      if (!res.ok) throw new Error('shranjevanje ni uspelo')
      setStatus('✓ Shranjeno (strežnik vidi samo šifriran blob)')
    } catch (err) {
      setStatus('Napaka: ' + (err instanceof Error ? err.message : 'unknown'))
    } finally {
      setSaving(false)
    }
  }

  function togglePublic(field: string) {
    setPublicFields((prev) =>
      prev.includes(field) ? prev.filter((f) => f !== field) : [...prev, field],
    )
  }

  function makeRecovery() {
    const phrase = generateRecoveryPhrase()
    setRecovery(phrase)
  }

  if (loading) return <div className="p-8 text-gray-400">Nalagam šifriran profil...</div>

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-white mb-2">🔒 Zasebni profil (Zero-Knowledge)</h2>
        <p className="text-gray-400">
          Ta polja so šifrirana lokalno (TweetNaCl). Strežnik shrani le neberljiv blob.
          Anthropic, Supabase in administratorji NE morejo prebrati teh podatkov.
        </p>
      </div>

      <Card>
        <CardHeader>
          <h3 className="text-xl font-semibold text-white">Šifrirana polja</h3>
        </CardHeader>
        <CardBody className="space-y-4">
          {(Object.keys(FIELD_LABELS) as Array<keyof PrivateProfile>).map((field) => {
            if (field === 'preferences' || field === 'customFields') return null
            const value = field === 'experiences'
              ? (profile.experiences || []).join('\n')
              : (profile[field] as string) || ''
            return (
              <div key={field}>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-sm text-gray-300">{FIELD_LABELS[field]}</label>
                  <div className="flex items-center gap-2">
                    <Badge variant={publicFields.includes(field) ? 'warning' : 'success'}>
                      {publicFields.includes(field) ? 'javno' : 'zasebno'}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => togglePublic(field)}
                      className="text-xs text-nexus-400 hover:text-nexus-300"
                    >
                      preklopi
                    </button>
                  </div>
                </div>
                {field === 'experiences' ? (
                  <textarea
                    className="w-full bg-dark-bg border border-dark-border rounded-lg px-3 py-2 text-white"
                    rows={4}
                    value={value}
                    onChange={(e) =>
                      setProfile({ ...profile, experiences: e.target.value.split('\n').filter(Boolean) })
                    }
                  />
                ) : (
                  <Input
                    value={value}
                    onChange={(e) => setProfile({ ...profile, [field]: e.target.value })}
                  />
                )}
              </div>
            )
          })}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h3 className="text-xl font-semibold text-white">🔑 Obnovitvena fraza</h3>
        </CardHeader>
        <CardBody className="space-y-3">
          <p className="text-sm text-gray-400">
            Brez te fraze izgubiš dostop do šifriranih podatkov, če počistiš localStorage ali
            zamenjaš napravo. Shrani jo na varno mesto.
          </p>
          {recovery ? (
            <div className="bg-dark-bg border border-yellow-600/40 rounded-lg p-4">
              <p className="text-yellow-300 font-mono break-words">{recovery}</p>
              <p className="text-xs text-gray-500 mt-2">
                Zapiši si jo OFFLINE. Ko zapustiš stran, ne bo več prikazana.
              </p>
            </div>
          ) : (
            <Button onClick={makeRecovery} variant="secondary">
              Ustvari novo obnovitveno frazo
            </Button>
          )}
        </CardBody>
      </Card>

      <div className="flex items-center gap-4">
        <Button onClick={save} disabled={saving}>
          {saving ? 'Shranjujem...' : 'Shrani šifrirano'}
        </Button>
        {status && <span className="text-sm text-gray-300">{status}</span>}
      </div>
    </div>
  )
}
