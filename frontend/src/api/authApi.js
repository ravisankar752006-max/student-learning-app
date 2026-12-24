const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || ''
const TOKEN_KEY = 'studio_auth_token'

export function clearAuthTokens() {
  try {
    window.sessionStorage.removeItem(TOKEN_KEY)
  } catch {
    // Ignore storage access errors in restricted environments.
  }
  try {
    window.localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Ignore storage access errors in restricted environments.
  }
}

export function storeAuthToken(token, rememberMe = false) {
  clearAuthTokens()
  if (!token) return
  try {
    if (rememberMe) {
      window.localStorage.setItem(TOKEN_KEY, token)
    } else {
      window.sessionStorage.setItem(TOKEN_KEY, token)
    }
  } catch {
    // Ignore storage quota/restriction errors.
  }
}

export function getStoredAuthToken() {
  let sessionToken
  let localToken

  try {
    sessionToken = window.sessionStorage.getItem(TOKEN_KEY)
  } catch {
    sessionToken = null
  }
  try {
    localToken = window.localStorage.getItem(TOKEN_KEY)
  } catch {
    localToken = null
  }

  // Consistent precedence: prefer active sessionStorage token and clean up stale duplicate.
  if (sessionToken && localToken) {
    try {
      window.localStorage.removeItem(TOKEN_KEY)
    } catch {
      // Ignore cleanup failure.
    }
    return sessionToken
  }

  return sessionToken || localToken || null
}

async function requestAuthJson(path, options = {}) {
  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, options)
  } catch {
    const netError = new Error(
      `Could not reach the authentication server at ${API_BASE_URL}. Please make sure the FastAPI backend is running.`,
    )
    netError.status = 0
    throw netError
  }

  let payload = null
  try {
    payload = await response.json()
  } catch {
    // Non-JSON response body.
  }

  if (!response.ok) {
    const rawDetail = payload?.detail
    let detail = `Authentication request failed (HTTP ${response.status}).`
    if (typeof rawDetail === 'string' && rawDetail.trim()) {
      detail = rawDetail
    } else if (Array.isArray(rawDetail) && rawDetail.length > 0) {
      detail = rawDetail
        .map((item) => (typeof item === 'string' ? item : item?.msg || JSON.stringify(item)))
        .join(' ')
    } else if (rawDetail && typeof rawDetail === 'object') {
      detail = rawDetail.msg || JSON.stringify(rawDetail)
    }
    const httpError = new Error(detail)
    httpError.status = response.status
    throw httpError
  }

  return payload
}

export async function registerUser({ fullName, email, password }) {
  const data = await requestAuthJson('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      full_name: fullName.trim(),
      email: email.trim(),
      password,
    }),
  })

  storeAuthToken(data.access_token, false)
  return data
}

export async function loginUser({ email, password, rememberMe = false }) {
  const data = await requestAuthJson('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: email.trim(),
      password,
      remember_me: Boolean(rememberMe),
    }),
  })

  storeAuthToken(data.access_token, Boolean(rememberMe))
  return data
}

export async function loginWithGoogle({ credential, email, fullName, rememberMe = true }) {
  const body = credential
    ? { credential, remember_me: Boolean(rememberMe) }
    : {
        email: (email || '').trim(),
        full_name: (fullName || '').trim(),
        remember_me: Boolean(rememberMe),
      }

  const data = await requestAuthJson('/api/auth/google', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  storeAuthToken(data.access_token, Boolean(rememberMe))
  return data
}

export async function requestEmailOtp({ email, fullName = '' }) {
  return requestAuthJson('/api/auth/otp/request', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: (email || '').trim(),
      full_name: (fullName || '').trim() || null,
    }),
  })
}

export async function verifyEmailOtp({ email, otp, fullName = '', rememberMe = true }) {
  const data = await requestAuthJson('/api/auth/otp/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: (email || '').trim(),
      otp: (otp || '').trim(),
      full_name: (fullName || '').trim() || null,
      remember_me: Boolean(rememberMe),
    }),
  })

  storeAuthToken(data.access_token, Boolean(rememberMe))
  return data
}

export async function fetchCurrentUser() {
  const token = getStoredAuthToken()
  if (!token) {
    return null
  }

  try {
    return await requestAuthJson('/api/auth/me', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
  } catch (err) {
    if (err.status === 401) {
      clearAuthTokens()
      return null
    }
    clearAuthTokens()
    return null
  }
}

export async function logoutUser() {
  const token = getStoredAuthToken()
  try {
    if (token) {
      await requestAuthJson('/api/auth/logout', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
    }
  } catch {
    // Even if the server is unreachable or token already expired, always clear local tokens below.
  } finally {
    clearAuthTokens()
  }
}
