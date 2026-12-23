import { useState } from 'react'
import LogoMark from './LogoMark.jsx'
import Icon from './Icon.jsx'
import AuthReadingAnimation from './AuthReadingAnimation.jsx'
import GoogleLoginButton from './GoogleLoginButton.jsx'
import { loginUser } from '../api/authApi.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function LoginPage({
  onLoginSuccess,
  onGoSignup,
  onBackLanding,
  theme = 'dark',
  onToggleTheme,
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [forgotNotice, setForgotNotice] = useState(false)

  const clearFieldError = (field) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
  }

  const validate = () => {
    const nextErrors = {}
    const trimmedEmail = email.trim()

    if (!trimmedEmail) {
      nextErrors.email = 'Please enter your email address.'
    } else if (!EMAIL_RE.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address.'
    }

    if (!password) {
      nextErrors.password = 'Please enter your password.'
    }

    return nextErrors
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return
    setForgotNotice(false)

    const nextErrors = validate()
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setServerError('')
      return
    }

    setErrors({})
    setServerError('')
    setIsSubmitting(true)

    try {
      const data = await loginUser({ email, password, rememberMe })
      onLoginSuccess?.(data.user)
    } catch (err) {
      setServerError(err.message || 'Unable to log in right now. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="auth-page auth-page--dark">
      <a href="#login-main" className="skip-link focus-ring">
        Skip to login form
      </a>

      {/* Editorial left panel with interactive 3D Globe (desktop) */}
      <aside className="auth-aside auth-aside--globe" aria-label="LUMETRIX overview">
        <div className="auth-aside__top">
          <button
            type="button"
            className="auth-brand focus-ring"
            onClick={onBackLanding}
            aria-label="Return to LUMETRIX landing page"
          >
            <span className="auth-brand__mark" aria-hidden="true">
              <LogoMark size={24} />
            </span>
            <span className="brand__text">
              <span className="t-title-md auth-aside__brand-name" style={{ letterSpacing: '0.12em', fontWeight: 800 }}>
                LUMETRI<span style={{ color: '#e879f9' }}>X</span>
              </span>
              <span className="t-label-md auth-aside__brand-sub">Illuminate Your Potential.</span>
            </span>
          </button>
        </div>

        <AuthReadingAnimation />

        <div className="auth-aside__footer">
          <span className="t-mono auth-aside__eyebrow">FOCUSED ACADEMIC WORKSPACE</span>
          <p className="t-body-sm auth-aside__lead">
            Pick up right where your last study session left off — across every subject and term.
          </p>
        </div>
      </aside>

      {/* Main form area */}
      <div className="auth-main">
        <header className="auth-topbar">
          <button
            type="button"
            className="brand auth-topbar__brand focus-ring"
            onClick={onBackLanding}
            aria-label="Return to landing page"
          >
            <span className="brand-mark brand-mark--sm" aria-hidden="true">
              <LogoMark size={18} />
            </span>
            <span className="t-title-md c-surface" style={{ letterSpacing: '0.1em', fontWeight: 800 }}>
              LUMETRI<span style={{ color: '#e879f9' }}>X</span>
            </span>
          </button>

          <div className="auth-topbar__actions">
            {onToggleTheme && (
              <button
                type="button"
                className="auth-back t-label-md focus-ring"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                aria-pressed={theme === 'light'}
              >
                <Icon name={theme === 'dark' ? 'light_mode' : 'dark_mode'} size={16} />
                <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
              </button>
            )}
            <button
              type="button"
              className="auth-back t-label-md focus-ring"
              onClick={onBackLanding}
            >
              <Icon name="arrow_back" size={16} />
              <span>Back to home</span>
            </button>
          </div>
        </header>

        <main id="login-main" className="auth-content" tabIndex={-1}>
          <div className="auth-card">
            <div className="auth-card__head">
              <div className="auth-card__logo" aria-hidden="true">
                <span className="brand-mark brand-mark--md">
                  <LogoMark size={20} />
                </span>
              </div>
              <h1 className="t-display c-surface">Welcome back.</h1>
              <p className="t-body-md c-variant">
                Sign in to access your study workspace and continue reviewing your notes.
              </p>
            </div>

            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              <div className="auth-field">
                <label htmlFor="login-email" className="auth-label t-label-lg c-surface">
                  Email address
                </label>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@university.edu"
                  className={`auth-input t-body-md focus-ring${errors.email ? ' is-invalid' : ''}`}
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    clearFieldError('email')
                  }}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'login-email-error' : undefined}
                />
                {errors.email && (
                  <p id="login-email-error" className="auth-error t-body-sm" role="alert">
                    {errors.email}
                  </p>
                )}
              </div>

              <div className="auth-field">
                <div className="auth-label-row">
                  <label htmlFor="login-password" className="auth-label t-label-lg c-surface">
                    Password
                  </label>
                  <button
                    type="button"
                    className="auth-text-link t-label-md focus-ring"
                    onClick={() => {
                      setForgotNotice(true)
                      setServerError('')
                    }}
                  >
                    Forgot password?
                  </button>
                </div>

                <div className="auth-password-wrap">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className={`auth-input auth-input--password t-body-md focus-ring${errors.password ? ' is-invalid' : ''}`}
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value)
                      clearFieldError('password')
                    }}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? 'login-password-error' : undefined}
                  />
                  <button
                    type="button"
                    className="auth-pw-toggle focus-ring"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                  >
                    <Icon name={showPassword ? 'visibility_off' : 'visibility'} size={18} />
                  </button>
                </div>
                {errors.password && (
                  <p id="login-password-error" className="auth-error t-body-sm" role="alert">
                    {errors.password}
                  </p>
                )}
              </div>

              <label className="auth-check-row">
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                />
                <span className="t-body-sm c-variant">Remember me on this device</span>
              </label>

              {forgotNotice && (
                <div className="notice notice--info" role="status" aria-live="polite">
                  <Icon name="info" size={18} className="c-primary" />
                  <span className="t-body-sm c-surface">
                    Password recovery is not yet available. It will be enabled when backend
                    authentication is added in a later stage.
                  </span>
                </div>
              )}

              {serverError && (
                <div className="notice notice--error" role="alert">
                  <Icon name="error_outline" size={18} />
                  <span className="t-body-sm">{serverError}</span>
                </div>
              )}

              <button
                type="submit"
                className="btn btn--primary auth-submit t-label-lg focus-ring-offset"
                disabled={isSubmitting}
              >
                <span>{isSubmitting ? 'Logging in...' : 'Log In'}</span>
                <Icon name={isSubmitting ? 'hourglass_top' : 'arrow_forward'} size={18} />
              </button>
            </form>

            <GoogleLoginButton onSuccess={onLoginSuccess} label="Continue with Google" />

            <div className="auth-card__foot">
              <p className="t-body-sm c-variant">
                New to LUMETRIX?{' '}
                <button
                  type="button"
                  className="auth-inline-link t-label-lg focus-ring"
                  onClick={onGoSignup}
                >
                  Create an account
                </button>
              </p>
              <button
                type="button"
                className="auth-return-link t-body-sm c-variant focus-ring"
                onClick={onBackLanding}
              >
                <Icon name="arrow_back" size={15} />
                <span>Return to landing page</span>
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
