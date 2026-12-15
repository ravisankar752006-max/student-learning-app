import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import LogoMark from './LogoMark.jsx'
import Icon from './Icon.jsx'
import ScrollFloat from './ScrollFloat.jsx'
import { CardDeal } from './ui/card-deal.tsx'
import { TextFadeIn } from './ui/text-fade-in.tsx'

// three.js is lazy-loaded so only the public landing page pays for it.
const AsteroidBeltPlanet = lazy(() => import('./ui/asteroid-belt-planet.tsx'))

// Lighter than the defaults: fewer rocks/dust, matched to unified Dark Space palette.
const PLANET_PARAMS = {
  background: '#050a14',
  ink: '#f2f0ea',
  rocks: 2600,
  dust: 0.5,
  stars: 0.9,
  center: [0.68, 0.5],
  size: 0.9,
  stippleSize: 1.1,
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v
}

const FEATURES = [
  {
    number: '01',
    tag: 'Available Now',
    tagTone: 'primary',
    icon: 'summarize',
    title: 'Notes Summarizer',
    summary:
      'Upload multi-page PDFs or plain-text lecture notes and turn them into concise short summaries and structured detailed sheets.',
    points: [
      'Dynamic summary length calibrated to document size and section structure',
      'Preserves definitions, key explanations, and chronological reading order',
    ],
  },
  {
    number: '02',
    tag: 'Organized Workspace',
    tagTone: 'secondary',
    icon: 'library_books',
    title: 'Study Library',
    summary:
      'Keep lecture notes, reading guides, and extracted summaries side by side so you spend time studying instead of hunting through folders.',
    points: [
      'Clean course and document overview with clear reading progress',
      'Instant access to every summary generated during your study session',
    ],
  },
  {
    number: '03',
    tag: 'Expanding Studio',
    tagTone: 'tertiary',
    icon: 'auto_awesome',
    title: 'Interactive Learning',
    summary:
      'Move beyond passive reading with structured revision tools designed to help you question concepts and test recall.',
    points: [
      'Built for school, college, university, and independent self-study',
      'Calm, distraction-free editorial environment designed for long sessions',
    ],
  },
]

const FEATURE_DEAL_CARDS = FEATURES.map((feature) => ({
  label: `${feature.title}: ${feature.summary}`,
  content: (
    <div className="cd-feature-face">
      <div className="cd-feature-face__inner">
        <div className="cd-feature-face__top">
          <div className="pub-feature__id">
            <span className="t-mono cd-feature-face__mute">{feature.number}</span>
            <span className="cd-feature-face__tag t-label-md">{feature.tag}</span>
          </div>
          <span className="cd-feature-face__icon">
            <Icon name={feature.icon} size={20} />
          </span>
        </div>

        <div className="cd-feature-face__body">
          <h3 className="cd-feature-face__title">{feature.title}</h3>
          <p className="cd-feature-face__summary">{feature.summary}</p>
        </div>

        <ul className="cd-feature-face__points">
          {feature.points.map((point) => (
            <li key={point} className="cd-feature-face__point">
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  ),
}))

const STEPS = [
  {
    step: 'STEP 01',
    title: 'Upload your study material',
    description:
      'Drop in a PDF chapter, class handout, or UTF-8 text file up to 10 MB from any subject.',
  },
  {
    step: 'STEP 02',
    title: 'Extract clear structure',
    description:
      'The Learning Studio cleans formatting, detects headings and definitions, and ranks the most informative ideas.',
  },
  {
    step: 'STEP 03',
    title: 'Study at your own depth',
    description:
      'Skim the short summary before a lecture or review the detailed bulleted notes for deep exam preparation.',
  },
]

export default function LandingPage({ onOpenLogin, onOpenSignup }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const trackRef = useRef(null)
  const heroRef = useRef(null)
  const endRef = useRef(null)
  const scrollProgressRef = useRef(0)

  useEffect(() => {
    const track = trackRef.current
    const hero = heroRef.current
    const end = endRef.current
    if (!track || !hero || !end) return undefined

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    let target = 0
    let cur = 0
    let last = performance.now()
    let rafId = 0
    let onScreen = true

    const applyDom = (progress) => {
      const h = clamp(progress / 0.3, 0, 1)
      hero.style.opacity = String(1 - h)
      hero.style.transform = `translateY(calc(-50% + ${-h * 60}px))`
      hero.style.pointerEvents = h > 0.9 ? 'none' : 'auto'

      const f = clamp((progress - 0.78) / 0.22, 0, 1)
      end.style.opacity = String(f)
      end.style.transform = `translateY(${(1 - f) * 30}px)`
      end.style.pointerEvents = f < 0.1 ? 'none' : 'auto'
    }

    const readScroll = () => {
      const rect = track.getBoundingClientRect()
      const scrollable = Math.max(1, rect.height - window.innerHeight)
      target = clamp(-rect.top / scrollable, 0, 1)
      if (reduceMotion) {
        cur = target
        scrollProgressRef.current = cur
        applyDom(cur)
      }
    }

    const tick = (now) => {
      rafId = 0
      if (!onScreen || document.hidden) return
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      cur += (target - cur) * (reduceMotion ? 1 : 1 - Math.pow(0.0008, dt))
      scrollProgressRef.current = cur
      applyDom(cur)
      if (!reduceMotion) {
        rafId = requestAnimationFrame(tick)
      }
    }

    const wake = () => {
      if (!rafId && onScreen && !document.hidden && !reduceMotion) {
        last = performance.now()
        rafId = requestAnimationFrame(tick)
      }
    }

    const io = new IntersectionObserver((entries) => {
      onScreen = entries.some((entry) => entry.isIntersecting)
      if (onScreen) {
        wake()
      } else if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
    })
    io.observe(track)

    const onVisibility = () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      } else {
        wake()
      }
    }

    window.addEventListener('scroll', readScroll, { passive: true })
    window.addEventListener('resize', readScroll, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)

    readScroll()
    applyDom(cur)
    if (!reduceMotion) wake()

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      io.disconnect()
      window.removeEventListener('scroll', readScroll)
      window.removeEventListener('resize', readScroll)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  const handleOpenLogin = () => {
    setMobileMenuOpen(false)
    onOpenLogin?.()
  }

  const handleOpenSignup = () => {
    setMobileMenuOpen(false)
    onOpenSignup?.()
  }

  return (
    <div className="pub-page">
      <a href="#landing-main" className="skip-link focus-ring">
        Skip to main content
      </a>

      {/* Navigation bar */}
      <header className="pub-nav">
        <div className="pub-nav__inner">
          <a href="#top" className="brand focus-ring">
            <img
              src="/logo.jpg"
              alt=""
              width={50}
              height={50}
              style={{
                width: '50px',
                height: '50px',
                objectFit: 'contain',
                mixBlendMode: 'screen',
              }}
            />
            <span className="brand__text" style={{ alignItems: 'center', lineHeight: 1.05 }}>
              <span
                style={{
                  fontWeight: 800,
                  fontSize: '15px',
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                }}
              >
                <span style={{ color: '#f5f3ed' }}>THE</span>
                <span style={{ color: '#a6d1f2' }}>LEARNING</span>
              </span>
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '11px',
                  letterSpacing: '0.12em',
                  color: '#f5f3ed',
                }}
              >
                Studio
              </span>
            </span>
          </a>

          <nav className="pub-nav__links" aria-label="Public navigation" style={{ flex: 1, maxWidth: '640px', marginInline: 'var(--gutter-md)' }}>
            <a href="#features" className="pub-nav__link t-label-lg focus-ring">
              Explore
            </a>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const el = document.getElementById('features')
                if (el) el.scrollIntoView({ behavior: 'smooth' })
              }}
              style={{ flex: 1, display: 'flex', alignItems: 'center', position: 'relative' }}
            >
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: '14px',
                  display: 'inline-flex',
                  color: 'rgba(245, 243, 237, 0.55)',
                  pointerEvents: 'none',
                }}
              >
                <Icon name="search" size={16} />
              </span>
              <input
                type="search"
                placeholder="Search notes, topics, or tools..."
                aria-label="Search notes, topics, or tools"
                style={{
                  width: '100%',
                  padding: '8px 16px 8px 38px',
                  borderRadius: '999px',
                  border: '1px solid rgba(245, 243, 237, 0.2)',
                  background: 'rgba(255, 255, 255, 0.06)',
                  color: '#f5f3ed',
                  fontSize: '14px',
                  outline: 'none',
                }}
              />
            </form>
            <a href="#how-it-works" className="pub-nav__link t-label-lg focus-ring">
              How It Works
            </a>
            <button
              type="button"
              className="pub-nav__link t-label-lg focus-ring"
              style={{ background: 'none', border: 'none', cursor: 'pointer' }}
              onClick={handleOpenLogin}
            >
              Study Library
            </button>
          </nav>

          <div className="pub-nav__actions">
            <button
              type="button"
              className="btn btn--secondary pub-nav__btn t-label-lg focus-ring"
              onClick={handleOpenLogin}
            >
              Log In
            </button>
            <button
              type="button"
              className="btn btn--primary pub-nav__btn t-label-lg focus-ring-offset"
              onClick={handleOpenSignup}
            >
              Sign Up
            </button>
          </div>

          <button
            type="button"
            className="icon-btn pub-nav__menu-btn focus-ring"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            <Icon name={mobileMenuOpen ? 'close' : 'menu'} />
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="pub-nav__mobile" aria-label="Mobile navigation">
            <a
              href="#"
              className="pub-nav__mobile-link t-label-lg focus-ring"
              onClick={(e) => {
                e.preventDefault()
                setMobileMenuOpen(false)
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            >
              Home
            </a>
            <a
              href="#features"
              className="pub-nav__mobile-link t-label-lg focus-ring"
              onClick={() => setMobileMenuOpen(false)}
            >
              Features
            </a>
            <a
              href="#features"
              className="pub-nav__mobile-link t-label-lg focus-ring"
              onClick={() => setMobileMenuOpen(false)}
            >
              Smart Summaries
            </a>
            <a
              href="#how-it-works"
              className="pub-nav__mobile-link t-label-lg focus-ring"
              onClick={() => setMobileMenuOpen(false)}
            >
              How It Works
            </a>
            <a
              href="#how-it-works"
              className="pub-nav__mobile-link t-label-lg focus-ring"
              onClick={() => setMobileMenuOpen(false)}
            >
              Revision Sheets
            </a>
            <button
              type="button"
              className="pub-nav__mobile-link t-label-lg focus-ring"
              style={{ background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
              onClick={() => {
                setMobileMenuOpen(false)
                handleOpenSignup()
              }}
            >
              Upload Notes
            </button>
            <button
              type="button"
              className="pub-nav__mobile-link t-label-lg focus-ring"
              style={{ background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
              onClick={() => {
                setMobileMenuOpen(false)
                handleOpenLogin()
              }}
            >
              Study Library
            </button>
            <div className="pub-nav__mobile-actions">
              <button
                type="button"
                className="btn btn--secondary t-label-lg focus-ring"
                onClick={handleOpenLogin}
              >
                Log In
              </button>
              <button
                type="button"
                className="btn btn--primary t-label-lg focus-ring-offset"
                onClick={handleOpenSignup}
              >
                Sign Up
              </button>
            </div>
          </div>
        )}
      </header>

      <main id="landing-main" tabIndex={-1}>
        {/* Scroll-driven Asteroid Belt Planet showcase */}
        <section id="top" ref={trackRef} className="pub-track" aria-labelledby="pub-hero-heading">
          <div className="pub-stage">
            <div className="pub-hero__bg" aria-hidden="true">
              <Suspense fallback={null}>
                <AsteroidBeltPlanet
                  height="100%"
                  params={PLANET_PARAMS}
                  interactive={false}
                  shatter={false}
                  renderScale={0.6}
                  scrollProgressRef={scrollProgressRef}
                />
              </Suspense>
            </div>
            <div className="pub-hero__scrim" aria-hidden="true" />

            <div ref={heroRef} className="pub-scroll-hero">
              <div className="pub-hero__eyebrow">
                <span className="t-mono c-primary pub-hero__eyebrow-text">THE LEARNING STUDIO — ACADEMIC COMPANION</span>
              </div>

              <h1 id="pub-hero-heading" className="pub-hero__title balance">
                Turn dense study notes into clear understanding.
              </h1>

              <p className="pub-hero__lead">
                A calm, structured workspace for school, college, university, and independent learners.
                Upload PDF or TXT notes to extract focused summaries, organize your library, and revise
                with clarity.
              </p>

              <div className="pub-hero__actions">
                <button
                  type="button"
                  className="btn pub-btn--ivory t-label-lg focus-ring-offset"
                  onClick={handleOpenSignup}
                >
                  <span>Get Started</span>
                  <Icon name="arrow_forward" size={18} />
                </button>
                <a href="#how-it-works" className="btn pub-btn--outline-light t-label-lg focus-ring">
                  <span>See how it works</span>
                </a>
              </div>

              <p className="pub-hero__login-hint t-body-sm">
                Already have an account?{' '}
                <button
                  type="button"
                  className="pub-hero__login-link t-label-lg focus-ring"
                  onClick={handleOpenLogin}
                >
                  Log in
                </button>
              </p>
            </div>

            <div ref={endRef} className="pub-scroll-end">
              <h2 className="pub-scroll-end__title balance">Everything orbits your focus.</h2>
              <p className="pub-scroll-end__lead t-body-lg">
                Upload PDF or TXT notes, extract structured summaries, and study with clarity.
              </p>
              <div className="pub-scroll-end__actions">
                <button
                  type="button"
                  className="btn pub-btn--ivory t-label-lg focus-ring-offset"
                  onClick={handleOpenSignup}
                >
                  <span>Get Started</span>
                  <Icon name="arrow_forward" size={18} />
                </button>
                <a href="#features" className="btn pub-btn--outline-light t-label-lg focus-ring">
                  <span>Explore features</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Features section — ScrollFloat heading + tight 3D CardDeal showcase */}
        <section id="features" className="pub-capabilities" aria-labelledby="features-heading">
          <div className="pub-container pub-capabilities__head">
            <span className="t-mono c-primary">WORKSPACE CAPABILITIES</span>
            <h2 id="features-heading" className="pub-capabilities__title t-display c-surface balance">
              Built around how students actually read and revise.
            </h2>
            <p className="t-body-lg c-variant pub-capabilities__lead">
              Every tool in The Learning Studio is designed to reduce friction between raw course
              materials and lasting comprehension.
            </p>
          </div>

          <div className="pub-container">
            <div className="pub-features-grid">
              {FEATURE_DEAL_CARDS.map((card, idx) => (
                <div key={idx} className="pub-features-grid__item">
                  {card.content}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works section */}
        <section id="how-it-works" className="pub-section" aria-labelledby="how-heading">
          <div className="pub-container">
            <div className="pub-section__head">
              <span className="t-mono c-primary">HOW IT WORKS</span>
              <h2 id="how-heading" className="t-display c-surface balance">
                From raw notes to structured study sheets in three steps.
              </h2>
            </div>

            <ol className="pub-steps">
              {STEPS.map((item, idx) => (
                <li key={item.step} className="pub-step">
                  <span className="t-mono pub-step__num">{item.step}</span>
                  <h3 className="t-headline-md c-surface">{item.title}</h3>
                  <p className="t-body-md c-variant">
                    {item.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Final CTA */}
        <section className="pub-section pub-cta" aria-labelledby="cta-heading">
          <div className="pub-container">
            <div className="pub-cta__panel">
              <div className="pub-cta__copy">
                <span className="t-mono pub-cta__eyebrow">QUIET FOCUS · BETTER RETENTION</span>
                <h2 id="cta-heading" className="t-headline-lg pub-cta__title balance">
                  Make space for calmer, clearer study sessions.
                </h2>
                <p className="t-body-md pub-cta__desc">
                  Designed for exam prep, lecture review, and independent reading across every discipline.
                </p>
              </div>
              <div className="pub-cta__actions">
                <button
                  type="button"
                  className="btn pub-btn--ivory t-label-lg focus-ring-offset"
                  onClick={handleOpenSignup}
                >
                  <span>Get Started</span>
                  <Icon name="arrow_forward" size={18} />
                </button>
                <button
                  type="button"
                  className="btn pub-btn--outline-light t-label-lg focus-ring"
                  onClick={handleOpenLogin}
                >
                  <span>Log In</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="pub-footer">
        <div className="pub-container pub-footer__inner">
          <div className="pub-footer__brand">
            <img
              src="/logo.jpg"
              alt=""
              width={40}
              height={40}
              style={{
                width: '40px',
                height: '40px',
                objectFit: 'contain',
                mixBlendMode: 'screen',
              }}
            />
            <span className="t-title-md c-surface">The Learning Studio</span>
            <span className="t-body-sm c-variant">— Academic Companion · © 2026</span>
          </div>

          <div className="pub-footer__links">
            <a
              href="#"
              className="t-body-sm c-variant pub-footer__link focus-ring"
              onClick={(e) => {
                e.preventDefault()
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            >
              Home
            </a>
            <a href="#features" className="t-body-sm c-variant pub-footer__link focus-ring">
              Features
            </a>
            <a href="#how-it-works" className="t-body-sm c-variant pub-footer__link focus-ring">
              How It Works
            </a>
            <button
              type="button"
              className="t-body-sm c-variant pub-footer__link focus-ring"
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
              onClick={handleOpenSignup}
            >
              Upload Notes
            </button>
            <button
              type="button"
              className="t-body-sm c-variant pub-footer__link focus-ring"
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
              onClick={handleOpenLogin}
            >
              Study Library
            </button>
          </div>
        </div>
      </footer>
    </div>
  )
}
