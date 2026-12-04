const router = require('../src/routes/apiRoutes');
const spec = require('../src/docs/openapi.json');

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
