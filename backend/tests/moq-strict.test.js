const http = require('node:http');

const app = require('../src/app');

// Helper: jalankan app di port acak (pola sama seperti api.test.js).
function startTestServer(expressApp = app) {
  return new Promise((resolve) => {
    const server = http.createServer(expressApp);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${addr.port}`
      });
    });
  });
}

function closeServer(server) {
  return new Promise((resolve) => server.close(resolve));
}

function captureEnv(keys) {
  const snapshot = {};
  for (const key of keys) {
    snapshot[key] = process.env[key];
  }
  return () => {
    for (const key of keys) {
      if (snapshot[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = snapshot[key];
      }
    }
  };
}

// Payload valid untuk kaos-oblong (MOQ = 12 pcs).
function estimatePayload(quantity) {
  return {
    customer_name: 'QA MOQ',
    product_slug: 'kaos-oblong',
    fabric_code: 'combed-30s',
    quantity
  };
}

async function postEstimate(baseUrl, body) {
  const res = await fetch(`${baseUrl}/api/v1/orders/estimate`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });
  const json = await res.json();
  return { status: res.status, json };
}

describe('STRICT_MOQ flag pada POST /api/v1/orders/estimate', () => {
  let server;
  let baseUrl;
  let restoreEnv;

  beforeAll(async () => {
    ({ server, baseUrl } = await startTestServer());
  });

  afterAll(async () => {
    await closeServer(server);
  });

  beforeEach(() => {
    restoreEnv = captureEnv(['STRICT_MOQ']);
  });

  afterEach(() => {
    restoreEnv();
  });

  it('STRICT_MOQ=false: qty < 12 tetap 200 dan menyertakan warning MOQ', async () => {
    process.env.STRICT_MOQ = 'false';

    const { status, json } = await postEstimate(baseUrl, estimatePayload(5));

    expect(status).toBe(200);
    expect(json.status).toBe('success');
    const warnings = json.data.quote.warnings || [];
    expect(
      warnings.some((w) => w.toLowerCase().includes('minimal order'))
    ).toBe(true);
  });

  it('STRICT_MOQ=true: qty < 12 ditolak 400 dengan pesan MOQ eksplisit', async () => {
    process.env.STRICT_MOQ = 'true';

    const { status, json } = await postEstimate(baseUrl, estimatePayload(5));

    expect(status).toBe(400);
    expect(json.status).toBe('error');
    expect(Array.isArray(json.errors)).toBe(true);
    expect(
      json.errors.some((e) =>
        e.includes('Minimal order (MOQ) untuk produk ini adalah 12 pcs')
      )
    ).toBe(true);
  });

  it('qty tepat 12 diterima 200 pada kedua mode', async () => {
    process.env.STRICT_MOQ = 'false';
    const off = await postEstimate(baseUrl, estimatePayload(12));
    expect(off.status).toBe(200);

    process.env.STRICT_MOQ = 'true';
    const on = await postEstimate(baseUrl, estimatePayload(12));
    expect(on.status).toBe(200);
  });

  it('qty tidak valid (0, negatif, string) ditolak 400 pada kedua mode', async () => {
    const invalidQuantities = [0, -5, 'banyak'];

    for (const mode of ['false', 'true']) {
      process.env.STRICT_MOQ = mode;
      for (const quantity of invalidQuantities) {
        const { status, json } = await postEstimate(
          baseUrl,
          estimatePayload(quantity)
        );
        expect(status).toBe(400);
        expect(json.status).toBe('error');
      }
    }
  });
});
