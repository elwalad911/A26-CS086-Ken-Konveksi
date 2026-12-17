const env = import.meta.env || {}

export const CONFIG = {
  adminEmail: env.VITE_ADMIN_EMAIL || 'admin@kenkonveksi.com',
  // default = SHA-256 dari "admin123" (akun demo, WAJIB diganti lewat .env.local)
  adminPasswordHash:
    env.VITE_ADMIN_PASSWORD_HASH ||
    '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9',
  adminName: env.VITE_ADMIN_NAME || 'Admin',
  usingDemoAccount: !env.VITE_ADMIN_PASSWORD_HASH,
  streamlitUrl: env.VITE_STREAMLIT_URL || 'https://kendashboard.streamlit.app/?embed=true',
  websiteUrl: (env.VITE_WEBSITE_URL || 'http://localhost:5173').replace(/\/+$/, ''),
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
