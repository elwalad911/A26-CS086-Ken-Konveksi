const env = import.meta.env || {}

// Kredensial admin tidak disimpan di bundle client. Autentikasi ditangani
// backend melalui cookie HttpOnly (lihat src/lib/auth.jsx).
export const CONFIG = {
  streamlitUrl: env.VITE_STREAMLIT_URL || 'https://kendashboard.streamlit.app/?embed=true',
  // Di build production tanpa VITE_WEBSITE_URL, tautan website dikosongkan (non-aktif).
  websiteUrl: (
    import.meta.env.VITE_WEBSITE_URL?.trim() ||
    (import.meta.env.DEV ? 'http://localhost:5173' : '')
  ).replace(/\/+$/, ''),
  storagePrefix: 'ken_admin_v1_',
}

// Status pesanan (disimpan lokal di admin; backend belum punya endpoint pesanan).
export const STATUSES = [
  { key: 'menunggu', label: 'Menunggu Pembayaran' },
  { key: 'diproses', label: 'Diproses' },
  { key: 'dikirim', label: 'Dikirim' },
  { key: 'selesai', label: 'Selesai' },
  { key: 'dibatalkan', label: 'Dibatalkan' },
]
export const statusLabel = (key) => STATUSES.find((s) => s.key === key)?.label || key
