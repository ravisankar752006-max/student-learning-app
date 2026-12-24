import { useEffect, useRef, useState } from 'react'
import { loginWithGoogle, requestEmailOtp, verifyEmailOtp } from '../api/authApi.js'
import LogoMark from './LogoMark.jsx'

const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  '40135485471-7038shvr27rnto6oe058582k3lcm9l67.apps.googleusercontent.com'

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  )
}

export default function GoogleLoginButton({ onSuccess, label = 'Continue with Google' }) {
  const gsiBtnRef = useRef(null)
  const [modalMode, setModalMode] = useState(null) // 'google' | 'otp' | null
  const [otpStep, setOtpStep] = useState('email') // 'email' | 'code'
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [otp, setOtp] = useState('')
  const [infoMsg, setInfoMsg] = useState('')
  const [devOtp, setDevOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return undefined
    let active = true

    const handleCredentialResponse = async (response) => {
      if (!active || !response?.credential) return
      setError('')
      setLoading(true)
      try {
        const data = await loginWithGoogle({
          credential: response.credential,
          rememberMe: true,
        })
        if (onSuccess) {
          onSuccess(data.user, {
            provider: 'google',
            isNewUser: Boolean(data.is_new_user),
            welcomeEmailSent: Boolean(data.welcome_email_sent),
          })
        }
      } catch (err) {
        setError(err.message || 'Google sign-in failed. Please try again.')
      } finally {
        if (active) setLoading(false)
      }
    }

    const initGsi = () => {
      const gsi = window.google?.accounts?.id
      if (!gsi || !gsiBtnRef.current) return false
      gsi.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleCredentialResponse,
        auto_select: false,
        cancel_on_tap_outside: true,
        itp_support: true,
      })
      const btnWidth = Math.min(400, Math.max(240, gsiBtnRef.current.offsetWidth || 360))
      gsiBtnRef.current.innerHTML = ''
      gsi.renderButton(gsiBtnRef.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: label.toLowerCase().includes('up') ? 'signup_with' : 'continue_with',
        shape: 'rectangular',
        logo_alignment: 'left',
        width: btnWidth,
      })
      try {
        gsi.prompt()
      } catch {
        // Ignore prompt suppression.
      }
      return true
    }

    if (!initGsi()) {
      const interval = setInterval(() => {
        if (initGsi()) clearInterval(interval)
      }, 250)
      return () => {
        active = false
        clearInterval(interval)
      }
    }
    return () => {
      active = false
    }
  }, [label, onSuccess])

  const openModal = (mode) => {
    setModalMode(mode)
    setOtpStep('email')
    setOtp('')
    setInfoMsg('')
    setDevOtp('')
    setError('')
    setLoading(false)
  }

  const handleGoogleSubmit = async (e) => {
    e.preventDefault()
    const cleanEmail = email.trim()
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid Google email address.')
      return
    }
    const derivedName = fullName.trim() || cleanEmail.split('@')[0].replace(/[._-]+/g, ' ')
    setError('')
    setLoading(true)
    try {
      const data = await loginWithGoogle({
        email: cleanEmail,
        fullName: derivedName,
        rememberMe: true,
      })
      setModalMode(null)
      if (onSuccess) {
        onSuccess(data.user, {
          provider: 'google',
          isNewUser: Boolean(data.is_new_user),
          welcomeEmailSent: Boolean(data.welcome_email_sent),
        })
      }
    } catch (err) {
      setError(err.message || 'Google sign-in failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleRequestOtp = async (e) => {
    e.preventDefault()
    const cleanEmail = email.trim()
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.')
      return
    }
    setError('')
    setLoading(true)
    try {
      const res = await requestEmailOtp({ email: cleanEmail, fullName })
      setInfoMsg(res.message || `A 6-digit verification OTP was sent to ${cleanEmail}.`)
      setDevOtp(res.dev_otp || '')
      setOtpStep('code')
    } catch (err) {
      setError(err.message || 'Could not send verification OTP.')
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    const cleanOtp = otp.replace(/\D/g, '')
    if (cleanOtp.length !== 6) {
      setError('Please enter the 6-digit verification OTP.')
      return
    }
    setError('')
    setLoading(true)
    try {
      const data = await verifyEmailOtp({
        email: email.trim(),
        otp: cleanOtp,
        fullName,
        rememberMe: true,
      })
      setModalMode(null)
      if (onSuccess) {
        onSuccess(data.user, {
          provider: 'otp',
          isNewUser: Boolean(data.is_new_user),
          welcomeEmailSent: Boolean(data.welcome_email_sent),
        })
      }
    } catch (err) {
      setError(err.message || 'OTP verification failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="auth-divider">or</div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {GOOGLE_CLIENT_ID ? (
          <div
            ref={gsiBtnRef}
            style={{ width: '100%', minHeight: '44px', display: 'flex', justifyContent: 'center' }}
          />
        ) : (
          <button
            type="button"
            className="auth-google-btn focus-ring"
            onClick={() => openModal('google')}
          >
            <GoogleIcon />
            <span>{label}</span>
          </button>
        )}

        <button
          type="button"
          className="btn btn--secondary auth-secondary-btn t-label-md focus-ring"
          onClick={() => openModal('otp')}
        >
          <span>Sign in with Email OTP</span>
        </button>
      </div>

      {modalMode && (
        <div
          className="google-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
          onClick={() => !loading && setModalMode(null)}
        >
          <div className="google-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <GoogleIcon />
                <strong id="auth-modal-title" style={{ fontSize: '15px' }}>
                  {modalMode === 'google'
                    ? 'Sign in with Google'
                    : otpStep === 'email'
                      ? 'Email OTP Verification'
                      : 'Enter 6-Digit OTP'}
                </strong>
              </div>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12px',
                  color: '#e879f9',
                  fontWeight: 700,
                }}
              >
                <LogoMark size={18} />
                LUMETRIX
              </span>
            </div>

            {modalMode === 'google' && (
              <form onSubmit={handleGoogleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <p style={{ margin: 0, fontSize: '13px', color: '#c4bed6', lineHeight: 1.45 }}>
                  Sign in with your Google account. New accounts are saved to the database and receive a branded{' '}
                  <strong style={{ color: '#f0abfc' }}>Welcome to LUMETRIX</strong> invitation email.
                </p>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12.5px' }}>
                  <span>Google Email</span>
                  <input
                    type="email"
                    className="c-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="yourname@gmail.com"
                    autoFocus
                    required
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12.5px' }}>
                  <span>Full Name</span>
                  <input
                    type="text"
                    className="c-input"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your Name"
                    required
                  />
                </label>

                {error && (
                  <div className="notice notice--error" role="alert" style={{ padding: '8px 10px', fontSize: '12.5px' }}>
                    {error}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                  <button
                    type="button"
                    className="btn btn--secondary t-label-md"
                    style={{ flex: 1 }}
                    disabled={loading}
                    onClick={() => setModalMode(null)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn--primary t-label-md" style={{ flex: 1 }} disabled={loading}>
                    {loading ? 'Signing in...' : 'Continue with Google'}
                  </button>
                </div>
              </form>
            )}

            {modalMode === 'otp' && otpStep === 'email' && (
              <form onSubmit={handleRequestOtp} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <p style={{ margin: 0, fontSize: '13px', color: '#c4bed6', lineHeight: 1.45 }}>
                  Enter your email ID to receive a 6-digit verification OTP and authenticate your LUMETRIX account.
                </p>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12.5px' }}>
                  <span>Email ID</span>
                  <input
                    type="email"
                    className="c-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="yourname@gmail.com"
                    autoFocus
                    required
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12.5px' }}>
                  <span>Full Name (optional)</span>
                  <input
                    type="text"
                    className="c-input"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Rivera"
                  />
                </label>

                {error && (
                  <div className="notice notice--error" role="alert" style={{ padding: '8px 10px', fontSize: '12.5px' }}>
                    {error}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                  <button
                    type="button"
                    className="btn btn--secondary t-label-md"
                    style={{ flex: 1 }}
                    disabled={loading}
                    onClick={() => setModalMode(null)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn--primary t-label-md" style={{ flex: 1 }} disabled={loading}>
                    {loading ? 'Sending OTP...' : 'Send OTP'}
                  </button>
                </div>
              </form>
            )}

            {modalMode === 'otp' && otpStep === 'code' && (
              <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <p style={{ margin: 0, fontSize: '12.5px', color: '#c4bed6', lineHeight: 1.45 }}>{infoMsg}</p>

                {devOtp && (
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: 'rgba(217, 70, 239, 0.16)',
                      border: '1px solid rgba(232, 121, 249, 0.45)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '12.5px',
                    }}
                  >
                    <span>Verification OTP Code:</span>
                    <strong className="t-mono" style={{ fontSize: '16px', letterSpacing: '0.2em', color: '#ffffff' }}>
                      {devOtp}
                    </strong>
                  </div>
                )}

                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12.5px' }}>
                  <span>6-Digit Verification OTP</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    className="c-input"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    style={{
                      textAlign: 'center',
                      fontSize: '20px',
                      letterSpacing: '0.35em',
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 700,
                    }}
                    autoFocus
                    required
                  />
                </label>

                {error && (
                  <div className="notice notice--error" role="alert" style={{ padding: '8px 10px', fontSize: '12.5px' }}>
                    {error}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                  <button
                    type="button"
                    className="btn btn--secondary t-label-md"
                    style={{ flex: 1 }}
                    disabled={loading}
                    onClick={() => {
                      setOtpStep('email')
                      setOtp('')
                      setError('')
                    }}
                  >
                    Back
                  </button>
                  <button type="submit" className="btn btn--primary t-label-md" style={{ flex: 1 }} disabled={loading}>
                    {loading ? 'Verifying...' : 'Verify & Log In'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  )
}
