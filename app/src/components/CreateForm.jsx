import { useRef, useState } from 'react'
import { QrCode as QrCodeIcon, RotateCcw, Copy, Check, Paperclip, File as FileIcon, X } from 'lucide-react'
import { storeCypher, storeFile, MAX_FILE_SIZE_BYTES } from '../lib/api'
import { copyToClipboard } from '../lib/clipboard'
import * as cryptoLib from '../lib/crypto'
import { formatFileSize } from '../lib/format'
import MaskedTextarea from './MaskedTextarea'
import MaskedInput from './MaskedInput'
import QrCode from './QrCode'

const MAX_LENGTH = 10000

const EXPIRATION_OPTIONS = [
  { value: '3m', label: '3 min' },
  { value: '5m', label: '5 min' },
  { value: '15m', label: '15 min' },
  { value: '1h', label: '1 hour' },
  { value: '3h', label: '3 hours' },
  { value: '1d', label: '1 day' },
  { value: '3d', label: '3 days' },
  { value: '1w', label: '1 week' },
]

// Interpolates the brand gradient across the button ladder: shortest ≈
// indigo end, longest ≈ violet end.
function gradientStop(index, total) {
  const from = [79, 70, 229] // #4f46e5
  const to = [139, 92, 246] // #8b5cf6
  const t = total === 1 ? 0 : index / (total - 1)
  const rgb = from.map((c, i) => Math.round(c + (to[i] - c) * t))
  return `rgb(${rgb.join(', ')})`
}

export default function CreateForm() {
  const [cypher, setCypher] = useState('')
  const [file, setFile] = useState(null)
  const [expirationTime, setExpirationTime] = useState('3m')
  const [expireOnRead, setExpireOnRead] = useState(true)
  const [status, setStatus] = useState('idle') // idle | loading | error
  const [error, setError] = useState(null)
  const [link, setLink] = useState(null)
  const [copied, setCopied] = useState(false)
  const [showQr, setShowQr] = useState(false)
  const fileInputRef = useRef(null)

  function handleAttachClick() {
    fileInputRef.current?.click()
  }

  function handleFileChange(event) {
    const selected = event.target.files[0]
    event.target.value = '' // allows re-selecting the same file later
    if (!selected) return
    if (selected.size > MAX_FILE_SIZE_BYTES) {
      setError(`File too large — max ${formatFileSize(MAX_FILE_SIZE_BYTES)}.`)
      return
    }
    setError(null)
    setCypher('')
    setFile(selected)
  }

  function handleRemoveFile() {
    setFile(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!cypher.trim() && !file) return
    setStatus('loading')
    setError(null)
    try {
      const key = await cryptoLib.generateKey()
      const keyB64 = await cryptoLib.exportKey(key)
      if (file) {
        const blob = await cryptoLib.encryptFile(file, key)
        const result = await storeFile(blob, expirationTime, expireOnRead)
        setLink(`${window.location.origin}/#${result.token}.${keyB64}.file`)
      } else {
        const blob = await cryptoLib.encrypt(cypher, key)
        const result = await storeCypher(blob, expirationTime, expireOnRead)
        setLink(`${window.location.origin}/#${result.token}.${keyB64}`)
      }
      setStatus('idle')
    } catch (err) {
      setError(err.message)
      setStatus('error')
    }
  }

  async function handleCopy() {
    if (await copyToClipboard(link)) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  function handleReset() {
    setCypher('')
    setFile(null)
    setLink(null)
    setError(null)
    setStatus('idle')
    setShowQr(false)
  }

  if (link) {
    return (
      // Extra spacing only while the QR code is hidden: without it, this
      // state renders noticeably shorter than the create form (it has far
      // less content), so the card height — and the background glow tied
      // to it — jumps around depending on which screen happens to be
      // showing. Padding this state up to roughly the create form's own
      // height keeps the card constant between those two, so only the
      // QR-revealed state (which genuinely needs the room) is taller.
      <div className={`panel${showQr ? '' : ' panel-link-ready'}`}>
        <p className="hint">
          {expireOnRead ? 'Your link is ready — it works once.' : 'Your link is ready — it works until it expires.'}
        </p>
        <div className="link-row">
          <MaskedInput value={link} />
        </div>
        <button type="button" className="btn btn-primary btn-icon copy-btn" onClick={handleCopy}>
          {copied ? <Check size={18} /> : <Copy size={18} />}
          {copied ? 'Copied' : 'Copy link'}
        </button>
        <div className="action-row">
          <button
            type="button"
            className="btn btn-secondary btn-icon"
            onClick={() => setShowQr((v) => !v)}
          >
            <QrCodeIcon size={18} />
            {showQr ? 'Hide QR code' : 'Show QR code'}
          </button>
          <button type="button" className="btn btn-secondary btn-icon" onClick={handleReset}>
            <RotateCcw size={18} />
            Create another
          </button>
        </div>
        {showQr && (
          <div className="qr-panel">
            <div className="qr-frame">
              <QrCode value={link} size={200} />
            </div>
          </div>
        )}
      </div>
    )
  }

  if (!cryptoLib.isSupported()) {
    return (
      <div className="panel">
        <p className="error-text">
          Encryption requires a secure connection (HTTPS, or localhost) — unavailable from this address.
        </p>
      </div>
    )
  }

  return (
    <form className="panel panel-create-form" onSubmit={handleSubmit}>
      <input
        ref={fileInputRef}
        type="file"
        hidden
        onChange={handleFileChange}
      />

      {file ? (
        <div className="file-chip">
          <FileIcon size={20} />
          <div className="file-chip-info">
            <span className="file-chip-name">{file.name}</span>
            <span className="file-chip-size">{formatFileSize(file.size)}</span>
          </div>
          <button
            type="button"
            className="file-chip-remove"
            onClick={handleRemoveFile}
            aria-label="Remove attached file"
          >
            <X size={16} />
          </button>
        </div>
      ) : (
        <div className="compose-row">
          <MaskedTextarea
            placeholder="Paste or type your secret..."
            value={cypher}
            onChange={(event) => setCypher(event.target.value.slice(0, MAX_LENGTH))}
          />
          <button
            type="button"
            className="btn attach-btn"
            onClick={handleAttachClick}
            aria-label="Attach a file"
          >
            <Paperclip size={19} />
            <span className="attach-btn-label">Attach file (optional)</span>
          </button>
        </div>
      )}

      <div className="compose-meta">
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={expireOnRead}
            onChange={(event) => setExpireOnRead(event.target.checked)}
          />
          Expire on read
        </label>
        {!file && (
          <p className="char-count">
            {MAX_LENGTH - cypher.length} characters left
          </p>
        )}
      </div>

      <div className="expiration-grid">
        {EXPIRATION_OPTIONS.map((option, index) => {
          const color = gradientStop(index, EXPIRATION_OPTIONS.length)
          const selected = expirationTime === option.value
          return (
            <button
              key={option.value}
              type="button"
              className={`expiration-btn${selected ? ' selected' : ''}`}
              style={{ '--stop': color }}
              onClick={() => setExpirationTime(option.value)}
            >
              {option.label}
            </button>
          )
        })}
      </div>

      {error && <p className="error-text">{error}</p>}

      <button
        type="submit"
        className="btn btn-primary create-btn"
        disabled={(!cypher.trim() && !file) || status === 'loading'}
      >
        {status === 'loading' ? 'Creating…' : 'Create link'}
      </button>
    </form>
  )
}
