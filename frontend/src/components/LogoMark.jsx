import { useId } from 'react'

/**
 * Crisp transparent vector emblem matching the LUMETRIX logo
 * (L-shaped book spine, fanning pages, orbital swoosh, and 4-point star).
 */
export default function LogoMark({ size = 24 }) {
  const uid = useId().replace(/:/g, '')
  const px = Math.max(size, 22)

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`lum-violet-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f0abfc" />
          <stop offset="48%" stopColor="#c026d3" />
          <stop offset="100%" stopColor="#6d28d9" />
        </linearGradient>
        <linearGradient id={`lum-white-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#d8d4e8" />
        </linearGradient>
      </defs>

      {/* Left vertical L-shaped book spine */}
      <path
        d="M36 28 L52 18 L52 72 C52 78, 59 83, 63 89 C55 83, 44 80, 36 74 Z"
        fill={`url(#lum-white-${uid})`}
      />

      {/* Left base book curve */}
      <path
        d="M18 82 C32 76, 48 80, 61 95 C47 86, 30 85, 18 88 Z"
        fill={`url(#lum-white-${uid})`}
      />

      {/* Right base book curve */}
      <path
        d="M62 95 C72 80, 90 78, 105 90 C90 83, 74 86, 62 98 Z"
        fill={`url(#lum-white-${uid})`}
      />

      {/* Right fanning book pages (magenta-violet) */}
      <path
        d="M65 82 C75 70, 89 67, 101 76 C96 71, 92 64, 88 60 C77 62, 68 70, 65 82 Z"
        fill={`url(#lum-violet-${uid})`}
      />
      <path
        d="M66 72 C75 62, 85 59, 93 62 L88 55 C79 56, 70 62, 66 72 Z"
        fill={`url(#lum-violet-${uid})`}
        opacity="0.9"
      />

      {/* Sweeping orbital swoosh */}
      <path
        d="M22 80 C8 72, 24 46, 56 36"
        stroke={`url(#lum-white-${uid})`}
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M62 63 C88 46, 108 26, 95 20 C89 17, 81 19, 76 23"
        stroke={`url(#lum-violet-${uid})`}
        strokeWidth="4.2"
        strokeLinecap="round"
        fill="none"
      />

      {/* 4-pointed sparkle star */}
      <path
        d="M72 16 Q72 28 84 28 Q72 28 72 40 Q72 28 60 28 Q72 28 72 16 Z"
        fill={`url(#lum-violet-${uid})`}
      />
    </svg>
  )
}
