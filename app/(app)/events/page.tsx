'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'

const events = [
  {
    id: '1',
    name: 'Saturday Night Soirée',
    date: 'May 25, 2026',
    time: '22:00',
    location: 'Ljubljana',
    attendees: 34,
    verified: true,
  },
  {
    id: '2',
    name: 'Couples Getaway',
    date: 'June 1, 2026',
    time: '20:00',
    location: 'Vienna',
    attendees: 18,
    verified: true,
  },
  {
    id: '3',
    name: 'Private Pool Party',
    date: 'June 8, 2026',
    time: '19:00',
    location: 'Zagreb',
    attendees: 12,
    verified: false,
  },
]

export default function EventsPage() {
  const [attending, setAttending] = useState<string[]>([])

  return (
    <div className="max-w-4xl mx-auto p-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Lifestyle Events</h1>
        <p className="text-gray-400">Discover and attend verified events in your area</p>
      </div>

      <div className="space-y-4">
        {events.map((event) => (
          <Card key={event.id}>
            <CardBody>
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-xl font-bold text-white">{event.name}</h3>
                    {event.verified && <Badge variant="success">Verified</Badge>}
                  </div>
                  <p className="text-gray-400 mb-3">
                    {event.date} at {event.time} • {event.location}
                  </p>
                  <p className="text-sm text-gray-500">{event.attendees} people attending</p>
                </div>
                <Button
                  variant={attending.includes(event.id) ? 'secondary' : 'primary'}
                  onClick={() =>
                    setAttending((prev) =>
                      prev.includes(event.id)
                        ? prev.filter((id) => id !== event.id)
                        : [...prev, event.id]
                    )
                  }
                >
                  {attending.includes(event.id) ? 'Attending ✓' : 'Attend'}
                </Button>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  )
}
