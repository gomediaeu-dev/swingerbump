'use client'

import { Button } from '@/components/ui/Button'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'

export default function ProfilePage() {
  return (
    <div className="max-w-4xl mx-auto p-4 py-8">
      <div className="grid grid-cols-3 gap-6">
        {/* Profile sidebar */}
        <div>
          <Card>
            <CardBody className="text-center">
              <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-gradient-to-br from-nexus-600 to-nexus-800 flex items-center justify-center text-4xl font-bold text-white">
                JD
              </div>
              <h2 className="text-xl font-bold text-white mb-2">John & Sarah</h2>
              <Badge variant="success" className="mb-4">Verified</Badge>
              <p className="text-gray-400 mb-4">Ljubljana, Slovenia</p>
              <Button variant="secondary" size="sm" className="w-full">
                Edit Profile
              </Button>
            </CardBody>
          </Card>
        </div>

        {/* Profile details */}
        <div className="col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <h3 className="text-lg font-bold text-white">About</h3>
            </CardHeader>
            <CardBody>
              <textarea
                className="w-full bg-dark-bg border border-dark-border rounded-lg p-3 text-white placeholder-gray-500 focus:ring-2 focus:ring-nexus-500"
                rows={4}
                defaultValue="We're an open-minded couple looking to explore and have fun together. New to the lifestyle but excited!"
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h3 className="text-lg font-bold text-white">Interests</h3>
            </CardHeader>
            <CardBody>
              <div className="flex flex-wrap gap-2">
                {['Voyeurism', 'Couples', 'Group Sex', 'Discretion'].map((interest) => (
                  <Badge key={interest} variant="default">
                    {interest}
                  </Badge>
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
