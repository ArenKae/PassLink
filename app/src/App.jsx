import { useState } from 'react'
import CreateForm from './components/CreateForm'
import RevealSecret from './components/RevealSecret'

function parseHash() {
  const hash = window.location.hash.slice(1)
  // No hash at all: the normal create flow, not a broken link. A hash that
  // IS present but missing its key half is a malformed/truncated link —
  // still routed to RevealSecret, which surfaces that as an error itself
  // rather than silently falling back to the create form.
  if (!hash) return null
  const [token, key] = hash.split('.')
  return { token, key }
}

function App() {
  const [reveal] = useState(parseHash)

  return (
    <div className={`card-wrap${reveal ? ' card-wrap-reveal' : ''}`}>
      <div className="card-glow" />
      <main className="card">
        <img className="logo" src="/favicon.png" alt="" width="64" height="64" />
        <h1>PassLink</h1>
        {reveal ? <RevealSecret token={reveal.token} secretKey={reveal.key} /> : <CreateForm />}
      </main>
    </div>
  )
}

export default App
