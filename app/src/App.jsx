import { useState } from 'react'
import CardGlow from './components/CardGlow'
import CreateForm from './components/CreateForm'
import RevealSecret from './components/RevealSecret'
import RevealFile from './components/RevealFile'

function parseHash() {
  const hash = window.location.hash.slice(1)
  // No hash at all: the normal create flow, not a broken link. A hash that
  // IS present but missing its key half is a malformed/truncated link —
  // still routed to a reveal component, which surfaces that as an error
  // itself rather than silently falling back to the create form.
  if (!hash) return null
  const [token, key, kind] = hash.split('.')
  return { token, key, kind: kind === 'file' ? 'file' : 'text' }
}

function App() {
  const [reveal] = useState(parseHash)

  return (
    <div className={`card-wrap${reveal ? ' card-wrap-reveal' : ''}`}>
      <CardGlow />
      <main className="card">
        <img className="logo" src="/favicon.png" alt="" width="64" height="64" />
        <h1>PassLink</h1>
        {reveal && reveal.kind === 'file' && <RevealFile token={reveal.token} secretKey={reveal.key} />}
        {reveal && reveal.kind === 'text' && <RevealSecret token={reveal.token} secretKey={reveal.key} />}
        {!reveal && <CreateForm />}
      </main>
    </div>
  )
}

export default App
