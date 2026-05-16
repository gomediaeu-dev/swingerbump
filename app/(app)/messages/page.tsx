'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/Button'
import { Card, CardBody } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { encryptMessageDH, decryptMessageDH } from '@/lib/encryption'
import { decodeBase64 } from 'tweetnacl-util'

interface Message {
  id: string
  senderId: string
  receiverId: string
  ciphertext: string
  nonce: string
  createdAt: string
  isOwn: boolean
  senderPublicKey?: string
}

interface User {
  id: string
  firstName: string
  avatar?: string
  publicKey?: string
}

export default function MessagesPage() {
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [decryptedMessages, setDecryptedMessages] = useState<Record<string, string>>({})
  const [contacts, setContacts] = useState<User[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [userPublicKey, setUserPublicKey] = useState<string>('')
  const [userSecretKey, setUserSecretKey] = useState<Uint8Array | null>(null)
  const [copied, setCopied] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Load user's own keys from localStorage
  useEffect(() => {
    const publicKeyStr = localStorage.getItem('nexus_user_public_key')
    const secretKeyStr = localStorage.getItem('nexus_user_secret_key')

    if (publicKeyStr) setUserPublicKey(publicKeyStr)
    if (secretKeyStr) {
      try {
        const keyBytes = decodeBase64(secretKeyStr)
        setUserSecretKey(keyBytes)
      } catch (error) {
        console.error('Failed to load secret key:', error)
      }
    }

    loadContacts()
  }, [])

  // Load messages when contact is selected
  useEffect(() => {
    if (selectedUserId) {
      loadMessages(selectedUserId)
    }
  }, [selectedUserId])

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function loadContacts() {
    try {
      // Get list of users we've contacted or been contacted by
      const res = await fetch('/api/messages')
      if (!res.ok) return

      const data = await res.json()
      const msgs: Message[] = data.messages

      // Extract unique contact IDs
      const contactIds = new Set<string>()
      msgs.forEach((m) => {
        if (m.senderId === localStorage.getItem('userId')) {
          contactIds.add(m.receiverId)
        } else {
          contactIds.add(m.senderId)
        }
      })

      // Load contact info (simplified - in production would fetch from users API)
      const contactList: User[] = Array.from(contactIds).map((id) => ({
        id,
        firstName: `User ${id.slice(0, 8)}`,
      }))

      setContacts(contactList)
    } catch (error) {
      console.error('Failed to load contacts:', error)
    }
  }

  async function loadMessages(otherId: string) {
    try {
      setLoading(true)
      const res = await fetch(`/api/messages?withUserId=${otherId}`)
      if (!res.ok) return

      const data = await res.json()
      const msgs: Message[] = data.messages

      setMessages(msgs)

      // Decrypt messages
      if (userSecretKey) {
        const decrypted: Record<string, string> = {}
        for (const msg of msgs) {
          try {
            if (!msg.senderPublicKey) continue

            const senderPublicKey = decodeBase64(msg.senderPublicKey)
            const plaintext = decryptMessageDH(msg.ciphertext, msg.nonce, senderPublicKey, userSecretKey)
            if (plaintext) {
              decrypted[msg.id] = plaintext
            }
          } catch (error) {
            console.error(`Failed to decrypt message ${msg.id}:`, error)
          }
        }
        setDecryptedMessages(decrypted)
      }
    } catch (error) {
      console.error('Failed to load messages:', error)
    } finally {
      setLoading(false)
    }
  }

  async function sendMessage() {
    if (!newMessage.trim() || !selectedUserId || !userSecretKey) return

    setSending(true)
    try {
      // Fetch recipient's public key if not cached
      let recipientPublicKeyStr = localStorage.getItem(`nexus_public_key_${selectedUserId}`)
      if (!recipientPublicKeyStr) {
        const res = await fetch(`/api/users/${selectedUserId}/public-key`)
        if (!res.ok) {
          alert('Ne najdem javnega ključa prejemnika')
          setSending(false)
          return
        }
        const data = await res.json()
        recipientPublicKeyStr = data.publicKey
        if (!recipientPublicKeyStr) {
          alert('Prejemnik nima javnega ključa')
          setSending(false)
          return
        }
        localStorage.setItem(`nexus_public_key_${selectedUserId}`, recipientPublicKeyStr)
      }

      const recipientPublicKey = decodeBase64(recipientPublicKeyStr)

      // Encrypt message
      const encrypted = encryptMessageDH(newMessage, recipientPublicKey, userSecretKey)

      // Send to server
      const res = await fetch('/api/messages/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receiverId: selectedUserId,
          ciphertext: encrypted.ciphertext,
          ivNonce: encrypted.nonce,
          plaintextForGate: newMessage, // For consent boundary check
        }),
      })

      if (!res.ok) {
        const error = await res.json()
        if (error.error === 'boundary_violation') {
          alert(`Sporočilo krši mejo prejemnika: "${error.boundary}"`)
        } else if (error.error === 'cooldown') {
          alert('Blokirani ste za 48 ur zaradi prejšnje kršitve.')
        } else {
          alert('Napaka pri pošiljanju sporočila')
        }
        return
      }

      // Clear input and reload messages
      setNewMessage('')
      await loadMessages(selectedUserId)
    } catch (error) {
      console.error('Failed to send message:', error)
      alert('Napaka pri pošiljanju sporočila')
    } finally {
      setSending(false)
    }
  }

  function copyPublicKey() {
    if (userPublicKey) {
      navigator.clipboard.writeText(userPublicKey)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="max-w-6xl mx-auto p-4 py-8">
      <div className="grid grid-cols-3 gap-4 h-96">
        {/* Contacts list */}
        <div className="border border-dark-border rounded-lg overflow-y-auto">
          <div className="p-4 border-b border-dark-border bg-dark-surface sticky top-0">
            <p className="text-sm text-gray-300 mb-3">Tvoj javni ključ:</p>
            <div className="flex gap-2 mb-3">
              <code className="text-xs bg-dark-bg p-2 rounded flex-1 overflow-hidden text-gray-400 truncate">
                {userPublicKey ? userPublicKey.slice(0, 16) + '...' : '(ni ključa)'}
              </code>
              <Button
                size="sm"
                variant="secondary"
                onClick={copyPublicKey}
                className="text-xs"
              >
                {copied ? '✓' : 'Kopiraj'}
              </Button>
            </div>
          </div>

          <div className="p-2 space-y-1">
            {contacts.length === 0 && (
              <p className="text-gray-500 text-sm p-2">Brez pogovorov. Pošji prvo sporočilo!</p>
            )}
            {contacts.map((contact) => (
              <div
                key={contact.id}
                onClick={() => setSelectedUserId(contact.id)}
                className={`p-3 rounded cursor-pointer transition-colors ${
                  selectedUserId === contact.id
                    ? 'bg-nexus-600/30'
                    : 'hover:bg-dark-surface'
                }`}
              >
                <p className="font-medium text-white text-sm">{contact.firstName}</p>
                <p className="text-xs text-gray-500">{contact.id.slice(0, 8)}...</p>
              </div>
            ))}
          </div>
        </div>

        {/* Chat area */}
        {selectedUserId ? (
          <div className="col-span-2 border border-dark-border rounded-lg flex flex-col">
            {/* Messages */}
            <Card className="flex-1 overflow-y-auto rounded-b-none border-b">
              <CardBody className="space-y-4">
                {loading && <p className="text-gray-400 text-sm">Nalagam...</p>}
                {messages.length === 0 && !loading && (
                  <p className="text-gray-400 text-sm">Brez sporočil v tem pogovoru</p>
                )}
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-3 rounded-lg max-w-xs ${
                      msg.isOwn
                        ? 'ml-auto bg-nexus-600/40'
                        : 'mr-auto bg-dark-surface'
                    }`}
                  >
                    <p className="text-white text-sm break-words">
                      {decryptedMessages[msg.id] || '(šifriran)'}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {new Date(msg.createdAt).toLocaleTimeString('sl-SI')}
                    </p>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </CardBody>
            </Card>

            {/* Input */}
            <div className="p-4 border-t border-dark-border">
              <div className="flex gap-2">
                <Input
                  placeholder="Sporočilo (šifrirano E2E)..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && !sending && sendMessage()}
                  className="flex-1"
                  disabled={!userSecretKey}
                />
                <Button
                  onClick={sendMessage}
                  disabled={sending || !newMessage.trim()}
                  variant="primary"
                >
                  {sending ? '...' : 'Pošlji'}
                </Button>
              </div>
              {!userSecretKey && (
                <p className="text-xs text-yellow-600 mt-2">Osebni ključ ni naložen</p>
              )}
            </div>
          </div>
        ) : (
          <div className="col-span-2 border border-dark-border rounded-lg flex items-center justify-center">
            <p className="text-gray-400">Izberi pogovor za začetek</p>
          </div>
        )}
      </div>
    </div>
  )
}
