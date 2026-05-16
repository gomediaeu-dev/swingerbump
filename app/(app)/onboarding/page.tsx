'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'

export default function OnboardingPage() {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [data, setData] = useState({
    gender: '',
    lookingFor: [],
    location: '',
    interests: [],
  })

  const genders = ['Male', 'Female', 'Non-binary']
  const lookingOptions = ['Couples', 'Single Females', 'Single Males', 'Groups']
  const interestOptions = [
    'Voyeurism',
    'Exhibitionism',
    'Group Sex',
    'BDSM',
    'Roleplay',
    'Threesomes',
  ]

  function toggleLookingFor(option: string) {
    setData((prev) => ({
      ...prev,
      lookingFor: prev.lookingFor.includes(option)
        ? prev.lookingFor.filter((x) => x !== option)
        : [...prev.lookingFor, option],
    }))
  }

  function toggleInterest(option: string) {
    setData((prev) => ({
      ...prev,
      interests: prev.interests.includes(option)
        ? prev.interests.filter((x) => x !== option)
        : [...prev.interests, option],
    }))
  }

  function handleNext() {
    if (step < 4) {
      setStep(step + 1)
    } else {
      router.push('/app/discover')
    }
  }

  return (
    <div className="max-w-2xl mx-auto p-4 py-8">
      <Card>
        <CardHeader>
          <h1 className="text-3xl font-bold text-white">
            {step === 1 && 'Tell us about yourself'}
            {step === 2 && 'What are you looking for?'}
            {step === 3 && 'Your interests'}
            {step === 4 && 'Profile complete!'}
          </h1>
          <p className="text-gray-400 mt-2">
            Step {step} of 4
          </p>
        </CardHeader>
        <CardBody>
          <div className="space-y-6">
            {/* Step 1: Gender */}
            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-white mb-3">Gender</label>
                  <div className="grid grid-cols-3 gap-3">
                    {genders.map((g) => (
                      <button
                        key={g}
                        onClick={() => setData({ ...data, gender: g })}
                        className={`p-3 rounded-lg border-2 transition-all ${
                          data.gender === g
                            ? 'border-nexus-600 bg-nexus-600/20 text-white'
                            : 'border-dark-border bg-dark-bg text-gray-400'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <Input
                    label="Location (City)"
                    placeholder="e.g., Ljubljana"
                    value={data.location}
                    onChange={(e) => setData({ ...data, location: e.target.value })}
                  />
                </div>
              </div>
            )}

            {/* Step 2: Looking for */}
            {step === 2 && (
              <div className="space-y-4">
                <p className="text-white">Select all that apply:</p>
                <div className="grid grid-cols-2 gap-3">
                  {lookingOptions.map((option) => (
                    <button
                      key={option}
                      onClick={() => toggleLookingFor(option)}
                      className={`p-3 rounded-lg border-2 transition-all text-left ${
                        data.lookingFor.includes(option)
                          ? 'border-nexus-600 bg-nexus-600/20 text-white'
                          : 'border-dark-border bg-dark-bg text-gray-400'
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 3: Interests */}
            {step === 3 && (
              <div className="space-y-4">
                <p className="text-white">Select your interests:</p>
                <div className="grid grid-cols-2 gap-3">
                  {interestOptions.map((option) => (
                    <button
                      key={option}
                      onClick={() => toggleInterest(option)}
                      className={`p-3 rounded-lg border-2 transition-all text-left ${
                        data.interests.includes(option)
                          ? 'border-nexus-600 bg-nexus-600/20 text-white'
                          : 'border-dark-border bg-dark-bg text-gray-400'
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 4: Complete */}
            {step === 4 && (
              <div className="space-y-4 text-center">
                <p className="text-xl font-bold text-white">Welcome to NEXUS! 🎉</p>
                <p className="text-gray-400">
                  Your profile is set up and verified. Start exploring authentic connections
                  today.
                </p>
              </div>
            )}

            {/* Navigation */}
            <div className="flex gap-3 pt-6 border-t border-dark-border">
              {step > 1 && (
                <Button
                  variant="secondary"
                  onClick={() => setStep(step - 1)}
                  className="flex-1"
                >
                  Back
                </Button>
              )}
              <Button
                variant="primary"
                onClick={handleNext}
                className="flex-1"
                disabled={
                  (step === 1 && (!data.gender || !data.location)) ||
                  (step === 2 && data.lookingFor.length === 0) ||
                  (step === 3 && data.interests.length === 0)
                }
              >
                {step === 4 ? 'Go to Discover' : 'Next'}
              </Button>
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  )
}
