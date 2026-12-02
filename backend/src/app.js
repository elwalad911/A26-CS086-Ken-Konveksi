require('dotenv').config();
const express = require('express');
const cors = require('cors');
const apiRoutes = require('./routes/apiRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Konfigurasi CORS
app.use(
  cors({
    origin: process.env.FRONTEND_URL || '*'
  })
);

app.use(express.json({ limit: '2mb' }));

// Prefix API v1 sesuai PRD §7.2
app.use('/api/v1', apiRoutes);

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