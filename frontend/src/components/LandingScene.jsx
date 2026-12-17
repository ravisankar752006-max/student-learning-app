import { useEffect, useRef } from 'react'
import './LandingScene.css'

const SCX = 0.588
const SCY = 0.536
const SFW = 0.525
const SFH = 0.6

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const lerp = (a, b, t) => a + (b - a) * t
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

export default function LandingScene({
  onStartLearning,
  onAddPdf,
  onExploreLibrary,
}) {
  const trackRef = useRef(null)
  const stageRef = useRef(null)
  const slotRef = useRef(null)
  const cardRef = useRef(null)
  const canvasRef = useRef(null)
  const heroRef = useRef(null)
  const hintRef = useRef(null)
  const wpRef = useRef(null)

  useEffect(() => {
    const track = trackRef.current
    const stage = stageRef.current
    const slot = slotRef.current
    const card = cardRef.current
    const cv = canvasRef.current
    const hero = heroRef.current
    const hint = hintRef.current
    const wp = wpRef.current
    if (!track || !stage || !slot || !card || !cv || !hero || !hint || !wp) return

    const ctx = cv.getContext('2d')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let N = 0
    let TIMESTAMPS = []
    let TEND = 12.5
    let imgs = []
    let drawn = -1
    let cancelled = false

    fetch('/landingSceneFrames.json')
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return
        TIMESTAMPS = data.timestamps || []
        TEND = data.tend ?? 12.5
        const frames = data.frames || []
        N = frames.length
        imgs = frames.map((src, i) => {
          const im = new Image()
          im.src = 'data:image/jpeg;base64,' + src
          if (i === 0) {
            im.onload = () => {
              drawn = -1
            }
          }
          return im
        })
      })
      .catch(() => {})

    let sx = 0
    let sy = 0
    let sw = 1
    let SB = 1
    let SC = 1
    let TBx = 0
    let TBy = 0
    let TCx = 0
    let TCy = 0

    function measure() {
      const a = stage.getBoundingClientRect()
      const r = slot.getBoundingClientRect()
      if (!r.width || !a.width) return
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
      const dy = ((SCY - 0.5) * sw * 9) / 16
      TCx = vw / 2 - sx - SC * dx
      TCy = vh / 2 - sy - SC * dy
      drawn = -1
    }

    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(slot)
    ro.observe(stage)

    let target = 0
    let cur = 0
    let last = performance.now()
    let on = true

    function read() {
      const r = track.getBoundingClientRect()
      const denom = r.height - window.innerHeight
      target = denom > 0 ? clamp(-r.top / denom, 0, 1) : 0
    }

    window.addEventListener('scroll', read, { passive: true })
    read()
    if (reduce) cur = target

    const io = new IntersectionObserver((en) => {
      on = en[0].isIntersecting
    })
    io.observe(track)

    function paint(t) {
      if (N < 2) return
      let lo = 0
      let hi = N - 1
      while (lo < hi - 1) {
        const mid = (lo + hi) >> 1
        if (TIMESTAMPS[mid] <= t) lo = mid
        else hi = mid
      }
      const i = lo
      const f = clamp((t - TIMESTAMPS[i]) / (TIMESTAMPS[i + 1] - TIMESTAMPS[i]), 0, 1)
      const A = imgs[i]
      const B = imgs[i + 1]
      if (A && A.complete && A.naturalWidth) {
        ctx.globalAlpha = 1
        ctx.drawImage(A, 0, 0, 1152, 648)
      }
      if (f > 0.02 && B && B.complete && B.naturalWidth) {
        ctx.globalAlpha = f
        ctx.drawImage(B, 0, 0, 1152, 648)
        ctx.globalAlpha = 1
      }
    }

    let rafId = 0
    function frame(now) {
      rafId = requestAnimationFrame(frame)
      if (!on) return
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      cur += (target - cur) * (reduce ? 1 : 1 - Math.pow(0.0008, dt))

      const m = ease(clamp(cur / 0.4, 0, 1))
      const kk = clamp((cur - 0.66) / 0.2, 0, 1)
      const k = kk * (2 - kk)
      let S
      let Tx
      let Ty
      if (k > 0) {
        S = Math.exp(lerp(Math.log(SB), Math.log(SC), k))
        Tx = lerp(TBx, TCx, k)
        Ty = lerp(TBy, TCy, k)
      } else {
        S = lerp(1, SB, m)
        Tx = lerp(0, TBx, m)
        Ty = lerp(0, TBy, m)
      }
      card.style.transform = `translate3d(${Tx.toFixed(2)}px,${Ty.toFixed(2)}px,0) scale(${S.toFixed(4)})`

      const tt = clamp(cur / 0.66, 0, 1) * TEND
      if (Math.abs(tt - drawn) > 0.002) {
        paint(tt)
        drawn = tt
      }

      const h = clamp(cur / 0.2, 0, 1)
      hero.style.opacity = String(1 - h)
      hero.style.transform = `translateY(calc(-50% + ${-h * 50}px))`
      hero.style.pointerEvents = h > 0.9 ? 'none' : 'auto'

      hint.style.opacity = String(
        clamp((cur - 0.42) / 0.08, 0, 1) * (1 - clamp((cur - 0.7) / 0.06, 0, 1)),
      )

      const o = clamp((k - 0.45) / 0.4, 0, 1)
      wp.style.opacity = String(o)
      wp.style.visibility = o < 0.01 ? 'hidden' : 'visible'
      wp.style.transform = `scale(${lerp(1.05, 1, o)})`
      wp.style.pointerEvents = o > 0.9 ? 'auto' : 'none'
    }

    rafId = requestAnimationFrame(frame)

    return () => {
      cancelled = true
      cancelAnimationFrame(rafId)
      ro.disconnect()
      io.disconnect()
      window.removeEventListener('scroll', read)
    }
  }, [])

  return (
    <div className="landing-scene">
      <section className="ls-track" ref={trackRef} id="track">
        <div className="ls-stage" ref={stageRef} id="stage">
          <div className="ls-left">
            <div className="ls-hero" ref={heroRef} id="hero">
              <div className="ls-eyebrow">● THE LEARNING STUDIO · STUDY WORKSPACE</div>
              <h1>Turn dense study notes into clear understanding.</h1>
              <p>
                A calm, structured workspace for school, college, university, and independent
                learners. Upload PDF or TXT notes to extract focused summaries.
              </p>
              <div className="ls-row">
                <button type="button" className="ls-btn" onClick={onStartLearning}>
                  Get Started →
                </button>
                <a className="ls-btn ghost" href="#ls-how">
                  See how it works
                </a>
              </div>
            </div>
          </div>

          <div className="ls-slot" ref={slotRef} id="slot">
            <figure className="ls-card" ref={cardRef} id="card">
              <canvas
                ref={canvasRef}
                width={1152}
                height={648}
                role="img"
                aria-label="Anime student in a hoodie coding on a laptop at a rainy night window, camera moving around him"
              />
            </figure>
          </div>

          <div className="ls-hint" ref={hintRef} id="hint">
            SCROLL TO STEP INTO THE LAPTOP ↓
          </div>

          <div className="ls-wp" ref={wpRef} id="wp">
            <div className="ls-eyebrow">● STUDY WORKSPACE</div>
            <h2>Turn dense study notes into clear understanding.</h2>
            <div className="ls-row" style={{ justifyContent: 'center' }}>
              <button type="button" className="ls-btn" onClick={onAddPdf}>
                Upload notes
              </button>
              <a className="ls-btn ghost" href="#ls-features">
                See features
              </a>
            </div>
            <div className="ls-chips">
              <span>PDF &amp; TXT</span>
              <span>Short &amp; detailed</span>
              <span>Focused revision</span>
            </div>
          </div>
        </div>
      </section>

      <section className="ls-section" id="ls-features">
        <div className="ls-eyebrow">FEATURES</div>
        <h2>Built for focused revision.</h2>
        <div className="ls-grid">
          <div className="ls-fc">
            <h3>PDF &amp; TXT</h3>
            <p>Upload multi-page notes.</p>
          </div>
          <div className="ls-fc">
            <h3>Two views</h3>
            <p>Short or detailed summaries.</p>
          </div>
          <div className="ls-fc">
            <h3>Your library</h3>
            <p>Every subject in one place.</p>
          </div>
        </div>
      </section>

      <section className="ls-section" id="ls-how">
        <div className="ls-eyebrow">HOW IT WORKS</div>
        <h2>Upload. Summarise. Revise.</h2>
      </section>

      <section className="ls-cta" id="ls-cta">
        <div className="ls-eyebrow">THE LEARNING STUDIO</div>
        <h2>Late nights, quiet focus, clear answers.</h2>
        <div className="ls-row" style={{ justifyContent: 'center' }}>
          <button type="button" className="ls-btn" onClick={onStartLearning}>
            Get Started →
          </button>
          <button type="button" className="ls-btn ghost" onClick={onExploreLibrary}>
            Explore Library
          </button>
        </div>
      </section>

      <footer className="ls-footer">
        <span>© The Learning Studio</span>
        <span>Built for focused academic revision</span>
      </footer>
    </div>
  )
}
