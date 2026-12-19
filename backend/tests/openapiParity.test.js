const router = require('../src/routes/apiRoutes');
const spec = require('../src/docs/openapi.json');
const { getProductById, getFabricByCode } = require('../src/data/catalog');
const { calculateQuote } = require('../src/services/konveksi/pricingService');

function toOpenApiPath(routerPath) {
  return `/api/v1${routerPath}`.replace(/:([A-Za-z0-9_]+)/g, '{$1}');
}

function collectRouterOperations() {
  const operations = [];

  for (const layer of router.stack) {
    if (!layer.route) continue;

    for (const method of Object.keys(layer.route.methods)) {
      operations.push({
        method: method.toUpperCase(),
        path: toOpenApiPath(layer.route.path)
      });
    }
  }

  return operations;
}

describe('Parity route Express vs OpenAPI', () => {
  const operations = collectRouterOperations();

  it('setiap route /api/v1 punya operasi di openapi.json', () => {
    expect(operations.length).toBeGreaterThan(0);

    for (const operation of operations) {
      const documented =
        spec.paths[operation.path]?.[operation.method.toLowerCase()];
      expect(documented).toBeDefined();
    }
  });

  it('setiap path /api/v1 di openapi.json punya route Express', () => {
    const documentedPaths = Object.keys(spec.paths).filter((path) =>
      path.startsWith('/api/v1')
    );

    for (const path of documentedPaths) {
      expect(operations.some((operation) => operation.path === path)).toBe(
        true
      );
    }
  });

  it('mendokumentasikan readiness check', () => {
    const readiness = spec.paths['/api/v1/health/ready']?.get;

    expect(readiness).toBeDefined();
    expect(readiness.responses['200']).toBeDefined();
    expect(readiness.responses['503']).toBeDefined();
  });
});

describe('Konsistensi contoh OpenAPI dengan katalog kanonik', () => {
  it('contoh produk hanya memakai slug kanonik', () => {
    const listExample =
      spec.paths['/api/v1/products'].get.responses['200'].content[
        'application/json'
      ].example;
    const detailExample =
      spec.paths['/api/v1/products/{slug}'].get.responses['200'].content[
        'application/json'
      ].example;

    expect(listExample.data.length).toBeGreaterThan(0);

    for (const item of listExample.data) {
      expect(getProductById(item.slug)).not.toBeNull();
    }

    expect(getProductById(detailExample.data.slug)).not.toBeNull();
  });

  it('contoh fabric hanya memakai kode kanonik', () => {
    const example =
      spec.paths['/api/v1/fabrics'].get.responses['200'].content[
        'application/json'
      ].example;

    expect(example.data.length).toBeGreaterThan(0);

    for (const item of example.data) {
      expect(getFabricByCode(item.code)).not.toBeNull();
    }
  });

  it('contoh estimasi konsisten dengan pricingService', () => {
    const operation = spec.paths['/api/v1/orders/estimate'].post;
    const request =
      operation.requestBody.content['application/json'].example;
    const response =
      operation.responses['200'].content['application/json'].example;

    expect(getProductById(request.product_slug)).not.toBeNull();
    expect(getFabricByCode(request.fabric_code)).not.toBeNull();

    const quote = calculateQuote({
      productId: request.product_slug,
      fabricId: request.fabric_code,
      quantity: request.quantity
    });

    expect(response.data.quote).toEqual(quote);
    expect(response.data.unit_price_estimate).toBe(quote.averageUnitPrice);
    expect(response.data.unit_base_price).toBe(quote.unitBasePrice);
    expect(response.data.estimated_total).toBe(quote.totalPrice);
    expect(response.data.estimated_min).toBe(quote.totalPriceMin);
    expect(response.data.estimated_max).toBe(quote.totalPriceMax);
    expect(response.data.estimated_work_days).toBe(
      `${quote.estimatedDaysMin}-${quote.estimatedDaysMax} hari kerja`
    );
  });
});
