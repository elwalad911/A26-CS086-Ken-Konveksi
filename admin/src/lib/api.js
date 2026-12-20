import axios from 'axios'

// Satu pintu komunikasi ke backend Ken Konveksi (pola sama dengan frontend/src/lib/api.js).
// VITE_API_URL adalah nama resmi; VITE_API_BASE_URL dipertahankan sebagai alias.
export const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:5000/api/v1'
).replace(/\/+$/, '')

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  // Wajib agar cookie HttpOnly sesi admin ikut terkirim lintas origin.
  withCredentials: true,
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

export async function loginAdmin(email, password) {
  const { data } = await api.post('/auth/login', { email, password })
  return data?.data ?? null
}

export async function fetchCurrentAdmin() {
  const { data } = await api.get('/auth/me')
  return data?.data?.user ?? data?.data ?? null
}

export async function logoutAdmin() {
  const { data } = await api.post('/auth/logout')
  return data ?? null
}

export async function fetchHealth() {
  const { data } = await api.get('/health', { timeout: 6000 })
  return data
}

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

export async function createProduct(payload) {
  const { data } = await api.post('/products', payload)
  return data?.data ?? null
}

export async function updateProduct(idOrSlug, payload) {
  const { data } = await api.put(`/products/${encodeURIComponent(idOrSlug)}`, payload)
  return data?.data ?? null
}

export async function deleteProduct(idOrSlug) {
  const { data } = await api.delete(`/products/${encodeURIComponent(idOrSlug)}`)
  return data?.data ?? null
}

export async function fetchFabrics() {
  const { data } = await api.get('/fabrics')
  return Array.isArray(data?.data) ? data.data : []
}

/** POST /orders/estimate → { quote, formatted_message, whatsapp_url, estimated_total, ... } */
export async function estimateOrder(payload) {
  const { data } = await api.post('/orders/estimate', payload)
  return data?.data ?? null
}

export async function fetchOrders(params) {
  const { data } = await api.get('/orders', { params })
  return Array.isArray(data?.data) ? data.data : []
}

export async function createOrder(payload) {
  const { data } = await api.post('/orders', payload)
  return data?.data ?? null
}

export async function updateOrder(idOrCode, payload) {
  const { data } = await api.put(`/orders/${encodeURIComponent(idOrCode)}`, payload)
  return data?.data ?? null
}

export async function deleteOrder(idOrCode) {
  const { data } = await api.delete(`/orders/${encodeURIComponent(idOrCode)}`)
  return data?.data ?? null
}

/** POST /uploads/image → { url, public_id, width, height, format } */
export async function uploadImage(imageDataUrl, folder) {
  const { data } = await api.post('/uploads/image', {
    image: imageDataUrl,
    ...(folder ? { folder } : {}),
  })
  return data?.data ?? null
}

/** GET /admin/portfolio → item tayang + draft (butuh sesi admin) */
export async function fetchAdminPortfolio(category) {
  const { data } = await api.get('/admin/portfolio', {
    params: category && category !== 'Semua' ? { category } : undefined,
  })
  return Array.isArray(data?.data) ? data.data : []
}

export async function createPortfolioItem(payload) {
  const { data } = await api.post('/admin/portfolio', payload)
  return data?.data ?? null
}

export async function updatePortfolioItem(id, payload) {
  const { data } = await api.put(`/admin/portfolio/${encodeURIComponent(id)}`, payload)
  return data?.data ?? null
}

export async function deletePortfolioItem(id) {
  const { data } = await api.delete(`/admin/portfolio/${encodeURIComponent(id)}`)
  return data?.data ?? null
}

/** POST /admin/portfolio/upload → kirim binary File ke Supabase Storage ({ image_url, path }) */
export async function uploadPortfolioImage(file) {
  if (!file || !file.type) throw new Error('File foto portofolio tidak valid.')
  const { data } = await api.post('/admin/portfolio/upload', file, {
    headers: { 'Content-Type': file.type },
    // withCredentials: true setara credentials: 'include' agar cookie sesi admin ikut terkirim.
    withCredentials: true,
    timeout: 60000,
  })
  return data?.data ?? null
}
