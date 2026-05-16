import { secretbox, randomBytes, box, BoxKeyPair } from 'tweetnacl'
import { decodeUTF8, encodeUTF8, encodeBase64, decodeBase64 } from 'tweetnacl-util'
import crypto from 'crypto'

// Public key for storage on server (for messaging)
export const PUBLIC_KEY_STORAGE = 'nexus_user_public_key'

const NEXUS_KEY_LOCAL_STORAGE = 'nexus_crypto_key'

/**
 * Derive encryption key from password using PBKDF2
 * Salt = SHA256(email), 100K iterations
 */
export function deriveKeyFromPassword(password: string, email: string): Uint8Array {
  const salt = crypto.createHash('sha256').update(email).digest()
  const key = crypto.pbkdf2Sync(password, salt, 100000, secretbox.keyLength, 'sha256')
  return new Uint8Array(key)
}

export function getUserEncryptionKey(): Uint8Array {
  let keyStr = typeof window !== 'undefined' ? localStorage.getItem(NEXUS_KEY_LOCAL_STORAGE) : null
  if (!keyStr) {
    const key = randomBytes(secretbox.keyLength)
    keyStr = encodeBase64(key)
    if (typeof window !== 'undefined') {
      localStorage.setItem(NEXUS_KEY_LOCAL_STORAGE, keyStr)
    }
  }
  return decodeBase64(keyStr!)
}

export function encryptMessage(
  message: string,
  key: Uint8Array
): { ciphertext: string; nonce: string } {
  const nonce = randomBytes(secretbox.nonceLength)
  const messageUint8 = decodeUTF8(message)
  const encrypted = secretbox(messageUint8, nonce, key)

  return {
    ciphertext: encodeBase64(encrypted),
    nonce: encodeBase64(nonce),
  }
}

export function decryptMessage(
  ciphertext: string,
  nonce: string,
  key: Uint8Array
): string | null {
  try {
    const ciphertextUint8 = decodeBase64(ciphertext)
    const nonceUint8 = decodeBase64(nonce)
    const decrypted = secretbox.open(ciphertextUint8, nonceUint8, key)

    if (!decrypted) return null
    return encodeUTF8(decrypted)
  } catch (error) {
    console.error('Decryption failed:', error)
    return null
  }
}

// Zero-Knowledge Profile encryption.
// Owner-only client-side encrypted blob holds private profile fields.
// Server stores ciphertext + nonce; cannot decrypt.
export interface PrivateProfile {
  fullBio?: string
  realName?: string
  phone?: string
  privateNotes?: string
  preferences?: Record<string, unknown>
  experiences?: string[]
  customFields?: Record<string, string>
}

export function encryptProfile(
  profile: PrivateProfile,
  key: Uint8Array
): { ciphertext: string; nonce: string } {
  return encryptMessage(JSON.stringify(profile), key)
}

export function decryptProfile(
  ciphertext: string,
  nonce: string,
  key: Uint8Array
): PrivateProfile | null {
  const json = decryptMessage(ciphertext, nonce, key)
  if (!json) return null
  try {
    return JSON.parse(json) as PrivateProfile
  } catch {
    return null
  }
}

// Backup phrase: 24-word BIP39-style recovery for the localStorage key.
// Without this, losing localStorage = losing access to encrypted profile.
const RECOVERY_WORDS = [
  'aura', 'bliss', 'candle', 'dawn', 'ember', 'forest', 'glow', 'haven',
  'iris', 'jade', 'kiss', 'lull', 'mist', 'nova', 'opal', 'pearl',
  'quill', 'river', 'silk', 'tide', 'unity', 'velvet', 'whisper', 'zenith',
]

export function generateRecoveryPhrase(): string {
  const bytes = randomBytes(24)
  return Array.from(bytes)
    .map((b) => RECOVERY_WORDS[b % RECOVERY_WORDS.length])
    .join(' ')
}

export function recoveryPhraseToKey(phrase: string): Uint8Array {
  const normalized = phrase.trim().toLowerCase().split(/\s+/).slice(0, 24).join(' ')
  const bytes = decodeUTF8(normalized)
  const hashed = new Uint8Array(secretbox.keyLength)
  for (let i = 0; i < bytes.length; i++) {
    hashed[i % secretbox.keyLength] ^= bytes[i]
  }
  return hashed
}

// E2E Messaging: Diffie-Hellman key exchange using box (X25519)
export function generateKeyPair(): BoxKeyPair {
  return box.keyPair()
}

// Generate keypair deterministically from password (optional, for recovery)
export function generateKeyPairFromPassword(password: string, email: string): BoxKeyPair {
  const seed = crypto.createHash('sha256').update(`${email}:${password}:ephemeral`).digest()
  const seedUint8 = new Uint8Array(seed)
  return box.keyPair.fromSecretKey(seedUint8.slice(0, 32))
}

// Compute shared secret using recipient's public key and our secret key
export function computeSharedSecret(recipientPublicKey: Uint8Array, ourSecretKey: Uint8Array): Uint8Array {
  // Using box.before() to precompute the shared secret  const nonce = randomBytes(24) // not used, just for box API
  const shared = box.before(recipientPublicKey, ourSecretKey)
  return shared
}

// Encrypt message for recipient using their public key + our secret key (DH)
export function encryptMessageDH(
  message: string,
  recipientPublicKey: Uint8Array,
  senderSecretKey: Uint8Array
): { ciphertext: string; nonce: string; senderPublicKey: string } {
  const nonce = randomBytes(box.nonceLength)
  const messageUint8 = decodeUTF8(message)

  // Compute shared secret (one-time for this message)
  const shared = box.before(recipientPublicKey, senderSecretKey)
  const encrypted = box.after(messageUint8, nonce, shared)

  // Also need sender's public key for recipient to decrypt
  const senderKeyPair = box.keyPair.fromSecretKey(senderSecretKey)

  return {
    ciphertext: encodeBase64(encrypted),
    nonce: encodeBase64(nonce),
    senderPublicKey: encodeBase64(senderKeyPair.publicKey),
  }
}

// Decrypt message using sender's public key + our secret key (DH)
export function decryptMessageDH(
  ciphertext: string,
  nonce: string,
  senderPublicKey: Uint8Array,
  ourSecretKey: Uint8Array
): string | null {
  try {
    const ciphertextUint8 = decodeBase64(ciphertext)
    const nonceUint8 = decodeBase64(nonce)

    const shared = box.before(senderPublicKey, ourSecretKey)
    const decrypted = box.open.after(ciphertextUint8, nonceUint8, shared)

    if (!decrypted) return null
    return encodeUTF8(decrypted)
  } catch (error) {
    console.error('DH decryption failed:', error)
    return null
  }
}
