process.env.NODE_ENV = 'test';

const { signToken } = require('../src/services/auth/authService');
const app = require('../src/app');
const { startTestServer, closeServer } = require('./helpers/server');

describe('Cloudinary Upload API (POST /api/v1/uploads/image)', () => {
  let server;
  let baseUrl;
  let token;
  let originalFetch;

  const sampleDataUrl =
    'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==';

  beforeAll(async () => {
    process.env.AUTH_SECRET = 'test-auth-secret-upload';
    originalFetch = global.fetch;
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
    global.fetch = originalFetch;
    delete process.env.AUTH_SECRET;
    delete process.env.CLOUDINARY_CLOUD_NAME;
    delete process.env.CLOUDINARY_API_KEY;
    delete process.env.CLOUDINARY_API_SECRET;
    await closeServer(server);
  });

  afterEach(() => {
    global.fetch = originalFetch;
    delete process.env.CLOUDINARY_CLOUD_NAME;
    delete process.env.CLOUDINARY_API_KEY;
    delete process.env.CLOUDINARY_API_SECRET;
  });

  it('menolak upload tanpa autentikasi (401)', async () => {
    const res = await originalFetch(`${baseUrl}/api/v1/uploads/image`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: sampleDataUrl })
    });
    expect(res.status).toBe(401);
  });

  it('mengembalikan 503 bila env Cloudinary belum diisi', async () => {
    const res = await originalFetch(`${baseUrl}/api/v1/uploads/image`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ image: sampleDataUrl })
    });
    expect(res.status).toBe(503);
  });

  it('menolak format data URL bukan gambar (400)', async () => {
    process.env.CLOUDINARY_CLOUD_NAME = 'demo-cloud';
    process.env.CLOUDINARY_API_KEY = '123456';
    process.env.CLOUDINARY_API_SECRET = 'secret';

    const res = await originalFetch(`${baseUrl}/api/v1/uploads/image`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ image: 'data:text/plain;base64,SGVsbG8gd29ybGQ=' })
    });
    expect(res.status).toBe(400);
  });

  it('mengunggah gambar ke Cloudinary dan mengembalikan secure_url (201)', async () => {
    process.env.CLOUDINARY_CLOUD_NAME = 'demo-cloud';
    process.env.CLOUDINARY_API_KEY = '123456';
    process.env.CLOUDINARY_API_SECRET = 'secret';

    global.fetch = jest.fn(async (url, opts) => {
      if (String(url).startsWith('https://api.cloudinary.com/')) {
        return {
          ok: true,
          json: async () => ({
            secure_url: 'https://res.cloudinary.com/demo-cloud/image/upload/v1/ken-konveksi/products/abc.jpg',
            public_id: 'ken-konveksi/products/abc',
            width: 900,
            height: 900,
            format: 'jpg'
          })
        };
      }
      return originalFetch(url, opts);
    });

    const res = await originalFetch(`${baseUrl}/api/v1/uploads/image`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ image: sampleDataUrl })
    });

    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.status).toBe('success');
    expect(json.data.url).toContain('https://res.cloudinary.com/demo-cloud/');
    expect(json.data.public_id).toBe('ken-konveksi/products/abc');
  });
});
