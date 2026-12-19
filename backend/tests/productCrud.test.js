process.env.NODE_ENV = 'test';

const postgres = require('../src/services/database/postgres');
const { signToken } = require('../src/services/auth/authService');
const app = require('../src/app');
const { startTestServer, closeServer } = require('./helpers/server');

function createMockClient({
  categoryId = 1,
  materials = [
    { id: 10, code: 'cotton-poplin', name: 'Cotton Poplin' },
    { id: 11, code: 'twill', name: 'Twill' }
  ],
  existingProduct = null,
  duplicateSlug = false
} = {}) {
  const queries = [];
  const productRow = {
    id: 99,
    slug: 'kemeja-test-crud',
    name: 'Kemeja Test CRUD',
    category: 'kemeja',
    description: 'Produk hasil tes CRUD',
    min_order: 12,
    is_featured: false,
    supports_long_sleeve: true,
    long_sleeve_surcharge: 10000,
    supports_zipper: false,
    estimated_days_min: 7,
    estimated_days_max: 14,
    default_print_method: 'polos',
    highlights: ['Jahitan rapi'],
    aliases: [],
    image_url: 'https://example.com/kemeja.jpg',
    base_price: 100000
  };

  return {
    queries,
    release: jest.fn(),
    query: jest.fn(async (sql, params) => {
      queries.push({ sql, params });
      if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') {
        return { rows: [] };
      }
      if (sql.includes('FROM public.categories')) {
        return { rows: categoryId ? [{ id: categoryId }] : [] };
      }
      if (sql.includes('FROM public.materials')) {
        const codes = params?.[0] || [];
        return {
          rows: materials.filter((m) => codes.includes(m.code))
        };
      }
      if (sql.includes('INSERT INTO public.products')) {
        if (duplicateSlug) {
          throw Object.assign(new Error('duplicate key value'), { code: '23505' });
        }
        return { rows: [{ id: 99 }] };
      }
      if (sql.includes('SELECT * FROM public.products')) {
        return { rows: existingProduct ? [existingProduct] : [] };
      }
      if (sql.includes('FROM public.products p') && sql.includes('WHERE p.id = $1')) {
        return { rows: [{ ...productRow, id: params?.[0] ?? 99 }] };
      }
      if (sql.includes('FROM public.product_materials pm')) {
        return {
          rows: [
            {
              product_id: 99,
              is_default: true,
              material_id: 10,
              code: 'cotton-poplin',
              name: 'Cotton Combed 30s',
              unit_price: 100000
            }
          ]
        };
      }
      if (sql.includes('DELETE FROM public.products')) {
        return {
          rows: existingProduct
            ? [{ id: existingProduct.id, slug: existingProduct.slug, name: existingProduct.name }]
            : []
        };
      }
      return { rows: [] };
    })
  };
}

describe('Admin Product CRUD API (/api/v1/products)', () => {
  let server;
  let baseUrl;
  let token;

  const validPayload = {
    name: 'Kemeja Test CRUD',
    slug: 'kemeja-test-crud',
    category: 'kemeja',
    description: 'Produk hasil tes CRUD',
    compatible_fabrics: ['cotton-poplin'],
    fabric_prices: { 'cotton-poplin': 100000 },
    default_print_method: 'polos',
    min_order: 12,
    estimated_days_min: 7,
    estimated_days_max: 14,
    highlights: ['Jahitan rapi'],
    supports_long_sleeve: true,
    long_sleeve_surcharge: 10000,
    supports_zipper: false,
    is_featured: false,
    image_url: 'https://example.com/kemeja.jpg'
  };

  beforeAll(async () => {
    process.env.AUTH_SECRET = 'test-auth-secret-crud';
    token = signToken(
      {
        sub: 1,
        email: 'admin@kenkonveksi.test',
        name: 'Admin Test',
        role: 'admin'
      },
      3600
    );
    ({ server, baseUrl } = await startTestServer(app));
  });

  afterAll(async () => {
    delete process.env.AUTH_SECRET;
    await closeServer(server);
  });

  beforeEach(() => {
    jest.spyOn(postgres, 'isDatabaseConfigured').mockReturnValue(true);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('menolak POST, PUT, DELETE tanpa autentikasi (401)', async () => {
    const postRes = await fetch(`${baseUrl}/api/v1/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validPayload)
    });
    expect(postRes.status).toBe(401);

    const putRes = await fetch(`${baseUrl}/api/v1/products/99`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Baru' })
    });
    expect(putRes.status).toBe(401);

    const delRes = await fetch(`${baseUrl}/api/v1/products/99`, {
      method: 'DELETE'
    });
    expect(delRes.status).toBe(401);
  });

  it('menolak payload tidak valid (400)', async () => {
    const res = await fetch(`${baseUrl}/api/v1/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        ...validPayload,
        slug: 'INVALID SLUG!',
        estimated_days_min: 14,
        estimated_days_max: 7
      })
    });
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.status).toBe('error');
    expect(Array.isArray(json.errors)).toBe(true);
  });

  it('berhasil membuat produk baru (201) dengan transaksi DB', async () => {
    const mockClient = createMockClient();
    jest.spyOn(postgres, 'getPool').mockReturnValue({
      connect: jest.fn().mockResolvedValue(mockClient)
    });

    const res = await fetch(`${baseUrl}/api/v1/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(validPayload)
    });

    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.status).toBe('success');
    expect(json.data.slug).toBe('kemeja-test-crud');
    expect(mockClient.queries.some((q) => q.sql === 'COMMIT')).toBe(true);
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });

  it('mengembalikan 409 saat slug duplikat', async () => {
    const mockClient = createMockClient({ duplicateSlug: true });
    jest.spyOn(postgres, 'getPool').mockReturnValue({
      connect: jest.fn().mockResolvedValue(mockClient)
    });

    const res = await fetch(`${baseUrl}/api/v1/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(validPayload)
    });

    expect(res.status).toBe(409);
    expect(mockClient.queries.some((q) => q.sql === 'ROLLBACK')).toBe(true);
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });

  it('berhasil memperbarui produk yang ada (200)', async () => {
    const mockClient = createMockClient({
      existingProduct: {
        id: 99,
        slug: 'kemeja-test-crud',
        name: 'Kemeja Lama',
        estimated_days_min: 7,
        estimated_days_max: 14
      }
    });
    jest.spyOn(postgres, 'getPool').mockReturnValue({
      connect: jest.fn().mockResolvedValue(mockClient)
    });

    const res = await fetch(`${baseUrl}/api/v1/products/99`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        name: 'Kemeja Test CRUD',
        compatible_fabrics: ['cotton-poplin'],
        fabric_prices: { 'cotton-poplin': 110000 }
      })
    });

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe('success');
    expect(mockClient.queries.some((q) => q.sql === 'COMMIT')).toBe(true);
  });

  it('mengembalikan 404 saat update atau delete produk tidak ada', async () => {
    const mockClient = createMockClient({ existingProduct: null });
    jest.spyOn(postgres, 'getPool').mockReturnValue({
      connect: jest.fn().mockResolvedValue(mockClient)
    });

    const putRes = await fetch(`${baseUrl}/api/v1/products/9999`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ name: 'Baru' })
    });
    expect(putRes.status).toBe(404);

    const delRes = await fetch(`${baseUrl}/api/v1/products/9999`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(delRes.status).toBe(404);
  });

  it('berhasil menghapus produk yang ada (200)', async () => {
    const mockClient = createMockClient({
      existingProduct: { id: 99, slug: 'kemeja-test-crud', name: 'Kemeja Test CRUD' }
    });
    jest.spyOn(postgres, 'getPool').mockReturnValue({
      connect: jest.fn().mockResolvedValue(mockClient)
    });

    const res = await fetch(`${baseUrl}/api/v1/products/99`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe('success');
    expect(json.data.id).toBe(99);
    expect(mockClient.queries.some((q) => q.sql === 'COMMIT')).toBe(true);
  });
});
