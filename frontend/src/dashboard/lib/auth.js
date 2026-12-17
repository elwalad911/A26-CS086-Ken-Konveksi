import {
  dashboardApi,
  readSessionCookie,
  SESSION_COOKIE_NAME,
  SESSION_STORAGE_KEY,
} from './api'

const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60

/**
 * Retrieve persisted dashboard auth session from cookie or localStorage.
 */
export function getAuthSession() {
  const fromCookie = readSessionCookie()
  if (fromCookie?.token) return fromCookie

  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.token) return null
    return parsed
  } catch {
    return null
  }
}

/**
 * Always persist dashboard auth session in a browser cookie and localStorage.
 */
export function setAuthSession(session) {
  const serialized = JSON.stringify(session)

  try {
    const secureFlag = window.location.protocol === 'https:' ? '; Secure' : ''
    document.cookie = `${SESSION_COOKIE_NAME}=${encodeURIComponent(serialized)}; Max-Age=${SESSION_MAX_AGE_SECONDS}; Path=/; SameSite=Lax${secureFlag}`
  } catch {
    // Ignore cookie write errors
  }

  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, serialized)
  } catch {
    // Ignore storage errors
  }
}

/**
 * Remove any active dashboard auth session from cookie and localStorage.
 */
export function clearAuthSession() {
  try {
    document.cookie = `${SESSION_COOKIE_NAME}=; Max-Age=0; Path=/; SameSite=Lax`
  } catch {
    // Ignore cookie errors
  }

  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY)
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}

export function isAuthenticated() {
  return Boolean(getAuthSession()?.token)
}

/**
 * Authenticate an admin/staff account against the dashboard backend API.
 */
export async function loginDashboard({ email, password }) {
  const { data } = await dashboardApi.post('/auth/login', {
    email,
    password,
  })

  const payload = data?.data ?? data
  const token = payload?.token ?? payload?.accessToken
  if (!token) {
    throw new Error('Respons server tidak menyertakan token sesi.')
  }

  const session = {
    token,
    user: payload?.user ?? { email },
    loggedInAt: new Date().toISOString(),
  }

  setAuthSession(session)
  return session
}

/**
 * Clear server cookie (best-effort) and local dashboard session.
 */
export async function logoutDashboard() {
  try {
    await dashboardApi.post('/auth/logout')
  } catch {
    // Tetap bersihkan sesi lokal walau server tidak terjangkau
  } finally {
    clearAuthSession()
  }
}
