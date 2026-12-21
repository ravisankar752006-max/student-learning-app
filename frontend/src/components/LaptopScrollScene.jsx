import { useEffect, useRef } from 'react'

const FRAME_WIDTH = 1152
const FRAME_HEIGHT = 648
// Laptop screen coordinates in the final frame (fractions of the frame)
const SCX = 0.588
const SCY = 0.536
const SFW = 0.525
const SFH = 0.6

function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v
}

function lerp(a, b, t) {
  return a + (b - a) * t
}

function ease(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

export default function LaptopScrollScene({ scrollProgressRef }) {
  const stageRef = useRef(null)
  const slotRef = useRef(null)
  const cardRef = useRef(null)
  const canvasRef = useRef(null)

  useEffect(() => {
    const stage = stageRef.current
    const slot = slotRef.current
    const card = cardRef.current
    const canvas = canvasRef.current
    if (!stage || !slot || !card || !canvas) return undefined

    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined
    ctx.imageSmoothingQuality = 'high'

    let cancelled = false
    let rafId = 0
    let onScreen = true
    let times = []
    let tend = 12.5
    let imgs = []
    let drawn = -1

    // Layout geometry measured from stage & slot
    let sx = 0
    let sy = 0
    let sw = 1
    let SB = 1
    let SC = 1
    let TBx = 0
    let TBy = 0
    let TCx = 0
    let TCy = 0

    const measure = () => {
      const a = stage.getBoundingClientRect()
      const r = slot.getBoundingClientRect()
      if (!a.width || !r.width) return
      const mob = a.width < 700
      const vw = a.width
      const vh = a.height
      sx = r.left - a.left + r.width / 2
      sy = r.top - a.top + r.height / 2
      sw = r.width
      const top = mob ? 76 : 84
      const pad = mob ? 10 : vw * 0.04
      const ew = Math.min(vw - 2 * pad, ((vh - top - (mob ? 40 : 30)) * 16) / 9)
      const eh = (ew * 9) / 16
      SB = ew / sw
      TBx = vw / 2 - sx
      TBy = top + (vh - top) / 2 - sy
      const z = Math.max((vw * 1.06) / (SFW * ew), (vh * 1.06) / (SFH * eh))
      SC = SB * z
      const dx = (SCX - 0.5) * sw
      const dy = (SCY - 0.5) * ((sw * 9) / 16)
      TCx = vw / 2 - sx - SC * dx
      TCy = vh / 2 - sy - SC * dy
      drawn = -1
    }

    const paint = (t) => {
      const count = imgs.length
      if (count < 2 || times.length < 2) return
      let lo = 0
      let hi = count - 1
      while (lo < hi - 1) {
        const mid = (lo + hi) >> 1
        if (times[mid] <= t) lo = mid
        else hi = mid
      }
      const i = lo
      const span = Math.max(0.0001, times[i + 1] - times[i])
      const f = clamp((t - times[i]) / span, 0, 1)
      const A = imgs[i]
      const B = imgs[i + 1]
      if (A && A.complete && A.naturalWidth) {
        ctx.globalAlpha = 1
        ctx.drawImage(A, 0, 0, FRAME_WIDTH, FRAME_HEIGHT)
      }
      if (f > 0.02 && B && B.complete && B.naturalWidth) {
        ctx.globalAlpha = f
        ctx.drawImage(B, 0, 0, FRAME_WIDTH, FRAME_HEIGHT)
        ctx.globalAlpha = 1
      }
    }

    const renderFrame = () => {
      rafId = 0
      if (cancelled || !onScreen || document.hidden) return

      const cur = scrollProgressRef?.current ?? 0
      const m = ease(clamp(cur / 0.4, 0, 1))
      const kk = clamp((cur - 0.66) / 0.2, 0, 1)
      const k = kk * (2 - kk)

      let S
      let Tx
      let Ty
      if (k > 0) {
        S = Math.exp(lerp(Math.log(Math.max(0.01, SB)), Math.log(Math.max(0.01, SC)), k))
        Tx = lerp(TBx, TCx, k)
        Ty = lerp(TBy, TCy, k)
      } else {
        S = lerp(1, SB, m)
        Tx = lerp(0, TBx, m)
        Ty = lerp(0, TBy, m)
      }

      card.style.transform = `translate3d(${Tx.toFixed(2)}px, ${Ty.toFixed(2)}px, 0) scale(${S.toFixed(4)})`

      const tt = clamp(cur / 0.66, 0, 1) * tend
      if (Math.abs(tt - drawn) > 0.002) {
        paint(tt)
        drawn = tt
      }

      rafId = requestAnimationFrame(renderFrame)
    }

    const wake = () => {
      if (!rafId && !cancelled && onScreen && !document.hidden) {
        rafId = requestAnimationFrame(renderFrame)
      }
    }

    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(slot)
    ro.observe(stage)

    const io = new IntersectionObserver((entries) => {
      onScreen = entries.some((entry) => entry.isIntersecting)
      if (onScreen) {
        wake()
      } else if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
    })
    io.observe(stage)

    const onVisibility = () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      } else {
        wake()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)

    // Load frame manifest and stream images progressively
    fetch('/laptop-scene/manifest.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((manifest) => {
        if (cancelled || !manifest) return
        times = manifest.times || []
        tend = manifest.tend || 12.5
        const total = manifest.count || times.length
        const loadedImgs = new Array(total)
        for (let i = 0; i < total; i += 1) {
          const im = new Image()
          im.decoding = 'async'
          if (i === 0) {
            im.onload = () => {
              if (!cancelled) {
                drawn = -1
                paint(0)
              }
            }
          }
          im.src = `/laptop-scene/f${String(i).padStart(3, '0')}.jpg`
          loadedImgs[i] = im
        }
        imgs = loadedImgs
        drawn = -1
        wake()
      })
      .catch(() => {
        // Ignore fetch errors if assets are unavailable
      })

    wake()

    return () => {
      cancelled = true
      if (rafId) cancelAnimationFrame(rafId)
      ro.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [scrollProgressRef])

  return (
    <div ref={stageRef} className="laptop-scene">
      <div className="laptop-scene__spacer" aria-hidden="true" />
      <div ref={slotRef} className="laptop-scene__slot">
        <figure ref={cardRef} className="laptop-scene__card">
          <canvas
            ref={canvasRef}
            className="laptop-scene__canvas"
            width={FRAME_WIDTH}
            height={FRAME_HEIGHT}
            role="img"
            aria-label="Student coding on a laptop at a rainy night window"
          />
        </figure>
      </div>
    </div>
  )
}
