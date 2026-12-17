process.env.NODE_ENV = 'test';

const postgres = require('../src/services/database/postgres');
const schema = require('../src/services/database/schema');
const {
  hashPassword,
  verifyToken
} = require('../src/services/auth/authService');
const { INITIAL_ADMIN, seedAdmin } = require('../scripts/seedAdmin');
const app = require('../src/app');
const { startTestServer, closeServer } = require('./helpers/server');

describe('POST /api/v1/auth/login, /logout & seedAdmin', () => {
  let server;
  let baseUrl;
  const seededUser = {
    id: 1,
    email: INITIAL_ADMIN.email,
    name: INITIAL_ADMIN.name,
    role: INITIAL_ADMIN.role,
    password_hash: hashPassword(INITIAL_ADMIN.password)
  };

  beforeAll(async () => {
    ({ server, baseUrl } = await startTestServer(app));
  });

  afterAll(async () => {
    await closeServer(server);
  });

  beforeEach(() => {
    process.env.AUTH_SECRET = 'test-auth-secret';
    jest.spyOn(postgres, 'isDatabaseConfigured').mockReturnValue(true);
    jest.spyOn(schema, 'ensureDatabaseSchema').mockResolvedValue(true);
    jest.spyOn(postgres, 'query').mockImplementation(async (sql, params) => {
      if (sql.includes('FROM users')) {
        const email = String(params?.[0] || '').toLowerCase();
        return {
          rows: email === seededUser.email ? [seededUser] : []
        };
      }
      if (sql.includes('INSERT INTO users')) {
        return {
          rows: [{ id: 1, email: params[0], name: params[2], role: params[3] }]
        };
      }
      return { rows: [] };
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    delete process.env.AUTH_SECRET;
  });

  it('seedAdmin melakukan insert user dengan password ter-hash (ON CONFLICT DO NOTHING)', async () => {
    const created = await seedAdmin();

    expect(created).toEqual({
      id: 1,
      email: INITIAL_ADMIN.email,
      name: INITIAL_ADMIN.name,
      role: INITIAL_ADMIN.role
    });
    expect(postgres.query).toHaveBeenCalledWith(
      expect.stringContaining('ON CONFLICT (email) DO NOTHING'),
      expect.arrayContaining([INITIAL_ADMIN.email])
    );
  });

  it('mengembalikan 200, set-cookie persisten, dan token valid saat kredensial benar', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: INITIAL_ADMIN.email,
        password: INITIAL_ADMIN.password
      })
    });

    expect(res.status).toBe(200);
    const setCookie = res.headers.get('set-cookie') || '';
    expect(setCookie).toContain('ken_dashboard_token=');
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('Max-Age=604800');

    const json = await res.json();
    expect(json.status).toBe('success');
    expect(json.data.user).toEqual({
      id: 1,
      email: INITIAL_ADMIN.email,
      name: INITIAL_ADMIN.name,
      role: INITIAL_ADMIN.role
    });

    const decoded = verifyToken(json.data.token);
    expect(decoded).not.toBeNull();
    expect(decoded.email).toBe(INITIAL_ADMIN.email);
    expect(decoded.role).toBe('admin');
  });

  it('POST /api/v1/auth/logout menghapus cookie sesi', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: 'POST'
    });

    expect(res.status).toBe(200);
    const setCookie = res.headers.get('set-cookie') || '';
    expect(setCookie).toContain('ken_dashboard_token=;');
  });

  it('mengembalikan 401 saat kata sandi salah', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: INITIAL_ADMIN.email,
        password: 'wrong-password'
      })
    });

    expect(res.status).toBe(401);
  });

  it('mengembalikan 400 saat input tidak valid', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'bukan-email',
        password: '123'
      })
    });

    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.errors.length).toBeGreaterThanOrEqual(2);
  });

  it('mengembalikan 503 saat database belum dikonfigurasi', async () => {
    postgres.isDatabaseConfigured.mockReturnValue(false);

    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: INITIAL_ADMIN.email,
        password: INITIAL_ADMIN.password
      })
    });

    expect(res.status).toBe(503);
  });
});
