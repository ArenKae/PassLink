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

// Shared by text and file encryption below — operates on raw bytes so
// binary file content never round-trips through a string encoding step.
async function encryptBuffer(buffer, key) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, buffer)
  const combined = new Uint8Array(iv.length + ciphertext.byteLength)
  combined.set(iv, 0)
  combined.set(new Uint8Array(ciphertext), iv.length)
  return bufferToBase64Url(combined.buffer)
}

async function decryptBuffer(blob, key) {
  const combined = new Uint8Array(base64UrlToBuffer(blob))
  const iv = combined.slice(0, 12)
  const ciphertext = combined.slice(12)
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext)
}

export async function encrypt(plaintext, key) {
  return encryptBuffer(new TextEncoder().encode(plaintext), key)
}

export async function decrypt(blob, key) {
  return new TextDecoder().decode(await decryptBuffer(blob, key))
}

// Packs filename + mimetype + raw content into one buffer before
// encryption, so a single AES-GCM call covers all three — the server never
// unpacks this, it only ever sees the resulting ciphertext.
// Layout: [2 bytes filename length][filename utf-8][1 byte mimetype
// length][mimetype utf-8][remaining bytes: file content].
function packFilePayload(filename, mimetype, dataBuffer) {
  const nameBytes = new TextEncoder().encode(filename)
  const typeBytes = new TextEncoder().encode(mimetype || 'application/octet-stream')
  if (nameBytes.length > 0xffff) throw new Error('Filename too long.')
  if (typeBytes.length > 0xff) throw new Error('MIME type too long.')

  const header = new Uint8Array(2 + nameBytes.length + 1 + typeBytes.length)
  new DataView(header.buffer).setUint16(0, nameBytes.length)
  header.set(nameBytes, 2)
  header[2 + nameBytes.length] = typeBytes.length
  header.set(typeBytes, 3 + nameBytes.length)

  const packed = new Uint8Array(header.length + dataBuffer.byteLength)
  packed.set(header, 0)
  packed.set(new Uint8Array(dataBuffer), header.length)
  return packed.buffer
}

function unpackFilePayload(buffer) {
  const view = new DataView(buffer)
  const nameLength = view.getUint16(0)
  const filename = new TextDecoder().decode(buffer.slice(2, 2 + nameLength))
  const typeStart = 2 + nameLength
  const typeLength = view.getUint8(typeStart)
  const dataStart = typeStart + 1 + typeLength
  const mimetype = new TextDecoder().decode(buffer.slice(typeStart + 1, dataStart))
  return { filename, mimetype, data: buffer.slice(dataStart) }
}

export async function encryptFile(file, key) {
  const packed = packFilePayload(file.name, file.type, await file.arrayBuffer())
  return encryptBuffer(packed, key)
}

export async function decryptFile(blob, key) {
  return unpackFilePayload(await decryptBuffer(blob, key))
}
