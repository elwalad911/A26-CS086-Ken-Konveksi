const DEFAULT_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  'http://localhost:4174',
  'http://127.0.0.1:4174',
  'https://ken-konveksi.netlify.app',
  'https://admin-ken-konveksi.netlify.app'
];

function parseOriginList(raw) {
  return String(raw || '')
    .split(',')
    .map((value) => value.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

/**
 * FRONTEND_URL mendukung daftar origin dipisahkan koma.
 * Wildcard `*` sengaja dibuang karena CORS memakai `credentials: true`;
 * kombinasi `*` + credentials tidak aman dan tidak valid menurut spesifikasi.
 */
function resolveAllowedOrigins(raw) {
  const configured = parseOriginList(raw);
  const merged = new Set([...configured, ...DEFAULT_ORIGINS]);
  return Array.from(merged).filter((origin) => origin !== '*');
}

function isOriginAllowed(origin, allowedOrigins) {
  // Request tanpa Origin (server-to-server, curl, same-origin) selalu diizinkan.
  if (!origin) return true;
  return allowedOrigins.includes(origin);
}

module.exports = {
  DEFAULT_ORIGINS,
  parseOriginList,
  resolveAllowedOrigins,
  isOriginAllowed
};
