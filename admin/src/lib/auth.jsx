/* =========================================================
   Sesi admin memakai cookie HttpOnly dari backend:
   - Login  : POST /api/v1/auth/login
   - Cek sesi: GET /api/v1/auth/me (dipanggil saat halaman dimuat ulang)
   - Logout : POST /api/v1/auth/logout
   Token tidak pernah disimpan di localStorage/sessionStorage.
   ========================================================= */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { fetchCurrentAdmin, loginAdmin, logoutAdmin } from './api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    fetchCurrentAdmin()
      .then((profile) => {
        if (active) setUser(profile)
      })
      .catch(() => {
        if (active) setUser(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (email, password) => {
    const result = await loginAdmin(email, password)
    const profile = result?.user ?? null
    if (!profile) {
      throw new Error('Respons login dari server tidak valid.')
    }
    setUser(profile)
    return profile
  }, [])

  const logout = useCallback(async () => {
    try {
      await logoutAdmin()
    } catch {
      // Tetap bersihkan state UI meskipun request logout gagal.
    } finally {
      setUser(null)
    }
  }, [])

  const value = useMemo(
    () => ({ user, loading, login, logout }),
    [user, loading, login, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
