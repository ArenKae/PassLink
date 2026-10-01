import { useEffect, useRef, useState } from 'react'
import { Copy, Check, Loader2 } from 'lucide-react'
import { retrieveCypher } from '../lib/api'
import { copyToClipboard } from '../lib/clipboard'
import * as cryptoLib from '../lib/crypto'
import { formatDateTime } from '../lib/format'
import MaskedTextarea from './MaskedTextarea'

export default function RevealSecret({ token, secretKey }) {
  const [status, setStatus] = useState('loading') // loading | revealed | error
  const [cypher, setCypher] = useState(null)
  const [validUntil, setValidUntil] = useState(null)
  const [copied, setCopied] = useState(false)
  const fetched = useRef(false)

  useEffect(() => {
    // Guards against StrictMode's dev-only double-invoke: retrieval burns
    // the secret server-side, so a second call would just see it as gone.
    if (fetched.current) return
    fetched.current = true
    // Malformed/truncated link (e.g. the key half got stripped somewhere
    // along the way) — fail immediately, no point burning the token on a
    // fetch that can never be decrypted.
    if (!token || !secretKey) {
      setStatus('error')
      return
    }
    retrieveCypher(token)
      .then((result) => {
        if (!result.expire_on_read) setValidUntil(result.expiration)
        return cryptoLib.importKey(secretKey).then((key) => cryptoLib.decrypt(result.cypher, key))
      })
      .then((plaintext) => {
        setCypher(plaintext)
        setStatus('revealed')
      })
      // Covers "not found", "expired", and a failed/tampered decryption
      // (wrong or malformed key) under the same generic message — the
      // secret is equally unrecoverable in every case.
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
      <div className="panel panel-reveal-compact">
        <div className="reveal-loading">
          <Loader2 className="spinner" size={18} />
          <p className="hint">Revealing secret…</p>
        </div>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="panel panel-reveal-compact">
        <p className="hint">This secret is gone — already viewed, expired, or never existed.</p>
      </div>
    )
  }

  return (
    <div className="panel panel-reveal">
      <p className="hint">
        {validUntil
          ? `This link stays valid until ${formatDateTime(validUntil)}.`
          : 'This link is now dead — the secret only existed for this one view.'}
      </p>
      <MaskedTextarea readOnly value={cypher} />
      <button type="button" className="btn btn-primary btn-icon copy-btn" onClick={handleCopy}>
        {copied ? <Check size={18} /> : <Copy size={18} />}
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  )
}
