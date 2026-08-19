import { useEffect, useRef } from 'react'
import QRCodeStyling from 'qr-code-styling'

const ACCENT = '#4f46e5'

function buildQrCode(value, size) {
  return new QRCodeStyling({
    width: size,
    height: size,
    type: 'svg',
    data: value,
    margin: 8,
    qrOptions: { errorCorrectionLevel: 'H' },
    dotsOptions: { type: 'dots', color: ACCENT },
    cornersSquareOptions: { type: 'extra-rounded', color: ACCENT },
    cornersDotOptions: { type: 'dot', color: ACCENT },
    backgroundOptions: { color: '#ffffff' },
    image: '/passlink-qrcode-logo-padded.png',
    imageOptions: {
      crossOrigin: 'anonymous',
      margin: 0,
      imageSize: 0.35,
      // The logo PNG is a circular opaque badge on a transparent square
      // canvas — hiding background dots would carve a square hole
      // regardless of the image's real shape. Leaving dots drawn and
      // letting the image's own alpha cover them makes the dots hug the
      // circle instead.
      hideBackgroundDots: false,
    },
  })
}

export default function QrCode({ value, size = 200 }) {
  const containerRef = useRef(null)
  const qrRef = useRef(null)

  useEffect(() => {
    if (!qrRef.current) {
      qrRef.current = buildQrCode(value, size)
      qrRef.current.append(containerRef.current)
    } else {
      qrRef.current.update({ data: value, width: size, height: size })
    }
  }, [value, size])

  return <div ref={containerRef} />
}
