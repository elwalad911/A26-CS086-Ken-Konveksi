require('dotenv').config();
const express = require('express');
const cors = require('cors');
const apiRoutes = require('./routes/apiRoutes');
const { setupSwaggerDocs } = require('./docs/swagger');

const app = express();
const PORT = process.env.PORT || 5000;

// Konfigurasi CORS
// FRONTEND_URL mendukung lebih dari satu origin, dipisahkan koma.
// Contoh: https://ken-konveksi.vercel.app,https://ken-konveksi.netlify.app
const defaultOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173'
];

const configuredOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean);

const allowedOrigins = Array.from(
  new Set([...configuredOrigins, ...defaultOrigins])
);
const allowAllOrigins = allowedOrigins.includes('*');

app.use(
  cors({
    origin(origin, callback) {
      // Request tanpa Origin (server-to-server, curl, same-origin) selalu diizinkan.
      if (!origin || allowAllOrigins || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      console.warn(`[CORS] Origin ditolak: ${origin}`);
      return callback(null, false);
    },
    credentials: true
  })
);

app.use(express.json({ limit: '2mb' }));

// Prefix API v1 sesuai PRD §7.2
app.use('/api/v1', apiRoutes);

// Dokumentasi interaktif (Swagger UI) + OpenAPI JSON.
// Dipasang sebelum handler 404 agar route tidak terblokir.
setupSwaggerDocs(app);

// Handler jika route tidak ditemukan (404)
app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan`
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[Server Error]:', err.stack);
  res.status(500).json({
    status: 'error',
    message: 'Terjadi kesalahan internal pada server'
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server Backend KEN KONVEKSI berjalan di http://localhost:${PORT}/api/v1/health`);
  });
}

module.exports = app;