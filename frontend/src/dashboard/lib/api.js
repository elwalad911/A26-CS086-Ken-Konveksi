import axios from 'axios'

const SESSION_STORAGE_KEY = 'ken-dashboard-session'
const SESSION_COOKIE_NAME = 'ken_dashboard_session'

export const DASHBOARD_API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:5000/api/v1'
).replace(/\/+$/, '')

export function readSessionCookie() {
  try {
    const prefix = `${SESSION_COOKIE_NAME}=`
    const match = document.cookie
      .split('; ')
      .find((item) => item.startsWith(prefix))
    if (!match) return null
    return JSON.parse(decodeURIComponent(match.slice(prefix.length)))
  } catch {
    return null
  }
}

export function readStoredToken() {
  const fromCookie = readSessionCookie()?.token
  if (fromCookie) return fromCookie

  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw)?.token ?? null
  } catch {
    return null
  }
}

export const dashboardApi = axios.create({
  baseURL: DASHBOARD_API_BASE_URL,
  timeout: 15000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

dashboardApi.interceptors.request.use((config) => {
  const token = readStoredToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

dashboardApi.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const payload = error.response?.data
    const message =
      payload?.errors?.[0] ||
      payload?.message ||
      (status === 401
        ? 'Email atau kata sandi tidak valid, atau sesi telah berakhir.'
        : status === 403
          ? 'Anda tidak memiliki akses ke halaman dashboard ini.'
          : status === 404
            ? 'Endpoint autentikasi dashboard belum tersedia di server.'
            : status === 429
              ? 'Terlalu banyak percobaan masuk. Coba lagi beberapa saat.'
              : 'Gagal menghubungi server Ken Konveksi. Periksa koneksi Anda.')

    return Promise.reject(
      Object.assign(new Error(message), {
        status,
        payload,
        isNetworkError: !error.response,
      }),
    )
  },
)

export { SESSION_COOKIE_NAME, SESSION_STORAGE_KEY }
