const http = require('node:http');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const app = require('../src/app');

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

async function removeDir(dir) {
  await fs.rm(dir, { recursive: true, force: true });
}

describe('Dokumentasi API', () => {
  let server;
  let baseUrl;

  beforeAll(async () => {
    ({ server, baseUrl } = await startTestServer());
  });

  afterAll(async () => {
    await closeServer(server);
  });

  it('GET /api/docs mengembalikan halaman HTML Swagger UI', async () => {
    const res = await fetch(`${baseUrl}/api/docs`);

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type') || '').toMatch(/text\/html/);

    const html = await res.text();
    expect(html).toMatch(/KEN KONVEKSI API Docs/);
    expect(html).toMatch(/swagger-ui/);
  });

  it('GET /api/docs.json mengembalikan OpenAPI 3 valid untuk semua endpoint', async () => {
    const res = await fetch(`${baseUrl}/api/docs.json`);

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type') || '').toMatch(/application\/json/);

    const spec = await res.json();
    expect(spec.openapi).toMatch(/^3\./);

    const expectedPaths = [
      '/api/v1/health',
      '/api/v1/health/ready',
      '/api/v1/products',
      '/api/v1/products/{slug}',
      '/api/v1/fabrics',
      '/api/v1/orders/estimate',
      '/api/v1/chat'
    ];

    for (const routePath of expectedPaths) {
      expect(spec.paths[routePath]).toBeDefined();
    }

    // Setiap operasi wajib mendokumentasikan minimal response 200.
    for (const [routePath, methods] of Object.entries(spec.paths)) {
      for (const [method, operation] of Object.entries(methods)) {
        if (!operation.responses?.['200']) {
          throw new Error(
            `${method.toUpperCase()} ${routePath} tidak punya response 200`
          );
        }
      }
    }

    // Semua $ref lokal harus dapat di-resolve.
    const refs = [];
    (function collectRefs(node) {
      if (!node || typeof node !== 'object') return;
      for (const [key, value] of Object.entries(node)) {
        if (key === '$ref' && typeof value === 'string') {
          refs.push(value);
        } else {
          collectRefs(value);
        }
      }
    })(spec);

    expect(refs.length).toBeGreaterThan(0);
    for (const ref of refs) {
      expect(ref.startsWith('#/')).toBe(true);
      let current = spec;
      for (const part of ref.slice(2).split('/')) {
        current = current && current[part];
      }
      if (current === undefined) {
        throw new Error(`$ref tidak ditemukan: ${ref}`);
      }
    }
  });

  it('endpoint tidak dikenal tetap mengembalikan 404 JSON', async () => {
    const res = await fetch(`${baseUrl}/api/tidak-ada`);

    expect(res.status).toBe(404);
    const json = await res.json();
    expect(json.status).toBe('error');
    expect(json.message).toMatch(/tidak ditemukan/);
  });
});

describe('Katalog dengan fallback JSON', () => {
  let restoreEnv;

  beforeEach(() => {
    restoreEnv = captureEnv(['DATABASE_URL']);
    delete process.env.DATABASE_URL;
  });

  afterEach(() => {
    restoreEnv();
  });

  it('GET /api/v1/products memfilter kategori secara case-insensitive', async () => {
    const { server, baseUrl } = await startTestServer();
    try {
      const res = await fetch(`${baseUrl}/api/v1/products?category=KEMEJA`);
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json.status).toBe('success');
      expect(Array.isArray(json.data)).toBe(true);
      expect(json.data.length).toBeGreaterThan(0);
      expect(
        json.data.every((product) => product.category.toLowerCase() === 'kemeja')
      ).toBe(true);
    } finally {
      await closeServer(server);
    }
  });

  it('GET /api/v1/products/:slug mengembalikan 404 untuk slug tidak ada', async () => {
    const { server, baseUrl } = await startTestServer();
    try {
      const res = await fetch(`${baseUrl}/api/v1/products/slug-tidak-ada`);
      expect(res.status).toBe(404);

      const json = await res.json();
      expect(json).toEqual({
        status: 'error',
        message: 'Produk tidak ditemukan'
      });
    } finally {
      await closeServer(server);
    }
  });

  it('POST /api/v1/orders/estimate menghitung estimasi dari katalog kanonik', async () => {
    const { server, baseUrl } = await startTestServer();
    try {
      const res = await fetch(`${baseUrl}/api/v1/orders/estimate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: 'Budi Santoso',
          organization_name: 'Komunitas Sepeda Bali',
          product_slug: 'kemeja-pdl-instansi-drill',
          fabric_code: 'american-drill',
          quantity: 24,
          notes: 'Bordir logo di dada kiri.'
        })
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.status).toBe('success');
      expect(json.data.unit_price_estimate).toBe(133750);
      expect(json.data.estimated_total).toBe(3210000);
      expect(json.data.estimated_min).toBe(3210000);
      expect(json.data.estimated_max).toBe(3210000);
      expect(json.data.estimated_work_days).toBe('14-18 hari kerja');
      expect(json.data.quote.discountPercent).toBe(5);
      expect(json.data.quote.discountAmount).toBe(150000);
      expect(json.data.quote.totalPrice).toBe(3210000);
      expect(json.data.quote.dpAmount).toBe(1605000);
      expect(json.data.whatsapp_url.startsWith('https://wa.me/')).toBe(true);
    } finally {
      await closeServer(server);
    }
  });
});

describe('Persistensi chat history', () => {
  let tempDir;
  let historyFile;
  let restoreEnv;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ken-chat-history-'));
    historyFile = path.join(tempDir, 'chat_history.json');

    restoreEnv = captureEnv([
      'OPENAI_API_KEY',
      'AI_API_KEY',
      'DATABASE_URL',
      'CHAT_HISTORY_FILE'
    ]);

    delete process.env.OPENAI_API_KEY;
    delete process.env.AI_API_KEY;
    delete process.env.DATABASE_URL;
    process.env.CHAT_HISTORY_FILE = historyFile;
  });

  afterEach(async () => {
    restoreEnv();
    await removeDir(tempDir);
  });

  it('menyimpan turn fallback ke JSON dengan field yang diwajibkan', async () => {
    const { server, baseUrl } = await startTestServer();
    try {
      const res = await fetch(`${baseUrl}/api/v1/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: 'Rekomendasi bahan kemeja PDL?',
          session_id: 'session-test-001',
          stream: false
        })
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.is_fallback).toBe(true);

      const raw = await fs.readFile(historyFile, 'utf8');
      const entries = JSON.parse(raw);

      expect(entries).toHaveLength(1);
      expect(entries[0].session_id).toBe('session-test-001');
      expect(entries[0].user_message).toBe('Rekomendasi bahan kemeja PDL?');
      expect(entries[0].assistant_reply).toBe(json.data.reply);
      expect(entries[0].sources_used).toEqual(['static_fallback']);
      expect(Number.isNaN(Date.parse(entries[0].timestamp))).toBe(false);
    } finally {
      await closeServer(server);
    }
  });

  it('menambahkan turn baru tanpa menimpa riwayat sebelumnya', async () => {
    const { server, baseUrl } = await startTestServer();
    try {
      for (const [index, sessionId] of ['session-a', 'session-b'].entries()) {
        const res = await fetch(`${baseUrl}/api/v1/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: `Pertanyaan ke-${index + 1}`,
            session_id: sessionId,
            stream: false
          })
        });
        expect(res.status).toBe(200);
      }

      const raw = await fs.readFile(historyFile, 'utf8');
      const entries = JSON.parse(raw);

      expect(entries).toHaveLength(2);
      expect(entries.map((entry) => entry.session_id)).toEqual([
        'session-a',
        'session-b'
      ]);
      expect(entries[0].user_message).toBe('Pertanyaan ke-1');
      expect(entries[1].user_message).toBe('Pertanyaan ke-2');
    } finally {
      await closeServer(server);
    }
  });
});
