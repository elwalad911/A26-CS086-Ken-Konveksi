import axios from 'axios'

// Satu pintu komunikasi ke backend Ken Konveksi.
// VITE_API_URL adalah nama resmi; VITE_API_BASE_URL dipertahankan agar
// kompatibel dengan contoh di backend/README.md.
export const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:5000/api/v1'
).replace(/\/+$/, '')

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const payload = error.response?.data
    const message =
      payload?.errors?.[0] ||
      payload?.message ||
      (status === 429
        ? 'Terlalu banyak permintaan. Coba lagi beberapa saat.'
        : status === 404
          ? 'Data yang diminta tidak ditemukan di server.'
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

export async function fetchProducts(category) {
  const { data } = await api.get('/products', {
    params: category && category !== 'Semua' ? { category } : undefined,
  })
  return Array.isArray(data?.data) ? data.data : []
}

export async function fetchProductBySlug(slug) {
  const { data } = await api.get(`/products/${encodeURIComponent(slug)}`)
  return data?.data ?? null
}

export async function fetchFabrics() {
  const { data } = await api.get('/fabrics')
  return Array.isArray(data?.data) ? data.data : []
}

export async function fetchPortfolio(category) {
  const { data } = await api.get('/portfolio', {
    params: category && category !== 'Semua' ? { category } : undefined,
  })
  return Array.isArray(data?.data) ? data.data : []
}

export async function estimateOrder(payload) {
  const { data } = await api.post('/orders/estimate', payload)
  return data?.data ?? null
}

export async function sendChatMessage(payload) {
  const { data } = await api.post('/chat', payload)
  return data
}
