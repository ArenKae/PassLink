import { useEffect, useRef, useState } from 'react'
import { retrieveCypher } from '../lib/api'
import { copyToClipboard } from '../lib/clipboard'
import MaskedTextarea from './MaskedTextarea'

export default function RevealSecret({ token }) {
  const [status, setStatus] = useState('loading') // loading | revealed | error
  const [cypher, setCypher] = useState(null)
  const [copied, setCopied] = useState(false)
  const fetched = useRef(false)

  useEffect(() => {
    // Guards against StrictMode's dev-only double-invoke: retrieval burns
    // the secret server-side, so a second call would just see it as gone.
    if (fetched.current) return
    fetched.current = true
    retrieveCypher(token)
      .then((result) => {
        setCypher(result.cypher)
        setStatus('revealed')
      })
      .catch(() => setStatus('error'))
    // Runs once for the token this view was mounted with — a link is only
    // ever meant to be revealed once anyway.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleCopy() {
    if (await copyToClipboard(cypher)) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  if (status === 'loading') {
    return (
      <div className="panel">
        <p className="hint">Revealing secret…</p>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="panel">
        <p className="hint">This secret is gone — already viewed, expired, or never existed.</p>
      </div>
    )
  }

  return (
    <div className="panel">
      <p className="hint">This link is now dead — the secret only existed for this one view.</p>
      <MaskedTextarea readOnly value={cypher} />
      <button type="button" className="btn btn-secondary" onClick={handleCopy}>
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  )
}
