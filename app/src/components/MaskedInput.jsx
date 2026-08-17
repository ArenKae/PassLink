import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

// Single-line value (the share link) — native type="password"/"text"
// toggling works reliably everywhere, unlike the textarea masking trick.
export default function MaskedInput({ value }) {
  const [hidden, setHidden] = useState(true)

  return (
    <div className="masked-field masked-field-inline">
      <input
        className="link-field"
        type={hidden ? 'password' : 'text'}
        readOnly
        value={value}
        spellCheck={false}
        autoComplete="off"
      />
      <button
        type="button"
        className="eye-btn"
        onClick={() => setHidden((h) => !h)}
        aria-label={hidden ? 'Show link' : 'Hide link'}
      >
        {hidden ? <Eye size={18} /> : <EyeOff size={18} />}
      </button>
    </div>
  )
}
