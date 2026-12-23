import { useEffect, useId, useState } from 'react'

/**
 * StrokeInterlockLogoPreloader
 * Branded intro animation for The Learning Studio.
 * Plays interlocking SVG stroke geometry + wordmark reveal, then smoothly transitions out.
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

  const handleSkip = () => {
    if (exiting) return
    setExiting(true)
    setTimeout(() => {
      if (onComplete) onComplete()
    }, 320)
  }

  return (
    <div
      className={`intro-preloader${fullScreen ? ' intro-preloader--fullscreen' : ''}${exiting ? ' is-exiting' : ''}${loop ? ' is-looping' : ''}`}
      style={fullScreen ? undefined : { height: `${height}px` }}
      role="status"
      aria-live="polite"
      aria-label="Loading The Learning Studio"
    >
      <div className="intro-preloader__glow" aria-hidden="true" />

      <div className="intro-preloader__stage">
        {/* Interlocking Geometric Book + L/S Emblem SVG */}
        <svg
          className="intro-preloader__svg"
          viewBox="0 0 220 220"
          width="156"
          height="156"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`em-grad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#5eead4" />
              <stop offset="50%" stopColor="#2dd4bf" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
            <linearGradient id={`wh-grad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#cbd5e1" />
            </linearGradient>
            <filter id={`stroke-glow-${uid}`} x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Outer precision ring */}
          <circle
            cx="110"
            cy="110"
            r="92"
            fill="none"
            stroke="rgba(45, 212, 191, 0.14)"
            strokeWidth="1.25"
          />

          {/* Orbiting interlocking outer arcs */}
          <path
            className="intro-stroke intro-stroke--ring-a"
            d="M 110 18 A 92 92 0 0 1 202 110"
            fill="none"
            stroke={`url(#em-grad-${uid})`}
            strokeWidth="2.5"
            strokeLinecap="round"
            filter={`url(#stroke-glow-${uid})`}
          />
          <path
            className="intro-stroke intro-stroke--ring-b"
            d="M 110 202 A 92 92 0 0 1 18 110"
            fill="none"
            stroke={`url(#wh-grad-${uid})`}
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.7"
          />

          {/* Interlocking Left Book Wing + L Stroke */}
          <path
            className="intro-stroke intro-stroke--left"
            d="M 52 78 C 72 72, 92 78, 110 92 L 110 156 C 92 144, 72 138, 52 144 Z"
            fill="none"
            stroke={`url(#wh-grad-${uid})`}
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Interlocking Right Book Wing + Studio Ribbon */}
          <path
            className="intro-stroke intro-stroke--right"
            d="M 168 78 C 148 72, 128 78, 110 92 L 110 156 C 128 144, 148 138, 168 144 Z"
            fill="none"
            stroke={`url(#em-grad-${uid})`}
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter={`url(#stroke-glow-${uid})`}
          />

          {/* Center Knowledge Crown / Interlock Arch */}
          <path
            className="intro-stroke intro-stroke--arch"
            d="M 74 66 C 88 46, 132 46, 146 66"
            fill="none"
            stroke={`url(#em-grad-${uid})`}
            strokeWidth="4"
            strokeLinecap="round"
            filter={`url(#stroke-glow-${uid})`}
          />

          {/* Glowing Center Spark Node */}
          <circle
            className="intro-node"
            cx="110"
            cy="68"
            r="5.5"
            fill="#34d399"
            filter={`url(#stroke-glow-${uid})`}
          />

          {/* Inner Page Lines */}
          <path
            className="intro-stroke intro-stroke--detail"
            d="M 68 100 C 80 97, 92 100, 100 106 M 68 118 C 80 115, 92 118, 100 124"
            fill="none"
            stroke="rgba(255,255,255,0.65)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            className="intro-stroke intro-stroke--detail"
            d="M 152 100 C 140 97, 128 100, 120 106 M 152 118 C 140 115, 128 118, 120 124"
            fill="none"
            stroke="rgba(94, 234, 212, 0.85)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>

        {/* Brand Wordmark */}
        <div className="intro-preloader__brand">
          <div className="intro-preloader__wordmark">
            <span className="intro-preloader__the">THE</span>
            <span className="intro-preloader__learning">LEARNING</span>
          </div>
          <div className="intro-preloader__studio">STUDIO</div>
        </div>

        {/* Hairline Progress Bar */}
        <div className="intro-preloader__bar" aria-hidden="true">
          <div className="intro-preloader__bar-fill" />
        </div>

        <span className="intro-preloader__caption">AI Study Workspace · Initializing</span>
      </div>

      {fullScreen && !loop && (
        <button
          type="button"
          className="intro-preloader__skip focus-ring"
          onClick={handleSkip}
        >
          Skip intro →
        </button>
      )}
    </div>
  )
}
