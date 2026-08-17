import { useState } from 'react'
import CreateForm from './components/CreateForm'
import RevealSecret from './components/RevealSecret'

function tokenFromHash() {
  const hash = window.location.hash.slice(1)
  return hash || null
}

function App() {
  const [token] = useState(tokenFromHash)

  return (
    <main className="card">
      <img className="logo" src="/favicon.png" alt="" width="64" height="64" />
      <h1>PassLink</h1>
      {token ? <RevealSecret token={token} /> : <CreateForm />}
    </main>
  )
}

export default App
