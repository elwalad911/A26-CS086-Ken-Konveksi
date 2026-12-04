const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('./openapi.json');

const swaggerUiOptions = {
  customSiteTitle: 'KEN KONVEKSI API Docs',
  customCss: '.swagger-ui .topbar { display: none }',
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true,
    docExpansion: 'list',
    filter: true,
    tryItOutEnabled: true
  }
};

/**
 * Mount Swagger UI dan spesifikasi OpenAPI mentah.
 * Harus dipanggil sebelum handler 404 di app.js.
 */
function setupSwaggerDocs(app) {
  app.get('/api/docs.json', (req, res) => {
    res.status(200).json(swaggerDocument);
  });

  // Pastikan GET /api/docs langsung mengembalikan HTML 200 (tanpa redirect).
  app.get('/api/docs', swaggerUi.setup(swaggerDocument, swaggerUiOptions));

  // Aset statis Swagger UI (CSS/JS/favicon) dan fallback untuk /api/docs/.
  app.use(
    '/api/docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerDocument, swaggerUiOptions)
  );
}

module.exports = {
  setupSwaggerDocs,
  swaggerDocument,
  swaggerUiOptions
};
