// Atur environment sebelum app dimuat agar limiter & readiness memakai
// konfigurasi test yang deterministik.
process.env.NODE_ENV = 'test';
process.env.ENABLE_RATE_LIMIT_IN_TESTS = 'true';
process.env.RATE_LIMIT_MAX = '1000';
process.env.CHAT_RATE_LIMIT_MAX = '2';
process.env.READINESS_TIMEOUT_MS = '500';

const app = require('../src/app');
const { startTestServer, closeServer } = require('./helpers/server');
const {
  resolveAllowedOrigins,
  isOriginAllowed
} = require('../src/config/cors');
const { buildSwaggerUiOptions } = require('../src/docs/swagger');
const { closeDatabase } = require('../src/services/database/postgres');

function clearExternalServices() {
  delete process.env.OPENAI_API_KEY;
  delete process.env.AI_API_KEY;
  delete process.env.DATABASE_URL;
}

describe('Keamanan CORS', () => {
  it('wildcard dibuang saat credentials aktif', () => {
    const origins = resolveAllowedOrigins('*');

    expect(origins).not.toContain('*');
    expect(isOriginAllowed('https://evil.example', origins)).toBe(false);
    expect(isOriginAllowed('http://localhost:5173', origins)).toBe(true);
  });

  it('menggabungkan origin kustom dengan localhost tanpa duplikasi', () => {
    const origins = resolveAllowedOrigins(
      'https://ken.example/, https://ken.example, http://localhost:5173'
    );

    expect(origins.filter((origin) => origin === 'https://ken.example')).toHaveLength(1);
    expect(origins).toContain('http://localhost:5173');
    expect(isOriginAllowed('https://admin-ken-konveksi.netlify.app', origins)).toBe(true);
  });
});

describe('Readiness, CORS, dan rate limit', () => {
  let server;
  let baseUrl;

  beforeAll(async () => {
    clearExternalServices();
    ({ server, baseUrl } = await startTestServer(app));
  });

  afterAll(async () => {
    await closeServer(server);
    await closeDatabase();
    delete process.env.ENABLE_RATE_LIMIT_IN_TESTS;
    delete process.env.RATE_LIMIT_MAX;
    delete process.env.CHAT_RATE_LIMIT_MAX;
    delete process.env.READINESS_TIMEOUT_MS;
  });

  it('GET /api/v1/health/ready mengembalikan 200 pada mode json-fallback', async () => {
    clearExternalServices();

    const res = await fetch(`${baseUrl}/api/v1/health/ready`);
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.status).toBe('success');
    expect(json.checks.database).toEqual({
      configured: false,
      mode: 'json-fallback',
      ready: true
    });
  });

  it('GET /api/v1/health/ready mengembalikan 503 saat database gagal', async () => {
    process.env.DATABASE_URL = 'postgresql://user:pass@127.0.0.1:1/ken';
    process.env.DATABASE_CONNECT_TIMEOUT_MS = '200';

    try {
      const res = await fetch(`${baseUrl}/api/v1/health/ready`);
      expect(res.status).toBe(503);

      const json = await res.json();
      expect(json.status).toBe('error');
      expect(json.checks.database.configured).toBe(true);
      expect(json.checks.database.ready).toBe(false);
    } finally {
      delete process.env.DATABASE_URL;
      delete process.env.DATABASE_CONNECT_TIMEOUT_MS;
      await closeDatabase();
    }
  });

  it('CORS hanya mengirim header untuk origin yang diizinkan', async () => {
    const allowed = await fetch(`${baseUrl}/api/v1/health`, {
      headers: { Origin: 'http://localhost:5173' }
    });
    const blocked = await fetch(`${baseUrl}/api/v1/health`, {
      headers: { Origin: 'https://evil.example' }
    });

    expect(allowed.headers.get('access-control-allow-origin')).toBe(
      'http://localhost:5173'
    );
    expect(blocked.headers.get('access-control-allow-origin')).toBeNull();
  });

  it('POST /api/v1/chat dibatasi setelah 2 request per IP', async () => {
    clearExternalServices();

    for (let index = 0; index < 2; index += 1) {
      const res = await fetch(`${baseUrl}/api/v1/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Pesan rate limit ${index}`,
          session_id: `rate-limit-${index}`,
          stream: false
        })
      });
      expect(res.status).toBe(200);
    }

    const limited = await fetch(`${baseUrl}/api/v1/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Pesan yang harus ditolak',
        session_id: 'rate-limit-3',
        stream: false
      })
    });

    expect(limited.status).toBe(429);
    const json = await limited.json();
    expect(json.status).toBe('error');
    expect(json.message).toMatch(/Batas permintaan chat/);
  });

  it('Swagger UI menonaktifkan tryItOut di production', () => {
    const original = process.env.NODE_ENV;

    process.env.NODE_ENV = 'production';
    expect(buildSwaggerUiOptions().swaggerOptions.tryItOutEnabled).toBe(false);

    process.env.NODE_ENV = 'development';
    expect(buildSwaggerUiOptions().swaggerOptions.tryItOutEnabled).toBe(true);

    process.env.NODE_ENV = original;
  });
});
