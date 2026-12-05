const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('./openapi.json');

function buildSwaggerUiOptions() {
  const isProduction = process.env.NODE_ENV === 'production';

  return {
    customSiteTitle: 'KEN KONVEKSI API Docs',
    customCss: '.swagger-ui .topbar { display: none }',
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      docExpansion: 'list',
      filter: true,
      // Cegah eksekusi endpoint dari dokumentasi publik di production.
      tryItOutEnabled: !isProduction
    }
  };
}

const swaggerUiOptions = buildSwaggerUiOptions();

/**
 * Mount Swagger UI dan spesifikasi OpenAPI mentah.
 * Harus dipanggil sebelum handler 404 di app.js.
 */
function setupSwaggerDocs(app) {
  const options = buildSwaggerUiOptions();

  app.get('/api/docs.json', (req, res) => {
    res.status(200).json(swaggerDocument);
  });

  // Pastikan GET /api/docs langsung mengembalikan HTML 200 (tanpa redirect).
  app.get('/api/docs', swaggerUi.setup(swaggerDocument, options));

  // Aset statis Swagger UI (CSS/JS/favicon) dan fallback untuk /api/docs/.
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument, options));
}

module.exports = {
  setupSwaggerDocs,
  buildSwaggerUiOptions,
  swaggerDocument,
  swaggerUiOptions
};
