process.env.NODE_ENV = 'test';

const postgres = require('../src/services/database/postgres');
const { signToken } = require('../src/services/auth/authService');
const app = require('../src/app');
const { startTestServer, closeServer } = require('./helpers/server');

describe('Admin Order Notes CRUD API (/api/v1/orders)', () => {
  let server;
  let baseUrl;
  let token;

  const sampleRow = {
    id: 1,
    order_code: 'KEN-0001',
    customer_name: 'Budi Santoso',
    organization_name: 'BEM Teknik',
    phone: '081234567890',
    product_slug: 'kemeja-cotton-poplin-lengan-pendek',
    product_name: 'Lengan Pendek – Cotton Poplin',
    fabric_code: 'cotton-poplin',
    fabric_name: 'Cotton Poplin',
    qty: 24,
    sizes: 'M:10, L:10, XL:4',
    note: 'Bordir logo dada kiri',
    total: 2640000,
    dp: 1320000,
    quote_source: 'server',
    formatted_message: 'Halo Ken Konveksi',
    status: 'menunggu',
    history: [{ status: 'menunggu', at: '2026-12-19T00:00:00.000Z' }],
    created_at: new Date('2026-12-19T00:00:00.000Z'),
    updated_at: new Date('2026-12-19T00:00:00.000Z')
  };

  const validPayload = {
    customer_name: 'Budi Santoso',
    organization_name: 'BEM Teknik',
    phone: '081234567890',
    product_slug: 'kemeja-cotton-poplin-lengan-pendek',
    product_name: 'Lengan Pendek – Cotton Poplin',
    fabric_code: 'cotton-poplin',
    fabric_name: 'Cotton Poplin',
    qty: 24,
    sizes: 'M:10, L:10, XL:4',
    note: 'Bordir logo dada kiri',
    total: 2640000,
    dp: 1320000,
    quote_source: 'server'
  };

  beforeAll(async () => {
    process.env.AUTH_SECRET = 'test-auth-secret-orders';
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

  it('menolak semua endpoint CRUD tanpa autentikasi (401)', async () => {
    expect((await fetch(`${baseUrl}/api/v1/orders`)).status).toBe(401);
    expect(
      (
        await fetch(`${baseUrl}/api/v1/orders`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(validPayload)
        })
      ).status
    ).toBe(401);
    expect((await fetch(`${baseUrl}/api/v1/orders/1`)).status).toBe(401);
    expect(
      (
        await fetch(`${baseUrl}/api/v1/orders/1`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ note: 'Revisi' })
        })
      ).status
    ).toBe(401);
    expect(
      (await fetch(`${baseUrl}/api/v1/orders/1`, { method: 'DELETE' })).status
    ).toBe(401);
  });

  it('menolak payload create tidak valid (400)', async () => {
    const res = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ customer_name: 'A', qty: 0 })
    });
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.status).toBe('error');
    expect(Array.isArray(json.errors)).toBe(true);
  });

  it('berhasil mengambil daftar pesanan (200)', async () => {
    jest.spyOn(postgres, 'query').mockResolvedValueOnce({ rows: [sampleRow] });

    const res = await fetch(`${baseUrl}/api/v1/orders`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe('success');
    expect(json.data).toHaveLength(1);
    expect(json.data[0].order_code).toBe('KEN-0001');
  });

  it('berhasil membuat catatan pesanan baru (201)', async () => {
    jest
      .spyOn(postgres, 'query')
      .mockResolvedValueOnce({ rows: [{ next_num: 1 }] })
      .mockResolvedValueOnce({ rows: [sampleRow] });

    const res = await fetch(`${baseUrl}/api/v1/orders`, {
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
    expect(json.data.order_code).toBe('KEN-0001');
  });

  it('berhasil memperbarui catatan dan status pesanan (200)', async () => {
    const updatedRow = {
      ...sampleRow,
      status: 'diproses',
      note: 'Revisi warna Navy',
      history: [
        ...sampleRow.history,
        { status: 'diproses', at: '2026-12-19T01:00:00.000Z' }
      ]
    };
    jest
      .spyOn(postgres, 'query')
      .mockResolvedValueOnce({ rows: [sampleRow] })
      .mockResolvedValueOnce({ rows: [updatedRow] });

    const res = await fetch(`${baseUrl}/api/v1/orders/1`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ status: 'diproses', note: 'Revisi warna Navy' })
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.status).toBe('diproses');
    expect(json.data.note).toBe('Revisi warna Navy');
    expect(json.data.history).toHaveLength(2);
  });

  it('mengembalikan 404 saat pesanan tidak ditemukan', async () => {
    jest.spyOn(postgres, 'query').mockResolvedValue({ rows: [] });

    expect(
      (
        await fetch(`${baseUrl}/api/v1/orders/999`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ).status
    ).toBe(404);
    expect(
      (
        await fetch(`${baseUrl}/api/v1/orders/999`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ note: 'Test' })
        })
      ).status
    ).toBe(404);
    expect(
      (
        await fetch(`${baseUrl}/api/v1/orders/999`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` }
        })
      ).status
    ).toBe(404);
  });

  it('berhasil menghapus catatan pesanan (200)', async () => {
    jest
      .spyOn(postgres, 'query')
      .mockResolvedValueOnce({ rows: [sampleRow] })
      .mockResolvedValueOnce({
        rows: [{ id: 1, order_code: 'KEN-0001', customer_name: 'Budi Santoso' }]
      });

    const res = await fetch(`${baseUrl}/api/v1/orders/1`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.order_code).toBe('KEN-0001');
  });
});
