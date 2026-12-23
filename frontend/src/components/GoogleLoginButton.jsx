import { useState } from 'react'
import { loginWithGoogle } from '../api/authApi.js'
import LogoMark from './LogoMark.jsx'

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
  const [modalOpen, setModalOpen] = useState(false)
  const [googleEmail, setGoogleEmail] = useState('')
  const [googleName, setGoogleName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleGoogleSubmit = async (e) => {
    e.preventDefault()
    const cleanEmail = googleEmail.trim()
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid Google email address.')
      return
    }

    const derivedName = googleName.trim() || cleanEmail.split('@')[0].replace(/[._-]+/g, ' ')
    setError('')
    setLoading(true)
    try {
      const data = await loginWithGoogle({
        email: cleanEmail,
        fullName: derivedName,
        rememberMe: true,
      })
      setModalOpen(false)
      if (onSuccess) onSuccess(data.user, { provider: 'google' })
    } catch (err) {
      setError(err.message || 'Google sign-in failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="auth-divider">or</div>
      <button
        type="button"
        className="auth-google-btn focus-ring"
        onClick={() => {
          setError('')
          setModalOpen(true)
        }}
      >
        <GoogleIcon />
        <span>{label}</span>
      </button>

      {modalOpen && (
        <div
          className="google-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="google-signin-title"
          onClick={() => !loading && setModalOpen(false)}
        >
          <div className="google-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <GoogleIcon />
                <strong id="google-signin-title" style={{ fontSize: '15px' }}>
                  Sign in with Google
                </strong>
              </div>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#e879f9', fontWeight: 700 }}>
                <LogoMark size={18} />
                LUMETRIX
              </span>
            </div>

            <p style={{ margin: 0, fontSize: '13px', color: '#c4bed6', lineHeight: 1.45 }}>
              Choose your Google account to continue to <strong>LUMETRIX</strong>.
            </p>

            <form onSubmit={handleGoogleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12.5px' }}>
                <span>Google Email</span>
                <input
                  type="email"
                  className="c-input"
                  value={googleEmail}
                  onChange={(e) => setGoogleEmail(e.target.value)}
                  placeholder="yourname@gmail.com"
                  autoFocus
                  required
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12.5px' }}>
                <span>Display Name (optional)</span>
                <input
                  type="text"
                  className="c-input"
                  value={googleName}
                  onChange={(e) => setGoogleName(e.target.value)}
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
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn--primary t-label-md"
                  style={{ flex: 1 }}
                  disabled={loading}
                >
                  {loading ? 'Signing in...' : 'Continue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
