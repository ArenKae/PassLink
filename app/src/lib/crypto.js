// Client-side AES-256-GCM via the native Web Crypto API — the server only
// ever sees the blob this produces, never the plaintext or the key.

export function isSupported() {
  return !!(typeof window !== 'undefined' && window.crypto && window.crypto.subtle)
}

function bufferToBase64Url(buffer) {
  let binary = ''
  const bytes = new Uint8Array(buffer)
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function base64UrlToBuffer(base64url) {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes.buffer
}

export function generateKey() {
  return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt'])
}

export async function exportKey(key) {
  const raw = await crypto.subtle.exportKey('raw', key)
  return bufferToBase64Url(raw)
}

export function importKey(base64url) {
  return crypto.subtle.importKey('raw', base64UrlToBuffer(base64url), 'AES-GCM', false, ['decrypt'])
}

export async function encrypt(plaintext, key) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const encoded = new TextEncoder().encode(plaintext)
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded)
  const combined = new Uint8Array(iv.length + ciphertext.byteLength)
  combined.set(iv, 0)
  combined.set(new Uint8Array(ciphertext), iv.length)
  return bufferToBase64Url(combined.buffer)
}

export async function decrypt(blob, key) {
  const combined = new Uint8Array(base64UrlToBuffer(blob))
  const iv = combined.slice(0, 12)
  const ciphertext = combined.slice(12)
  const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext)
  return new TextDecoder().decode(plaintext)
}
