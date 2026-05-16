'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'

export default function MessagesPage() {
  const [selectedChat, setSelectedChat] = useState<string | null>(null)
  const [message, setMessage] = useState('')

  const chats = [
    { id: '1', name: 'Sarah & John', lastMessage: 'Great! See you soon 😉', avatar: 'https://via.placeholder.com/40' },
    { id: '2', name: 'Emma', lastMessage: 'Thanks for the introduction!', avatar: 'https://via.placeholder.com/40' },
  ]

  return (
    <div className="max-w-4xl mx-auto p-4 py-8">
      <div className="grid grid-cols-3 gap-4 h-96">
        {/* Chat list */}
        <div className="border border-dark-border rounded-lg overflow-y-auto">
          {chats.map((chat) => (
            <div
              key={chat.id}
              onClick={() => setSelectedChat(chat.id)}
              className={`p-4 border-b border-dark-border cursor-pointer transition-colors ${
                selectedChat === chat.id ? 'bg-nexus-600/20' : 'hover:bg-dark-surface'
              }`}
            >
              <p className="font-medium text-white">{chat.name}</p>
              <p className="text-sm text-gray-400 truncate">{chat.lastMessage}</p>
            </div>
          ))}
        </div>

        {/* Chat window */}
        {selectedChat ? (
          <div className="col-span-2 border border-dark-border rounded-lg flex flex-col">
            <Card className="flex-1 overflow-y-auto rounded-b-none border-b-0">
              <CardBody>
                <div className="space-y-4">
                  <div className="bg-nexus-600/20 rounded-lg p-3 max-w-xs">
                    <p className="text-white text-sm">Hey there! Interested in meeting?</p>
                  </div>
                  <div className="bg-dark-surface rounded-lg p-3 max-w-xs ml-auto">
                    <p className="text-white text-sm">Absolutely! When are you free?</p>
                  </div>
                </div>
              </CardBody>
            </Card>

            {/* Input */}
            <div className="p-4 border-t border-dark-border">
              <div className="flex gap-2">
                <Input
                  placeholder="Type a message..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="flex-1"
                />
                <Button variant="primary">Send</Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="col-span-2 border border-dark-border rounded-lg flex items-center justify-center">
            <p className="text-gray-400">Select a chat to start messaging</p>
          </div>
        )}
      </div>
    </div>
  )
}
