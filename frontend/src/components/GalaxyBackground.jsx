import { useEffect, useRef } from 'react'

const DESKTOP_STARS = 150
const MOBILE_STARS = 72
const DESKTOP_DUST = 24
const MOBILE_DUST = 12
const MOBILE_BREAKPOINT = 768
const MAX_DPR = 1.5
const FRAME_INTERVAL_MS = 1000 / 30

// Warm ivory, muted slate-blue, and occasional soft amber star colors (RGB).
const STAR_COLORS = [
  '245, 243, 237', // warm ivory
  '245, 243, 237',
  '245, 243, 237',
  '245, 243, 237',
  '188, 208, 234', // muted blue
  '188, 208, 234',
  '217, 183, 126', // soft amber
]

const DUST_COLORS = [
  '75, 143, 131', // botanical teal
  '130, 166, 206', // muted nebula blue
  '217, 183, 126', // subtle warm starlight
]

// Deterministic PRNG so particles have stable positions and never jump.
function createSeededRandom(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function buildParticles() {
  const rand = createSeededRandom(20261211)

  const stars = Array.from({ length: DESKTOP_STARS }, () => {
    const color = STAR_COLORS[Math.floor(rand() * STAR_COLORS.length)]
    const depth = 0.4 + rand() * 0.6
    return {
      u: rand(),
      v: rand(),
      radius: 0.55 + rand() * 1.15 * depth,
      baseAlpha: 0.28 + rand() * 0.52,
      twinkleAmp: 0.12 + rand() * 0.24,
      twinkleSpeed: 0.45 + rand() * 1.05,
      phase: rand() * Math.PI * 2,
      vx: (rand() - 0.35) * 0.0018 * depth,
      vy: (-0.0005 - rand() * 0.0014) * depth,
      color,
    }
  })

  const dust = Array.from({ length: DESKTOP_DUST }, () => {
    const color = DUST_COLORS[Math.floor(rand() * DUST_COLORS.length)]
    return {
      u: rand(),
      v: rand(),
      radius: 1.8 + rand() * 2.4,
      baseAlpha: 0.05 + rand() * 0.09,
      twinkleSpeed: 0.25 + rand() * 0.4,
      phase: rand() * Math.PI * 2,
      vx: (rand() - 0.5) * 0.0009,
      vy: (-0.0003 - rand() * 0.0007),
      color,
    }
  })

  return { stars, dust }
}

const PARTICLES = buildParticles()

function wrapUnit(value) {
  const mod = value % 1
  return mod < 0 ? mod + 1 : mod
}

export default function GalaxyBackground() {
  const containerRef = useRef(null)
  const canvasRef = useRef(null)

  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return undefined

    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

    let width = 1
    let height = 1
    let dpr = 1
    let simTime = 0
    let rafId = 0
    let lastTick = 0
    let lastDraw = 0
    let isVisible = true
    let isAlive = true

    const draw = (timeSec) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)

      const isMobile = width < MOBILE_BREAKPOINT
      const starLimit = isMobile ? MOBILE_STARS : DESKTOP_STARS
      const dustLimit = isMobile ? MOBILE_DUST : DESKTOP_DUST

      // Soft drifting cosmic dust particles
      for (let i = 0; i < dustLimit; i += 1) {
        const p = PARTICLES.dust[i]
        const x = wrapUnit(p.u + p.vx * timeSec) * width
        const y = wrapUnit(p.v + p.vy * timeSec) * height
        const pulse = reduceMotion ? 1 : 0.78 + 0.22 * Math.sin(timeSec * p.twinkleSpeed + p.phase)
        const alpha = p.baseAlpha * pulse

        ctx.beginPath()
        ctx.arc(x, y, p.radius, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(${p.color}, ${alpha.toFixed(3)})`
        ctx.fill()
      }

      // Crisp twinkling starfield
      for (let i = 0; i < starLimit; i += 1) {
        const s = PARTICLES.stars[i]
        const x = wrapUnit(s.u + s.vx * timeSec) * width
        const y = wrapUnit(s.v + s.vy * timeSec) * height
        const twinkle = reduceMotion
          ? 0
          : Math.sin(timeSec * s.twinkleSpeed + s.phase) * s.twinkleAmp
        const alpha = Math.max(0.08, Math.min(0.92, s.baseAlpha + twinkle))

        ctx.beginPath()
        ctx.arc(x, y, s.radius, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(${s.color}, ${alpha.toFixed(3)})`
        ctx.fill()
      }
    }

    const resize = () => {
      const nextWidth = Math.max(1, container.clientWidth)
      const nextHeight = Math.max(1, container.clientHeight)
      const nextDpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)

      width = nextWidth
      height = nextHeight
      dpr = nextDpr

      const pixelWidth = Math.max(1, Math.round(width * dpr))
      const pixelHeight = Math.max(1, Math.round(height * dpr))
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth
        canvas.height = pixelHeight
      }

      draw(simTime)
    }

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
      lastTick = 0
    }

    const tick = (now) => {
      rafId = 0
      if (!isAlive || !isVisible || document.hidden || reduceMotion) return

      if (lastDraw && now - lastDraw < FRAME_INTERVAL_MS) {
        rafId = requestAnimationFrame(tick)
        return
      }

      const dt = lastTick ? Math.min(0.08, (now - lastTick) / 1000) : 1 / 30
      lastTick = now
      lastDraw = now
      simTime += dt

      draw(simTime)
      rafId = requestAnimationFrame(tick)
    }

    const startLoop = () => {
      if (!rafId && isAlive && isVisible && !document.hidden && !reduceMotion) {
        lastTick = 0
        rafId = requestAnimationFrame(tick)
      }
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop()
      } else {
        startLoop()
      }
    }

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(container)

    const intersectionObserver = new IntersectionObserver((entries) => {
      isVisible = entries.some((entry) => entry.isIntersecting)
      if (isVisible) {
        startLoop()
      } else {
        stopLoop()
      }
    })
    intersectionObserver.observe(container)

    document.addEventListener('visibilitychange', handleVisibilityChange)

    resize()
    if (!reduceMotion) {
      startLoop()
    }

    return () => {
      isAlive = false
      stopLoop()
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])

  return (
    <div ref={containerRef} className="galaxy-bg" aria-hidden="true">
      <canvas ref={canvasRef} className="galaxy-bg__canvas" aria-hidden="true" />
    </div>
  )
}
