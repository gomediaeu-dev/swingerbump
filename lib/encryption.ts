import { secretbox, utils, randomBytes } from 'tweetnacl'
import { decodeUTF8, encodeUTF8, encodeBase64, decodeBase64 } from 'tweetnacl-util'

const NEXUS_KEY_LOCAL_STORAGE = 'nexus_crypto_key'

// Get or create user's encryption key (stored in localStorage)
export function getUserEncryptionKey(): Uint8Array {
  let keyStr = localStorage.getItem(NEXUS_KEY_LOCAL_STORAGE)
  if (!keyStr) {
    const key = randomBytes(secretbox.keyLength)
    keyStr = encodeBase64(key)
    localStorage.setItem(NEXUS_KEY_LOCAL_STORAGE, keyStr)
  }
  return decodeBase64(keyStr)
}

// Encrypt message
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

// Decrypt message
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
