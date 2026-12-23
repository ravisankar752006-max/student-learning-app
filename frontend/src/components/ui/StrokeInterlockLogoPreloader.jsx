import { useEffect, useId, useState } from 'react'

/**
 * StrokeInterlockLogoPreloader — LUMETRIX Branded Web Intro
 * Animates the Lumetrix L-book spine, fanning pages, orbital swoosh, 4-point star,
 * wordmark ("LUMETRIX") and tagline ("Illuminate Your Potential."), then transitions into the app.
 */
export default function StrokeInterlockLogoPreloader({
  height = 420,
  fullScreen = false,
  loop = false,
  durationMs = 2600,
  onComplete,
}) {
  const uid = useId().replace(/:/g, '')
  const [exiting, setExiting] = useState(false)

  useEffect(() => {
    if (loop) return undefined

    const exitTimer = setTimeout(() => {
      setExiting(true)
    }, durationMs)

    const doneTimer = setTimeout(() => {
      if (onComplete) onComplete()
    }, durationMs + 550)

    return () => {
      clearTimeout(exitTimer)
      clearTimeout(doneTimer)
    }
  }, [loop, durationMs, onComplete])

  return (
    <div
      className={`intro-preloader${fullScreen ? ' intro-preloader--fullscreen' : ''}${exiting ? ' is-exiting' : ''}${loop ? ' is-looping' : ''}`}
      style={fullScreen ? undefined : { height: `${height}px` }}
      role="status"
      aria-live="polite"
      aria-label="Loading LUMETRIX — Illuminate Your Potential."
    >
      <div className="intro-preloader__glow" aria-hidden="true" />

      <div className="intro-preloader__stage">
        {/* LUMETRIX Animated Interlocking Emblem SVG */}
        <svg
          className="intro-preloader__svg"
          viewBox="0 0 220 190"
          width="184"
          height="160"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`lum-em-grad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f0abfc" />
              <stop offset="48%" stopColor="#d946ef" />
              <stop offset="100%" stopColor="#6d28d9" />
            </linearGradient>
            <linearGradient id={`lum-wh-grad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#d4cee6" />
            </linearGradient>
            <filter id={`lum-glow-${uid}`} x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Left L-shaped vertical book spine (stroke draw + fill fade) */}
          <path
            className="intro-stroke intro-stroke--left"
            d="M 68 42 L 96 24 L 96 116 C 96 126, 108 134, 114 146 C 100 135, 82 130, 68 120 Z"
            fill="rgba(255, 255, 255, 0.14)"
            stroke={`url(#lum-wh-grad-${uid})`}
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Left open-book base curve */}
          <path
            className="intro-stroke intro-stroke--ring-b"
            d="M 38 144 C 62 132, 90 138, 112 162 C 88 148, 58 146, 38 152"
            fill="none"
            stroke={`url(#lum-wh-grad-${uid})`}
            strokeWidth="4.2"
            strokeLinecap="round"
          />

          {/* Right open-book base curve */}
          <path
            className="intro-stroke intro-stroke--right"
            d="M 114 162 C 132 136, 162 134, 186 154"
            fill="none"
            stroke={`url(#lum-wh-grad-${uid})`}
            strokeWidth="4.5"
            strokeLinecap="round"
          />

          {/* Right fanning pages (Magenta Violet) */}
          <path
            className="intro-stroke intro-stroke--right"
            d="M 118 142 C 136 120, 162 116, 180 134 L 166 108 C 146 110, 128 122, 118 142 Z"
            fill="rgba(217, 70, 239, 0.28)"
            stroke={`url(#lum-em-grad-${uid})`}
            strokeWidth="3.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter={`url(#lum-glow-${uid})`}
          />
          <path
            className="intro-stroke intro-stroke--detail"
            d="M 122 124 C 136 108, 152 102, 166 102"
            fill="none"
            stroke={`url(#lum-em-grad-${uid})`}
            strokeWidth="3.5"
            strokeLinecap="round"
            filter={`url(#lum-glow-${uid})`}
          />

          {/* Sweeping orbital swoosh (Left -> Right behind star) */}
          <path
            className="intro-stroke intro-stroke--ring-a"
            d="M 44 140 C 18 126, 46 80, 108 58"
            fill="none"
            stroke={`url(#lum-wh-grad-${uid})`}
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <path
            className="intro-stroke intro-stroke--arch"
            d="M 112 108 C 156 80, 192 44, 170 30 C 160 24, 148 28, 138 34"
            fill="none"
            stroke={`url(#lum-em-grad-${uid})`}
            strokeWidth="4.5"
            strokeLinecap="round"
            filter={`url(#lum-glow-${uid})`}
          />

          {/* 4-Pointed Sparkle Star */}
          <path
            className="intro-node"
            d="M 132 18 Q 132 42 156 42 Q 132 42 132 66 Q 132 42 108 42 Q 132 42 132 18 Z"
            fill={`url(#lum-em-grad-${uid})`}
            filter={`url(#lum-glow-${uid})`}
          />
        </svg>

        {/* LUMETRIX Brand Wordmark + Tagline */}
        <div className="intro-preloader__brand">
          <div className="intro-preloader__wordmark intro-preloader__wordmark--lumetrix">
            <span className="intro-preloader__the">LUMETRI</span>
            <span className="intro-preloader__learning">X</span>
          </div>
          <div className="intro-preloader__tagline-row">
            <span className="intro-preloader__tagline-line" aria-hidden="true" />
            <span className="intro-preloader__studio">Illuminate Your Potential.</span>
            <span className="intro-preloader__tagline-line" aria-hidden="true" />
          </div>
        </div>

        {/* Hairline Progress Bar */}
        <div className="intro-preloader__bar" aria-hidden="true">
          <div className="intro-preloader__bar-fill" />
        </div>
      </div>
    </div>
  )
}
