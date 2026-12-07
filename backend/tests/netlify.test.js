const app = require('../src/app');
const {
  normalizeEventPath,
  resolveClientIp,
  configureNetlifyRuntimeEnv,
  createNetlifyHandler
} = require('../src/netlify');

describe('Netlify serverless adapter', () => {
  describe('normalizeEventPath', () => {
    it('membiarkan path /api/* tetap utuh', () => {
      expect(normalizeEventPath('/api/v1/health')).toBe('/api/v1/health');
      expect(normalizeEventPath('/api/docs.json')).toBe('/api/docs.json');
    });

    it('menormalisasi prefix /.netlify/functions/api ke /api/*', () => {
      expect(normalizeEventPath('/.netlify/functions/api/v1/products')).toBe(
        '/api/v1/products'
      );
      expect(normalizeEventPath('/.netlify/functions/api/docs')).toBe(
        '/api/docs'
      );
      expect(
        normalizeEventPath('/.netlify/functions/api/api/v1/health')
      ).toBe('/api/v1/health');
    });

    it('mengarahkan root function ke health check', () => {
      expect(normalizeEventPath('/.netlify/functions/api')).toBe(
        '/api/v1/health'
      );
      expect(normalizeEventPath('/.netlify/functions/api/')).toBe(
        '/api/v1/health'
      );
      expect(normalizeEventPath('')).toBe('/api/v1/health');
    });
  });

  describe('resolveClientIp', () => {
    it('memprioritaskan header x-nf-client-connection-ip lalu x-forwarded-for', () => {
      expect(
        resolveClientIp({
          'x-nf-client-connection-ip': '203.0.113.10',
          'x-forwarded-for': '198.51.100.2, 10.0.0.1'
        })
      ).toBe('203.0.113.10');

      expect(
        resolveClientIp({
          'x-forwarded-for': '198.51.100.2, 10.0.0.1'
        })
      ).toBe('198.51.100.2');

      expect(resolveClientIp({})).toBe('127.0.0.1');
    });
  });

  describe('configureNetlifyRuntimeEnv', () => {
    it('menggabungkan origin Netlify URL dan DEPLOY_PRIME_URL ke FRONTEND_URL', () => {
      const env = {
        FRONTEND_URL: 'https://custom.example.com',
        URL: 'https://ken-konveksi.netlify.app',
        DEPLOY_PRIME_URL: 'https://deploy-preview-1--ken-konveksi.netlify.app'
      };

      configureNetlifyRuntimeEnv(env);

      expect(env.FRONTEND_URL).toBe(
        'https://custom.example.com,https://ken-konveksi.netlify.app,https://deploy-preview-1--ken-konveksi.netlify.app'
      );
    });

    it('menghindari duplikat origin di FRONTEND_URL', () => {
      const env = {
        FRONTEND_URL: 'https://ken-konveksi.netlify.app',
        URL: 'https://ken-konveksi.netlify.app'
      };

      configureNetlifyRuntimeEnv(env);

      expect(env.FRONTEND_URL).toBe('https://ken-konveksi.netlify.app');
    });
  });

  describe('createNetlifyHandler', () => {
    const netlifyHandler = createNetlifyHandler(app);

    it('melayani GET /api/v1/health melalui event Netlify', async () => {
      const res = await netlifyHandler(
        {
          httpMethod: 'GET',
          path: '/api/v1/health',
          headers: {}
        },
        {}
      );

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.status).toBe('success');
    });

    it('melayani GET /.netlify/functions/api/v1/products setelah normalisasi path', async () => {
      const res = await netlifyHandler(
        {
          httpMethod: 'GET',
          path: '/.netlify/functions/api/v1/products',
          headers: {}
        },
        {}
      );

      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.status).toBe('success');
      expect(Array.isArray(body.data)).toBe(true);
      expect(body.data.length).toBeGreaterThan(0);
    });

    it('melayani GET /api/docs.json', async () => {
      const res = await netlifyHandler(
        {
          httpMethod: 'GET',
          path: '/api/docs.json',
          headers: {}
        },
        {}
      );

      expect(res.statusCode).toBe(200);
      const spec = JSON.parse(res.body);
      expect(spec.openapi).toMatch(/^3\./);
    });
  });
});
