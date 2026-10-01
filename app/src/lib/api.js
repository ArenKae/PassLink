const API_URL = import.meta.env.VITE_API_URL
const API_KEY = import.meta.env.VITE_API_KEY

// Mirrors the API's MAX_FILE_SIZE_BYTES default (api/src/config.py) — this
// is a client-side check only, to fail fast before encrypting; the API
// enforces its own limit independently on the received blob.
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024

async function request(resource, path, options) {
  const response = await fetch(`${API_URL}/${resource}${path}`, {
    headers: { 'Content-Type': 'application/json', 'X-API-Key': API_KEY },
    ...options,
  })
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(body.detail || `Request failed (${response.status})`)
  }
  return response.json()
}

export function storeCypher(cypher, expirationTime, expireOnRead) {
  return request('cyphers', '', {
    method: 'POST',
    body: JSON.stringify({ cypher, expiration_time: expirationTime, expire_on_read: expireOnRead }),
  })
}

export function retrieveCypher(token) {
  return request('cyphers', `/${encodeURIComponent(token)}`)
}

export function storeFile(blob, expirationTime, expireOnRead) {
  return request('files', '', {
    method: 'POST',
    body: JSON.stringify({ blob, expiration_time: expirationTime, expire_on_read: expireOnRead }),
  })
}

export function retrieveFile(token) {
  return request('files', `/${encodeURIComponent(token)}`)
}
