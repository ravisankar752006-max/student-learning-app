import { useState } from 'react'
import LogoMark from './LogoMark.jsx'
import Icon from './Icon.jsx'
import AuthReadingAnimation from './AuthReadingAnimation.jsx'
import GoogleLoginButton from './GoogleLoginButton.jsx'
import { registerUser } from '../api/authApi.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD_LENGTH = 8

export default function SignupPage({
  onSignupSuccess,
  onGoLogin,
  onBackLanding,
  theme = 'dark',
  onToggleTheme,
}) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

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

    if (!fullName.trim()) {
      nextErrors.fullName = 'Please enter your full name.'
    }

    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      nextErrors.email = 'Please enter your email address.'
    } else if (!EMAIL_RE.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address.'
    }

    if (!password) {
      nextErrors.password = 'Please create a password.'
    } else if (password.length < MIN_PASSWORD_LENGTH) {
      nextErrors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your password.'
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Passwords do not match.'
    }

    if (!acceptedTerms) {
      nextErrors.acceptedTerms = 'Please accept the terms and conditions to continue.'
    }

    return nextErrors
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return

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
      const data = await registerUser({ fullName, email, password })
      onSignupSuccess?.(data.user)
    } catch (err) {
      setServerError(err.message || 'Unable to create your account right now. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="auth-page auth-page--dark">
      <a href="#signup-main" className="skip-link focus-ring">
        Skip to signup form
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
          <span className="t-mono auth-aside__eyebrow">BUILT FOR SERIOUS LEARNERS</span>
          <p className="t-body-sm auth-aside__lead">
            A quieter way to turn course materials into lasting mastery — across every subject and
            term.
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

        <main id="signup-main" className="auth-content" tabIndex={-1}>
          <div className="auth-card">
            <div className="auth-card__head">
              <div className="auth-card__logo" aria-hidden="true">
                <span className="brand-mark brand-mark--md">
                  <LogoMark size={20} />
                </span>
              </div>
              <h1 className="t-display c-surface balance">Start your learning journey.</h1>
              <p className="t-body-md c-variant">
                Set up your student account to organize notes and study with clearer focus.
              </p>
            </div>

            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              <div className="auth-field">
                <label htmlFor="signup-name" className="auth-label t-label-lg c-surface">
                  Full name
                </label>
                <input
                  id="signup-name"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  placeholder="Alex Rivera"
                  className={`auth-input t-body-md focus-ring${errors.fullName ? ' is-invalid' : ''}`}
                  value={fullName}
                  onChange={(event) => {
                    setFullName(event.target.value)
                    clearFieldError('fullName')
                  }}
                  aria-invalid={Boolean(errors.fullName)}
                  aria-describedby={errors.fullName ? 'signup-name-error' : undefined}
                />
                {errors.fullName && (
                  <p id="signup-name-error" className="auth-error t-body-sm" role="alert">
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div className="auth-field">
                <label htmlFor="signup-email" className="auth-label t-label-lg c-surface">
                  Email address
                </label>
                <input
                  id="signup-email"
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
                  aria-describedby={errors.email ? 'signup-email-error' : undefined}
                />
                {errors.email && (
                  <p id="signup-email-error" className="auth-error t-body-sm" role="alert">
                    {errors.email}
                  </p>
                )}
              </div>

              <div className="auth-field-row">
                <div className="auth-field">
                  <label htmlFor="signup-password" className="auth-label t-label-lg c-surface">
                    Password
                  </label>
                  <div className="auth-password-wrap">
                    <input
                      id="signup-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Min 8 characters"
                      className={`auth-input auth-input--password t-body-md focus-ring${errors.password ? ' is-invalid' : ''}`}
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value)
                        clearFieldError('password')
                      }}
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={
                        errors.password ? 'signup-password-error' : 'signup-password-hint'
                      }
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
                  {errors.password ? (
                    <p id="signup-password-error" className="auth-error t-body-sm" role="alert">
                      {errors.password}
                    </p>
                  ) : (
                    <p id="signup-password-hint" className="t-body-sm c-variant">
                      At least {MIN_PASSWORD_LENGTH} characters.
                    </p>
                  )}
                </div>

                <div className="auth-field">
                  <label htmlFor="signup-confirm" className="auth-label t-label-lg c-surface">
                    Confirm password
                  </label>
                  <div className="auth-password-wrap">
                    <input
                      id="signup-confirm"
                      name="confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Re-enter password"
                      className={`auth-input auth-input--password t-body-md focus-ring${errors.confirmPassword ? ' is-invalid' : ''}`}
                      value={confirmPassword}
                      onChange={(event) => {
                        setConfirmPassword(event.target.value)
                        clearFieldError('confirmPassword')
                      }}
                      aria-invalid={Boolean(errors.confirmPassword)}
                      aria-describedby={errors.confirmPassword ? 'signup-confirm-error' : undefined}
                    />
                    <button
                      type="button"
                      className="auth-pw-toggle focus-ring"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      aria-pressed={showConfirmPassword}
                    >
                      <Icon name={showConfirmPassword ? 'visibility_off' : 'visibility'} size={18} />
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <p id="signup-confirm-error" className="auth-error t-body-sm" role="alert">
                      {errors.confirmPassword}
                    </p>
                  )}
                </div>
              </div>

              <div className="auth-field">
                <label className="auth-check-row auth-check-row--top">
                  <input
                    id="signup-terms"
                    type="checkbox"
                    className="checkbox"
                    checked={acceptedTerms}
                    onChange={(event) => {
                      setAcceptedTerms(event.target.checked)
                      clearFieldError('acceptedTerms')
                    }}
                    aria-invalid={Boolean(errors.acceptedTerms)}
                    aria-describedby={errors.acceptedTerms ? 'signup-terms-error' : undefined}
                  />
                  <span className="t-body-sm c-variant">
                    I agree to the Terms of Service and Privacy Policy for LUMETRIX.
                  </span>
                </label>
                {errors.acceptedTerms && (
                  <p id="signup-terms-error" className="auth-error t-body-sm" role="alert">
                    {errors.acceptedTerms}
                  </p>
                )}
              </div>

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
                <span>{isSubmitting ? 'Creating account...' : 'Create Account'}</span>
                <Icon name={isSubmitting ? 'hourglass_top' : 'arrow_forward'} size={18} />
              </button>
            </form>

            <GoogleLoginButton onSuccess={onSignupSuccess} label="Sign up with Google" />

            <div className="auth-card__foot">
              <p className="t-body-sm c-variant">
                Already have an account?{' '}
                <button
                  type="button"
                  className="auth-inline-link t-label-lg focus-ring"
                  onClick={onGoLogin}
                >
                  Log in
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
