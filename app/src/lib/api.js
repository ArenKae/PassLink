const API_URL = import.meta.env.VITE_API_URL
const API_KEY = import.meta.env.VITE_API_KEY

async function request(path, options) {
  const response = await fetch(`${API_URL}/cyphers${path}`, {
    headers: { 'Content-Type': 'application/json', 'X-API-Key': API_KEY },
    ...options,
  })
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(body.detail || `Request failed (${response.status})`)
  }
  return response.json()
}

export function storeCypher(cypher, expirationTime) {
  return request('', {
    method: 'POST',
    body: JSON.stringify({ cypher, expiration_time: expirationTime }),
  })
}

export function retrieveCypher(token) {
  return request(`/${encodeURIComponent(token)}`)
}
