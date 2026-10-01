import { useEffect, useRef, useState } from 'react'
import { Download, File as FileIcon, Loader2 } from 'lucide-react'
import { retrieveFile } from '../lib/api'
import * as cryptoLib from '../lib/crypto'
import { formatDateTime, formatFileSize } from '../lib/format'

export default function RevealFile({ token, secretKey }) {
  const [status, setStatus] = useState('loading') // loading | revealed | error
  const [file, setFile] = useState(null) // { filename, mimetype, data }
  const [validUntil, setValidUntil] = useState(null)
  const fetched = useRef(false)

  useEffect(() => {
    // Guards against StrictMode's dev-only double-invoke: retrieval burns
    // the secret server-side, so a second call would just see it as gone.
    if (fetched.current) return
    fetched.current = true
    if (!token || !secretKey) {
      setStatus('error')
      return
    }
    retrieveFile(token)
      .then((result) => {
        if (!result.expire_on_read) setValidUntil(result.expiration)
        return cryptoLib.importKey(secretKey).then((key) => cryptoLib.decryptFile(result.blob, key))
      })
      .then((decrypted) => {
        setFile(decrypted)
        setStatus('revealed')
      })
      // Covers "not found", "expired", and a failed/tampered decryption
      // (wrong or malformed key) under the same generic message — the
      // file is equally unrecoverable in every case.
      .catch(() => setStatus('error'))
    // Runs once for the token this view was mounted with — a link is only
    // ever meant to be revealed once anyway.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleDownload() {
    const blob = new Blob([file.data], { type: file.mimetype })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = file.filename
    link.click()
    URL.revokeObjectURL(url)
  }

  if (status === 'loading') {
    return (
      <div className="panel panel-reveal-compact">
        <div className="reveal-loading">
          <Loader2 className="spinner" size={18} />
          <p className="hint">Revealing file…</p>
        </div>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="panel panel-reveal-compact">
        <p className="hint">This file is gone — already downloaded, expired, or never existed.</p>
      </div>
    )
  }

  return (
    <div className="panel panel-reveal">
      <p className="hint">
        {validUntil
          ? `This link stays valid until ${formatDateTime(validUntil)}.`
          : 'This link is now dead — the file only existed for this one view.'}
      </p>
      <div className="file-chip">
        <FileIcon size={20} />
        <div className="file-chip-info">
          <span className="file-chip-name">{file.filename}</span>
          <span className="file-chip-size">{formatFileSize(file.data.byteLength)}</span>
        </div>
      </div>
      <button type="button" className="btn btn-primary btn-icon copy-btn" onClick={handleDownload}>
        <Download size={18} />
        Download
      </button>
    </div>
  )
}
