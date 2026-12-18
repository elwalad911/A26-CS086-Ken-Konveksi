process.env.NODE_ENV = 'test';
process.env.SEED_ADMIN_EMAIL = 'admin-test@kenkonveksi.test';
process.env.SEED_ADMIN_PASSWORD = 'test-password-123';

const postgres = require('../src/services/database/postgres');
const {
  hashPassword,
  signToken,
  verifyToken
} = require('../src/services/auth/authService');
const {
  resolveInitialAdmin,
  seedAdmin
} = require('../scripts/seedAdmin');
const app = require('../src/app');
const { startTestServer, closeServer } = require('./helpers/server');

const seededAdmin = resolveInitialAdmin();

describe('POST /api/v1/auth/login, /logout, /me & seedAdmin', () => {
  let server;
  let baseUrl;
  const seededUser = {
    id: 1,
    email: seededAdmin.email,
    name: seededAdmin.name,
    role: seededAdmin.role,
    is_active: true,
    password_hash: hashPassword(seededAdmin.password)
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
    jest.spyOn(postgres, 'query').mockImplementation(async (sql, params) => {
      if (sql.includes('FROM public.users')) {
        const email = String(params?.[0] || '')
          .trim()
          .toLowerCase();
        return {
          rows: email === seededUser.email ? [seededUser] : []
        };
      }
      if (sql.includes('INSERT INTO public.users')) {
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

  it('resolveInitialAdmin menolak SEED_ADMIN_EMAIL/PASSWORD yang kosong', () => {
    expect(() => resolveInitialAdmin({})).toThrow(/SEED_ADMIN_EMAIL/);
    expect(() =>
      resolveInitialAdmin({ SEED_ADMIN_EMAIL: 'admin@example.test' })
    ).toThrow(/SEED_ADMIN_PASSWORD/);
  });

  it('seedAdmin melakukan insert user dengan password ter-hash (ON CONFLICT DO NOTHING)', async () => {
    const created = await seedAdmin();

    expect(created).toEqual({
      id: 1,
      email: seededAdmin.email,
      name: seededAdmin.name,
      role: seededAdmin.role
    });
    expect(postgres.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO public.users'),
      expect.arrayContaining([seededAdmin.email])
    );
    expect(postgres.query).toHaveBeenCalledWith(
      expect.stringContaining('ON CONFLICT (email) DO NOTHING'),
      expect.arrayContaining([seededAdmin.email])
    );
  });

  it('mengembalikan 200, set-cookie persisten, dan token valid saat kredensial benar', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: seededAdmin.email,
        password: seededAdmin.password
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
      email: seededAdmin.email,
      name: seededAdmin.name,
      role: seededAdmin.role
    });

    const decoded = verifyToken(json.data.token);
    expect(decoded).not.toBeNull();
    expect(decoded.email).toBe(seededAdmin.email);
    expect(decoded.role).toBe('admin');
    expect(decoded.name).toBe(seededAdmin.name);
  });

  it('POST /api/v1/auth/logout menghapus cookie sesi', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: 'POST'
    });

    expect(res.status).toBe(200);
    const setCookie = res.headers.get('set-cookie') || '';
    expect(setCookie).toContain('ken_dashboard_token=;');
  });

  it('GET /api/v1/auth/me mengembalikan 401 tanpa token atau token tidak valid', async () => {
    const tanpaToken = await fetch(`${baseUrl}/api/v1/auth/me`);
    expect(tanpaToken.status).toBe(401);
    const jsonTanpaToken = await tanpaToken.json();
    expect(jsonTanpaToken.status).toBe('error');

    const tokenTidakValid = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Authorization: 'Bearer token.tidak.valid' }
    });
    expect(tokenTidakValid.status).toBe(401);
  });

  it('GET /api/v1/auth/me mengembalikan 200 dengan token valid via cookie maupun Bearer', async () => {
    const token = signToken(
      {
        sub: String(seededUser.id),
        email: seededUser.email,
        name: seededUser.name,
        role: seededUser.role
      },
      3600
    );

    const viaCookie = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Cookie: `ken_dashboard_token=${token}` }
    });
    expect(viaCookie.status).toBe(200);
    const cookieJson = await viaCookie.json();
    expect(cookieJson.status).toBe('success');
    expect(cookieJson.data.user).toEqual({
      id: seededUser.id,
      email: seededUser.email,
      name: seededUser.name,
      role: seededUser.role
    });

    const viaBearer = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(viaBearer.status).toBe(200);
    const bearerJson = await viaBearer.json();
    expect(bearerJson.data.user.email).toBe(seededUser.email);
  });

  it('mengembalikan 401 saat kata sandi salah', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: seededAdmin.email,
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
        email: seededAdmin.email,
        password: seededAdmin.password
      })
    });

    expect(res.status).toBe(503);
  });

  it('menerima email huruf besar dan spasi di sekitar alamat', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: `  ${seededAdmin.email.toUpperCase()}  `,
        password: seededAdmin.password
      })
    });

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.user.email).toBe(seededAdmin.email);
    expect(postgres.query).toHaveBeenCalledWith(
      expect.stringContaining('FROM public.users'),
      expect.any(Array)
    );
  });

  it('menolak user dengan is_active = false memakai 401 generik', async () => {
    postgres.query.mockImplementation(async (sql) => {
      if (sql.includes('FROM public.users')) {
        return { rows: [{ ...seededUser, is_active: false }] };
      }
      return { rows: [] };
    });

    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: seededAdmin.email,
        password: seededAdmin.password
      })
    });

    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json.message).toMatch(/Email atau kata sandi salah/);
  });

  it('meng-cast id bigint (string dari pg) menjadi Number', async () => {
    postgres.query.mockImplementation(async (sql) => {
      if (sql.includes('FROM public.users')) {
        return { rows: [{ ...seededUser, id: '42' }] };
      }
      return { rows: [] };
    });

    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: seededAdmin.email,
        password: seededAdmin.password
      })
    });

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.user.id).toBe(42);
    expect(typeof json.data.user.id).toBe('number');
  });

  it('mengembalikan 503 ramah saat query database gagal tanpa membocorkan hash', async () => {
    postgres.query.mockRejectedValueOnce(
      Object.assign(new Error('connection refused'), {
        code: 'ECONNREFUSED'
      })
    );

    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: seededAdmin.email,
        password: seededAdmin.password
      })
    });

    expect(res.status).toBe(503);
    const raw = await res.text();
    expect(raw).not.toMatch(/password_hash|password/i);
    expect(JSON.parse(raw).message).toMatch(/tidak dapat dijangkau/);
  });
});
