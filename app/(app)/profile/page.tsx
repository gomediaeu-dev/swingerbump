'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { deriveKeyFromPassword, encryptProfile, decryptProfile } from '@/lib/encryption'

interface Profile {
  email?: string
  fullBio?: string
  realName?: string
  interests?: string[]
  lookingFor?: string[]
  location?: string
  preferences?: Record<string, unknown>
}

export default function ProfilePage() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [password, setPassword] = useState('')
  const [localData, setLocalData] = useState<Profile>({})

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await fetch('/api/users/profile')
        if (!res.ok) throw new Error('Failed to load profile')

        const user = await res.json()

        // If encrypted profile exists, decrypt it
        if (user.encryptedProfile && user.encryptedProfileNonce && password) {
          try {
            const key = deriveKeyFromPassword(password, user.email)
            const decrypted = decryptProfile(user.encryptedProfile, user.encryptedProfileNonce, key)
            if (decrypted) {
              setProfile({ email: user.email, ...decrypted })
              setLocalData({ email: user.email, ...decrypted })
              return
            }
          } catch (e) {
            console.error('Decryption failed:', e)
          }
        }

        setProfile({ email: user.email })
        setLocalData({ email: user.email })
      } catch (error) {
        console.error('Load profile error:', error)
      } finally {
        setLoading(false)
      }
    }

    if (password) loadProfile()
    else setLoading(false)
  }, [password])

  const handleSave = async () => {
    if (!password) {
      alert('Enter password to save encrypted profile')
      return
    }

    setSaving(true)
    try {
      const key = deriveKeyFromPassword(password, localData.email || '')
      const { ciphertext, nonce } = encryptProfile(
        {
          fullBio: localData.fullBio,
          realName: localData.realName,
          interests: localData.interests,
          lookingFor: localData.lookingFor,
          location: localData.location,
          preferences: localData.preferences,
        },
        key
      )

      const res = await fetch('/api/users/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          encryptedProfile: ciphertext,
          encryptedProfileNonce: nonce,
          publicProfileFields: ['location', 'interests'],
        }),
      })

      if (!res.ok) throw new Error('Save failed')
      setProfile({ ...localData })
      setEditing(false)
      alert('Profile saved encrypted!')
    } catch (error) {
      console.error('Save error:', error)
      alert('Failed to save profile')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="text-center p-8 text-white">Loading...</div>

  return (
    <div className="max-w-4xl mx-auto p-4 py-8">
      {!password && !editing && (
        <Card className="mb-6 border-nexus-600">
          <CardBody className="text-center">
            <p className="text-yellow-400 mb-4">🔐 Zero-Knowledge Profile</p>
            <p className="text-gray-300 mb-4">Only you can see your profile. Enter password to decrypt.</p>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full bg-dark-bg border border-dark-border rounded-lg p-3 text-white mb-4"
            />
            <Button onClick={() => setPassword(password)} className="w-full">
              Unlock Profile
            </Button>
          </CardBody>
        </Card>
      )}

      {(password || editing) && (
        <div className="grid grid-cols-3 gap-6">
          <div>
            <Card>
              <CardBody className="text-center">
                <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-gradient-to-br from-nexus-600 to-nexus-800 flex items-center justify-center text-4xl font-bold text-white">
                  {(localData.realName || 'U')[0].toUpperCase()}
                </div>
                <h2 className="text-xl font-bold text-white mb-2">{localData.realName || 'Your Profile'}</h2>
                <Badge variant="success" className="mb-4">
                  🔒 Encrypted
                </Badge>
                <p className="text-gray-400 mb-4">{localData.location || 'Location'}</p>
                <Button
                  variant={editing ? 'secondary' : 'primary'}
                  size="sm"
                  className="w-full"
                  onClick={() => (editing ? handleSave() : setEditing(true))}
                  disabled={saving}
                >
                  {saving ? 'Saving...' : editing ? 'Save Profile' : 'Edit Profile'}
                </Button>
              </CardBody>
            </Card>
          </div>

          <div className="col-span-2 space-y-4">
            <Card>
              <CardHeader>
                <h3 className="text-lg font-bold text-white">About</h3>
              </CardHeader>
              <CardBody>
                {editing ? (
                  <textarea
                    value={localData.fullBio || ''}
                    onChange={(e) => setLocalData({ ...localData, fullBio: e.target.value })}
                    className="w-full bg-dark-bg border border-dark-border rounded-lg p-3 text-white placeholder-gray-500 focus:ring-2 focus:ring-nexus-500"
                    rows={4}
                    placeholder="Your private bio..."
                  />
                ) : (
                  <p className="text-gray-300">{localData.fullBio || 'No bio yet'}</p>
                )}
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <h3 className="text-lg font-bold text-white">Interests</h3>
              </CardHeader>
              <CardBody>
                {editing ? (
                  <input
                    type="text"
                    value={(localData.interests || []).join(', ')}
                    onChange={(e) =>
                      setLocalData({
                        ...localData,
                        interests: e.target.value.split(',').map((i) => i.trim()),
                      })
                    }
                    className="w-full bg-dark-bg border border-dark-border rounded-lg p-3 text-white"
                    placeholder="comma, separated"
                  />
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {(localData.interests || []).map((interest) => (
                      <Badge key={interest} variant="default">
                        {interest}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardBody>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}
                ))}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h3 className="text-lg font-bold text-white">Privacy Settings</h3>
            </CardHeader>
            <CardBody className="space-y-3">
              <div>
                <label className="text-gray-300 text-sm">Discretion Level</label>
                <select className="w-full mt-1 bg-dark-surface border border-dark-border rounded-lg px-3 py-2 text-white">
                  <option>Very Private</option>
                  <option>Private</option>
                  <option>Open</option>
                </select>
              </div>
              <div>
                <label className="text-gray-300 text-sm">Show Online Status</label>
                <input type="checkbox" className="mt-2" defaultChecked />
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h3 className="text-lg font-bold text-white">Account</h3>
            </CardHeader>
            <CardBody className="space-y-2">
              <Button variant="secondary" size="sm" className="w-full">
                Change Password
              </Button>
              <Button variant="secondary" size="sm" className="w-full">
                Download My Data
              </Button>
              <Button variant="ghost" size="sm" className="w-full text-red-400">
                Delete Account
              </Button>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  )
}
