import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

// -webkit-text-security masks a multi-line, editable field per character —
// there's no standard HTML equivalent of type="password" for a textarea.
// Supported in Chromium/WebKit; Firefox falls back to a blur filter so the
// content is never left legible either way.
const SUPPORTS_TEXT_SECURITY =
  typeof CSS !== 'undefined' && CSS.supports && CSS.supports('-webkit-text-security', 'disc')

const MIN_HEIGHT = 52
const MAX_HEIGHT = 240
const MIN_THUMB_HEIGHT = 24
// Keeps the thumb clear of the textarea's rounded corners (border-radius:
// 12px) — without this, a thumb flush with the top/bottom of the content
// area visually pokes past the curve even though it's inside the
// rectangular bounds.
const TRACK_INSET = 8

export default function MaskedTextarea({ value, onChange, placeholder, readOnly = false }) {
  const [hidden, setHidden] = useState(true)
  const textareaRef = useRef(null)
  // Custom scroll thumb: the native scrollbar (even themed via
  // ::-webkit-scrollbar) still keeps its square shape and arrow buttons —
  // no CSS coating fixes that, so this renders its own rounded indicator
  // instead and hides the native one entirely. Purely visual (not
  // draggable) — actual scrolling still happens via wheel/trackpad/keys.
  const [thumb, setThumb] = useState(null) // null when content doesn't overflow

  const updateThumb = useCallback(() => {
    const textarea = textareaRef.current
    const wrapper = textarea?.parentElement
    if (!textarea || !wrapper) return
    const { scrollTop, scrollHeight, clientHeight } = textarea
    if (scrollHeight <= clientHeight + 1) {
      setThumb(null)
      return
    }
    // Measured directly via actual rendered positions rather than assumed
    // from box-model math — correct regardless of border/padding specifics.
    const textareaRect = textarea.getBoundingClientRect()
    const wrapperRect = wrapper.getBoundingClientRect()
    const contentTop = textareaRect.top - wrapperRect.top + textarea.clientTop
    const trackHeight = Math.max(clientHeight - TRACK_INSET * 2, MIN_THUMB_HEIGHT)
    const thumbHeight = Math.max((clientHeight / scrollHeight) * trackHeight, MIN_THUMB_HEIGHT)
    const scrollableDistance = scrollHeight - clientHeight
    const maxThumbTop = trackHeight - thumbHeight
    const rawTop = scrollableDistance > 0 ? (scrollTop / scrollableDistance) * maxThumbTop : 0
    // Clamped defensively: the thumb must never render outside its inset
    // track, regardless of any rounding edge case.
    const top = Math.min(Math.max(rawTop, 0), maxThumbTop) + contentTop + TRACK_INSET
    setThumb({ top, height: thumbHeight })
  }, [])

  // Defaults to a single line, grows with content up to MAX_HEIGHT, then
  // scrolls internally — measured against actual content, not line-counting.
  useLayoutEffect(() => {
    const textarea = textareaRef.current
    const wrapper = textarea?.parentElement
    if (!textarea || !wrapper) return

    const resize = () => {
      textarea.style.height = 'auto'
      // box-sizing: border-box means style.height must include the border,
      // but scrollHeight measures content+padding only (no border) —
      // without this, the set height is always a hair shorter than the
      // actual content, permanently triggering the scrollbar even when
      // empty.
      const borderWidth = textarea.offsetHeight - textarea.clientHeight
      const next = Math.min(Math.max(textarea.scrollHeight + borderWidth, MIN_HEIGHT), MAX_HEIGHT)
      textarea.style.height = `${next}px`
      updateThumb()
    }

    resize()

    // A freshly-installed PWA's very first cold launch can run this before
    // the wrapper's real rendered width has settled — measured against a
    // narrower-than-final box, the (empty) placeholder wraps across extra
    // lines, inflating scrollHeight well past what the actual layout needs
    // and pinning the field at MAX_HEIGHT. Cached relaunches never hit this
    // (layout is already stable by the time React runs), which is why it
    // only ever showed up once. Watching the wrapper's width — not the
    // textarea's own height, which `resize()` itself changes — re-corrects
    // once real layout settles, without the observer retriggering itself.
    const observer = new ResizeObserver(resize)
    observer.observe(wrapper)
    return () => observer.disconnect()
  }, [value, updateThumb])

  const maskClass = hidden ? (SUPPORTS_TEXT_SECURITY ? 'masked-dots' : 'masked-blur') : ''

  return (
    <div className="masked-field">
      <textarea
        ref={textareaRef}
        className={`cypher-input ${maskClass}`}
        value={value}
        onChange={onChange}
        onScroll={updateThumb}
        readOnly={readOnly}
        placeholder={placeholder}
        rows={1}
        spellCheck={false}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
      />
      {thumb && (
        <div className="cypher-scroll-thumb" style={{ top: `${thumb.top}px`, height: `${thumb.height}px` }} />
      )}
      <button
        type="button"
        className="eye-btn"
        onClick={() => setHidden((h) => !h)}
        aria-label={hidden ? 'Show secret' : 'Hide secret'}
      >
        {hidden ? <Eye size={18} /> : <EyeOff size={18} />}
      </button>
    </div>
  )
}
