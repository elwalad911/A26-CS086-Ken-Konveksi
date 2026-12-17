/* =========================================================
   Login admin (email + password).
   - Password dibandingkan sebagai hash SHA-256 (lihat .env.example).
   - Sesi 8 jam di localStorage ("Ingat saya") atau sessionStorage.
   - Backend belum punya endpoint auth. Saat tim menambahkannya,
     ganti isi `verify()` dengan panggilan API (mis. POST /auth/login).
   ========================================================= */
import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { CONFIG } from './config'

const SESSION_KEY = 'ken_admin_session'
const LOCK_KEY = 'ken_admin_lock'
const SESSION_HOURS = 8
const MAX_TRIES = 5
const LOCK_SECONDS = 60

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function verify(email, password) {
  const okEmail = email.trim().toLowerCase() === CONFIG.adminEmail.toLowerCase()
  const okPass = (await sha256(password)) === CONFIG.adminPasswordHash.toLowerCase()
  return okEmail && okPass ? { email: CONFIG.adminEmail, name: CONFIG.adminName } : null
}

function loadSession() {
  for (const s of [localStorage, sessionStorage]) {
    try {
      const v = JSON.parse(s.getItem(SESSION_KEY) || 'null')
      if (v && v.expires > Date.now()) return v
      if (v) s.removeItem(SESSION_KEY)
    } catch {
      /* abaikan */
    }
  }
  return null
}

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(loadSession)

  const login = useCallback(async (email, password, remember) => {
    const lock = JSON.parse(localStorage.getItem(LOCK_KEY) || '{"tries":0,"until":0}')
    if (lock.until > Date.now()) {
      const s = Math.ceil((lock.until - Date.now()) / 1000)
      throw new Error(`Terlalu banyak percobaan. Coba lagi dalam ${s} detik.`)
    }
    const user = await verify(email, password)
    if (!user) {
      const tries = lock.tries + 1
      const locked = tries >= MAX_TRIES
      localStorage.setItem(
        LOCK_KEY,
        JSON.stringify(locked ? { tries: 0, until: Date.now() + LOCK_SECONDS * 1000 } : { tries, until: 0 }),
      )
      throw new Error(
        locked
          ? `Terlalu banyak percobaan. Coba lagi dalam ${LOCK_SECONDS} detik.`
          : `Email atau password salah. Sisa percobaan: ${MAX_TRIES - tries}.`,
      )
    }
    localStorage.removeItem(LOCK_KEY)
    const s = { ...user, at: Date.now(), expires: Date.now() + SESSION_HOURS * 3600e3 }
    ;(remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(s))
    setSession(s)
    return s
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY)
    sessionStorage.removeItem(SESSION_KEY)
    setSession(null)
  }, [])

  const value = useMemo(() => ({ user: session, login, logout }), [session, login, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
