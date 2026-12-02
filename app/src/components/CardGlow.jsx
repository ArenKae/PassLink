import { useLayoutEffect, useRef, useState } from 'react'

function backgroundImageUrl(element) {
  const match = /url\(["']?([^"')]+)["']?\)/.exec(getComputedStyle(element).backgroundImage)
  return match ? match[1] : null
}

const GLOW_CLASS = {
  loading: 'card-glow card-glow-pending',
  failed: 'card-glow card-glow-pending',
  fading: 'card-glow card-glow-fading',
  shown: 'card-glow',
}

export default function CardGlow() {
  const glowRef = useRef(null)
  const [phase, setPhase] = useState('loading')

  useLayoutEffect(() => {
    const url = backgroundImageUrl(glowRef.current)
    if (!url) {
      setPhase('shown')
      return undefined
    }
    const image = new Image()
    image.src = url
    if (image.complete && image.naturalWidth > 0) {
      setPhase('shown')
      return undefined
    }
    let cancelled = false
    image.decode().then(
      () => !cancelled && setPhase('fading'),
      () => !cancelled && setPhase('failed'),
    )
    return () => {
      cancelled = true
    }
  }, [])

  function handleTransitionEnd(event) {
    if (phase === 'fading' && event.target === event.currentTarget) setPhase('shown')
  }

  return (
    <>
      {phase !== 'shown' && <div className="card-glow card-glow-placeholder" />}
      <div ref={glowRef} className={GLOW_CLASS[phase]} onTransitionEnd={handleTransitionEnd} />
    </>
  )
}
