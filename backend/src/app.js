require('dotenv').config({ quiet: true });

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const apiRoutes = require('./routes/apiRoutes');
const { setupSwaggerDocs } = require('./docs/swagger');
const {
  parseOriginList,
  resolveAllowedOrigins,
  isOriginAllowed
} = require('./config/cors');
const { globalLimiter } = require('./middleware/rateLimit');

const app = express();
const PORT = process.env.PORT || 5000;

// Render/Heroku menaruh reverse proxy di depan aplikasi.
app.set('trust proxy', 1);

const configuredOrigins = parseOriginList(process.env.FRONTEND_URL);
const allowedOrigins = resolveAllowedOrigins(process.env.FRONTEND_URL);

if (configuredOrigins.includes('*')) {
  console.warn(
    '[CORS] Wildcard "*" diabaikan karena credentials=true. Set FRONTEND_URL ke origin eksplisit.'
  );
}

// Helmet dengan CSP yang tetap mengizinkan Swagger UI (inline script/style).
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'"],
        fontSrc: ["'self'", 'data:'],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"]
      }
    }
  })
);
app.use(compression());

app.use(
  cors({
    origin(origin, callback) {
      if (isOriginAllowed(origin, allowedOrigins)) {
        return callback(null, true);
      }

      console.warn(`[CORS] Origin ditolak: ${origin}`);
      return callback(null, false);
    },
    credentials: true
  })
);

app.use(express.json({ limit: '2mb' }));

// Prefix API v1 sesuai PRD §7.2 + rate limit global.
app.use('/api/v1', globalLimiter, apiRoutes);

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
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({
      status: 'error',
      message: 'Ukuran gambar melebihi batas 5 MB'
    });
  }
  console.error('[Server Error]:', err.stack);
  return res.status(500).json({
    status: 'error',
    message: 'Terjadi kesalahan internal pada server'
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(
      `Server Backend KEN KONVEKSI berjalan di http://localhost:${PORT}/api/v1/health`
    );
  });
}

module.exports = app;
