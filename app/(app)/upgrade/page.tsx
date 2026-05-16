'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, CardBody } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'

function UpgradeContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  // ✓ useSearchParams inside client component with Suspense wrapper below
  const [loading, setLoading] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    const success = searchParams.get('success')
    const cancelled = searchParams.get('cancelled')

    if (success === 'true') {
      setSuccessMessage('✅ Preplačilo je uspešno! Tvoj premium račun je aktiven.')
      setTimeout(() => router.push('/serendipity'), 2000)
    } else if (cancelled === 'true') {
      setErrorMessage('❌ Preplačilo je bilo preklicano. Poskusi znova.')
    }
  }, [searchParams, router])

  async function handleCheckout(planType: string) {
    setLoading(true)
    setSelectedPlan(planType)
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planType }),
      })

      if (!res.ok) throw new Error('Checkout failed')

      const data = await res.json()
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl
      } else {
        alert(`Testni način: ${data.message}`)
      }
    } catch (error) {
      console.error('Checkout error:', error)
      alert('Napaka pri nadgradi')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-6xl mx-auto p-4 py-8">
      {successMessage && (
        <div className="mb-6 p-4 bg-green-900 border border-green-700 rounded-lg text-green-200">
          {successMessage}
        </div>
      )}
      {errorMessage && (
        <div className="mb-6 p-4 bg-red-900 border border-red-700 rounded-lg text-red-200">
          {errorMessage}
        </div>
      )}

      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-white mb-4">SwingerBump Premium</h1>
        <p className="text-gray-400 text-lg">
          Odklenite polne zmogljivosti in enjoy unlimited access
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto mb-12">
        {PLANS.map((plan) => (
          <Card
            key={plan.type}
            className={`relative ${
              plan.recommended ? 'ring-2 ring-nexus-500 scale-105' : ''
            }`}
          >
            {plan.recommended && (
              <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                <Badge variant="success" className="px-4 py-1">
                  PRIPOROČENO
                </Badge>
              </div>
            )}

            <CardBody className="space-y-6">
              <div>
                <h3 className="text-2xl font-bold text-white">{plan.name}</h3>
                <div className="mt-2">
                  <span className="text-4xl font-bold text-white">{plan.price}</span>
                  <span className="text-gray-400 ml-2">{plan.interval}</span>
                </div>
              </div>

              <ul className="space-y-3">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-3 text-gray-300">
                    <span className="text-green-500">✓</span>
                    {feature}
                  </li>
                ))}
              </ul>

              <Button
                onClick={() => handleCheckout(plan.type)}
                variant={plan.recommended ? 'primary' : 'secondary'}
                className="w-full"
                disabled={loading}
              >
                {loading && selectedPlan === plan.type ? 'Nalagam...' : 'Nadgradi'}
              </Button>
            </CardBody>
          </Card>
        ))}
      </div>

      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <h3 className="text-xl font-semibold text-white">Kaj je vključeno</h3>
        </CardHeader>
        <CardBody className="space-y-4 text-gray-300">
          <div>
            <p className="font-medium text-white mb-2">🛡️ Safety Score</p>
            <p>Ogled podrobne razčlenitve dejavnikov — kako se izračuna tvoja zaupanja ocena.</p>
          </div>
          <div>
            <p className="font-medium text-white mb-2">✨ Serendipity</p>
            <p>Dnevna izbira top-5 ujemanj, ki so za tebe najbolj relevantna, izbrana s pomočjo AI.</p>
          </div>
          <div>
            <p className="font-medium text-white mb-2">💬 Unlimited Messaging</p>
            <p>Pošilaj neomejeno sporočil brez omejitev. Vsa sporočila so šifrirana E2E.</p>
          </div>
          <div>
            <p className="font-medium text-white mb-2">🔍 Advanced Filters</p>
            <p>Filtriraj po dodatnih kriterijih: vrsta coupling, lokacija, varnostna ocena, itd.</p>
          </div>
        </CardBody>
      </Card>

      <div className="mt-12 text-center text-gray-500 text-sm">
        <p>Vsi plani imajo 7-dnevni brezplačni preizkus. Ni potrebna kreditna kartica.</p>
        <p className="mt-2">Kadar koli lahko preklicaš ali spremenjaš svoj načrt.</p>
      </div>
    </div>
  )
}

const PLANS = [
  {
    type: 'monthly',
    name: 'Monthly Premium',
    price: '$9.99',
    interval: 'per month',
    features: [
      'Unlimited profiles',
      'Serendipity daily top-5',
      'Full safety score breakdown',
      'Unlimited messaging',
      'Advanced filters',
    ],
    recommended: false,
  },
  {
    type: 'annual',
    name: 'Annual Premium',
    price: '$99.99',
    interval: 'per year',
    features: [
      'Everything in Monthly',
      '20% savings',
      'Priority support',
      'Early access to features',
    ],
    recommended: true,
  },
]

export default function UpgradePage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen">Nalagam...</div>}>
      <UpgradeContent />
    </Suspense>
  )
}
