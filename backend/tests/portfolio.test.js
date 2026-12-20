process.env.NODE_ENV = 'test';

const portfolioRepository = require('../src/services/database/portfolioRepository');
const {
  validateImageBuffer,
  MAX_IMAGE_BYTES
} = require('../src/services/storage/supabaseStorageService');
const { signToken } = require('../src/services/auth/authService');
const app = require('../src/app');
const { startTestServer, closeServer } = require('./helpers/server');

const ORIGINAL_DATABASE_URL = process.env.DATABASE_URL;
delete process.env.DATABASE_URL;

const JPEG_BUFFER = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01
]);
const PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00
]);

const SAMPLE_ITEM = {
  id: 1,
  title: 'Kemeja PDH Komunitas',
  slug: 'kemeja-pdh-komunitas',
  category: 'Kemeja',
  client_name: 'Komunitas Sepeda Bali',
  description: 'Kemeja PDH bahan American drill.',
  quantity_pcs: 60,
  material_name: 'American drill',
  image_url: 'https://example.supabase.co/storage/v1/object/public/portfolio-images/portfolio/a.jpg',
  is_published: true,
  sort_order: 0,
  created_at: '2026-12-20T00:00:00.000Z',
  updated_at: '2026-12-20T00:00:00.000Z'
};

function captureEnv(keys) {
  const snapshot = {};
  for (const key of keys) snapshot[key] = process.env[key];
  return () => {
    for (const key of keys) {
      if (snapshot[key] === undefined) delete process.env[key];
      else process.env[key] = snapshot[key];
    }
  };
}

describe('Portofolio API (/api/v1/portfolio & /api/v1/admin/portfolio)', () => {
  let server;
  let baseUrl;
  let token;
  let restoreEnv;
  let originalFetch;

  beforeAll(async () => {
    process.env.AUTH_SECRET = 'test-auth-secret-portfolio';
    token = signToken(
      {
        sub: 1,
        email: 'admin@kenkonveksi.test',
        name: 'Admin Test',
        role: 'admin'
      },
      3600
    );
    originalFetch = global.fetch;
    ({ server, baseUrl } = await startTestServer(app));
  });

  beforeEach(() => {
    delete process.env.DATABASE_URL;
    restoreEnv = captureEnv([
      'SUPABASE_URL',
      'SUPABASE_SERVICE_ROLE_KEY',
      'SUPABASE_STORAGE_PORTFOLIO_BUCKET'
    ]);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    global.fetch = originalFetch;
    restoreEnv();
  });

  afterAll(async () => {
    await closeServer(server);
    delete process.env.AUTH_SECRET;
    if (ORIGINAL_DATABASE_URL === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = ORIGINAL_DATABASE_URL;
  });

  it('GET /portfolio publik hanya membaca item tayang dan mendukung ?category=', async () => {
    const spy = jest
      .spyOn(portfolioRepository, 'listPortfolioItems')
      .mockResolvedValue([SAMPLE_ITEM]);

    const res = await originalFetch(
      `${baseUrl}/api/v1/portfolio?category=Kemeja`
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe('success');
    expect(json.data).toHaveLength(1);
    expect(json.data[0].title).toBe('Kemeja PDH Komunitas');
    expect(spy).toHaveBeenCalledWith({
      includeDrafts: false,
      category: 'Kemeja'
    });
  });

  it('GET /admin/portfolio menolak tanpa autentikasi (401)', async () => {
    const res = await originalFetch(`${baseUrl}/api/v1/admin/portfolio`);
    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json.status).toBe('error');
  });

  it('GET /admin/portfolio menampilkan tayang dan draft untuk admin', async () => {
    const spy = jest
      .spyOn(portfolioRepository, 'listPortfolioItems')
      .mockResolvedValue([
        SAMPLE_ITEM,
        { ...SAMPLE_ITEM, id: 2, title: 'Draft', is_published: false }
      ]);

    const res = await originalFetch(`${baseUrl}/api/v1/admin/portfolio`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data).toHaveLength(2);
    expect(spy).toHaveBeenCalledWith({
      includeDrafts: true,
      category: undefined
    });
  });

  it('CRUD admin: create, update, delete memakai amplop response standar', async () => {
    const createSpy = jest
      .spyOn(portfolioRepository, 'createPortfolioItem')
      .mockImplementation(async (payload) => ({
        ...SAMPLE_ITEM,
        ...payload,
        id: 2
      }));
    const updateSpy = jest
      .spyOn(portfolioRepository, 'updatePortfolioItem')
      .mockResolvedValue({ ...SAMPLE_ITEM, is_published: false });
    const deleteSpy = jest
      .spyOn(portfolioRepository, 'deletePortfolioItem')
      .mockResolvedValue({
        id: 1,
        title: SAMPLE_ITEM.title,
        slug: SAMPLE_ITEM.slug
      });

    const createRes = await originalFetch(
      `${baseUrl}/api/v1/admin/portfolio`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title: 'Kemeja PDH Komunitas',
          slug: 'kemeja-pdh-komunitas',
          category: 'Kemeja',
          quantity_pcs: 60
        })
      }
    );
    expect(createRes.status).toBe(201);
    const created = await createRes.json();
    expect(created.status).toBe('success');
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Kemeja PDH Komunitas',
        slug: 'kemeja-pdh-komunitas',
        category: 'Kemeja',
        is_published: true
      })
    );

    const updateRes = await originalFetch(
      `${baseUrl}/api/v1/admin/portfolio/1`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ is_published: false })
      }
    );
    expect(updateRes.status).toBe(200);
    const updated = await updateRes.json();
    expect(updated.data.is_published).toBe(false);
    expect(updateSpy).toHaveBeenCalledWith('1', { is_published: false });

    const deleteRes = await originalFetch(
      `${baseUrl}/api/v1/admin/portfolio/1`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      }
    );
    expect(deleteRes.status).toBe(200);
    const deleted = await deleteRes.json();
    expect(deleted.status).toBe('success');
    expect(deleted.data.id).toBe(1);
    expect(deleteSpy).toHaveBeenCalledWith('1');
  });

  it('create menolak input tanpa judul/kategori (400) dan update/delete 404 bila tidak ada', async () => {
    const invalidRes = await originalFetch(
      `${baseUrl}/api/v1/admin/portfolio`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ category: 'Kemeja' })
      }
    );
    expect(invalidRes.status).toBe(400);

    jest
      .spyOn(portfolioRepository, 'updatePortfolioItem')
      .mockResolvedValue(null);
    jest
      .spyOn(portfolioRepository, 'deletePortfolioItem')
      .mockResolvedValue(null);

    const updateRes = await originalFetch(
      `${baseUrl}/api/v1/admin/portfolio/999`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ title: 'Tidak Ada' })
      }
    );
    expect(updateRes.status).toBe(404);

    const deleteRes = await originalFetch(
      `${baseUrl}/api/v1/admin/portfolio/999`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      }
    );
    expect(deleteRes.status).toBe(404);
  });

  it('upload menolak tanpa autentikasi (401)', async () => {
    const res = await originalFetch(
      `${baseUrl}/api/v1/admin/portfolio/upload`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'image/jpeg' },
        body: JPEG_BUFFER
      }
    );
    expect(res.status).toBe(401);
  });

  it('upload mengembalikan 503 bila env Supabase Storage belum diisi', async () => {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    const res = await originalFetch(
      `${baseUrl}/api/v1/admin/portfolio/upload`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'image/jpeg',
          Authorization: `Bearer ${token}`
        },
        body: JPEG_BUFFER
      }
    );
    expect(res.status).toBe(503);
    const json = await res.json();
    expect(json.status).toBe('error');
    expect(json.message).toMatch(/Supabase Storage belum dikonfigurasi/);
  });

  it('upload menolak Content-Type bukan gambar dan magic bytes tidak cocok (400)', async () => {
    const notImageRes = await originalFetch(
      `${baseUrl}/api/v1/admin/portfolio/upload`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain',
          Authorization: `Bearer ${token}`
        },
        body: 'bukan gambar'
      }
    );
    expect(notImageRes.status).toBe(400);

    process.env.SUPABASE_URL = 'https://demo.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-test';

    const fakeRes = await originalFetch(
      `${baseUrl}/api/v1/admin/portfolio/upload`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'image/jpeg',
          Authorization: `Bearer ${token}`
        },
        body: Buffer.from('bukan-jpeg')
      }
    );
    expect(fakeRes.status).toBe(400);

    const mismatchRes = await originalFetch(
      `${baseUrl}/api/v1/admin/portfolio/upload`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'image/png',
          Authorization: `Bearer ${token}`
        },
        body: JPEG_BUFFER
      }
    );
    expect(mismatchRes.status).toBe(400);

    expect(() =>
      validateImageBuffer(Buffer.alloc(MAX_IMAGE_BYTES + 1), 'image/jpeg')
    ).toThrow(/maksimal 5 MB/);
    expect(() => validateImageBuffer(PNG_BUFFER, 'image/png')).not.toThrow();
  });

  it('upload sukses ke Supabase Storage dengan x-upsert dan mengembalikan image_url + path', async () => {
    process.env.SUPABASE_URL = 'https://demo.supabase.co/';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-test';
    process.env.SUPABASE_STORAGE_PORTFOLIO_BUCKET = 'portfolio-images';

    const fetchMock = jest.fn(async (url, options) => {
      if (String(url).includes('/storage/v1/object/')) {
        return { ok: true, status: 200 };
      }
      return originalFetch(url, options);
    });
    global.fetch = fetchMock;

    const res = await originalFetch(
      `${baseUrl}/api/v1/admin/portfolio/upload`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'image/jpeg',
          Authorization: `Bearer ${token}`
        },
        body: JPEG_BUFFER
      }
    );

    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.status).toBe('success');
    expect(json.data.image_url).toMatch(
      /^https:\/\/demo\.supabase\.co\/storage\/v1\/object\/public\/portfolio-images\/portfolio\/.+\.jpg$/
    );
    expect(json.data.path).toMatch(/^portfolio\/.+\.jpg$/);

    const storageCall = fetchMock.mock.calls.find(([url]) =>
      String(url).includes('/storage/v1/object/')
    );
    expect(storageCall).toBeDefined();
    const [url, options] = storageCall;
    expect(url).toBe(
      `https://demo.supabase.co/storage/v1/object/portfolio-images/${json.data.path}`
    );
    expect(options.method).toBe('POST');
    expect(options.headers['Content-Type']).toBe('image/jpeg');
    expect(options.headers['x-upsert']).toBe('true');
    expect(options.headers.Authorization).toMatch(/^Bearer /);
    expect(options.body).toEqual(JPEG_BUFFER);
  });

  it('upload mengembalikan 502 bila Supabase Storage menolak unggahan', async () => {
    process.env.SUPABASE_URL = 'https://demo.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-test';

    global.fetch = jest.fn(async (url, options) => {
      if (String(url).includes('/storage/v1/object/')) {
        return {
          ok: false,
          status: 500,
          text: async () => 'storage error'
        };
      }
      return originalFetch(url, options);
    });

    const res = await originalFetch(
      `${baseUrl}/api/v1/admin/portfolio/upload`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'image/jpeg',
          Authorization: `Bearer ${token}`
        },
        body: JPEG_BUFFER
      }
    );
    expect(res.status).toBe(502);
  });
});
