const http = require('node:http');
const express = require('express');

const app = require('../src/app');
const { createChatHandler } = require('../src/controllers/chatController');
const {
  createChatHistoryRepository
} = require('../src/services/database/chatHistoryRepository');
const postgres = require('../src/services/database/postgres');
const catalogRepository = require('../src/services/database/catalogRepository');
const { DISCOUNT_TIERS } = require('../src/data/catalog');
const { calculateQuote } = require('../src/services/konveksi/pricingService');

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

    // Setiap operasi wajib mendokumentasikan minimal response sukses (200/201).
    for (const [routePath, methods] of Object.entries(spec.paths)) {
      for (const [method, operation] of Object.entries(methods)) {
        if (!operation.responses?.['200'] && !operation.responses?.['201']) {
          throw new Error(
            `${method.toUpperCase()} ${routePath} tidak punya response sukses (200/201)`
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
          product_slug: 'kemeja-cotton-poplin-lengan-pendek',
          fabric_code: 'cotton-poplin',
          quantity: 24,
          notes: 'Bordir logo di dada kiri.'
        })
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.status).toBe('success');
      expect(json.data.unit_price_estimate).toBe(110000);
      expect(json.data.unit_base_price_min).toBe(100000);
      expect(json.data.unit_base_price_max).toBe(110000);
      expect(json.data.estimated_total).toBe(2640000);
      expect(json.data.estimated_min).toBe(2400000);
      expect(json.data.estimated_max).toBe(2640000);
      expect(json.data.estimated_work_days).toBe('14-21 hari kerja');
      expect(json.data.pricing_status).toBe('terkunci');
      expect(json.data.quote.discountPercent).toBe(0);
      expect(json.data.quote.discountAmount).toBe(0);
      expect(json.data.quote.totalPrice).toBe(2640000);
      expect(json.data.quote.dpAmount).toBe(1320000);
      expect(json.data.whatsapp_url.startsWith('https://wa.me/')).toBe(true);
    } finally {
      await closeServer(server);
    }
  });
});

describe('Persistensi chat (chat_sessions + chat_messages)', () => {
  let restoreEnv;

  beforeEach(() => {
    restoreEnv = captureEnv(['OPENAI_API_KEY', 'AI_API_KEY', 'DATABASE_URL']);
    delete process.env.OPENAI_API_KEY;
    delete process.env.AI_API_KEY;
    delete process.env.DATABASE_URL;
  });

  afterEach(() => {
    restoreEnv();
  });

  function createInMemoryChatDb(options = {}) {
    const sessions = new Map();
    const messages = [];
    const state = {
      commits: 0,
      rollbacks: 0,
      releases: 0,
      failOnAssistantInsert: Boolean(options.failOnAssistantInsert)
    };
    let nextSessionId = 1;
    let nextMessageId = 1;

    function normalizeSql(sql) {
      return String(sql).replace(/\s+/g, ' ').trim();
    }

    const client = {
      query: async (sql, params = []) => {
        const normalized = normalizeSql(sql);

        if (normalized === 'BEGIN') return { rows: [] };
        if (normalized === 'COMMIT') {
          state.commits += 1;
          return { rows: [] };
        }
        if (normalized === 'ROLLBACK') {
          state.rollbacks += 1;
          return { rows: [] };
        }

        if (normalized.includes('INSERT INTO public.chat_sessions')) {
          const [externalId, timestamp] = params;
          let session = sessions.get(externalId);

          if (!session) {
            session = {
              id: `session-uuid-${nextSessionId++}`,
              external_id: externalId,
              last_activity: timestamp
            };
            sessions.set(externalId, session);
          } else {
            session.last_activity = timestamp;
          }

          return { rows: [{ id: session.id }] };
        }

        if (normalized.includes('INSERT INTO public.chat_messages')) {
          const isUserMessage = normalized.includes("'user'");

          if (!isUserMessage && state.failOnAssistantInsert) {
            throw new Error('assistant insert failed');
          }

          if (isUserMessage) {
            const [sessionId, content, timestamp] = params;
            const message = {
              id: nextMessageId++,
              session_id: sessionId,
              role: 'user',
              content,
              sources_used: [],
              response_status: 'success',
              reply_to_message_id: null,
              created_at: timestamp
            };
            messages.push(message);
            return { rows: [{ id: message.id }] };
          }

          const [
            sessionId,
            content,
            sourcesJson,
            responseStatus,
            replyToMessageId,
            timestamp
          ] = params;
          const message = {
            id: nextMessageId++,
            session_id: sessionId,
            role: 'assistant',
            content,
            sources_used: JSON.parse(sourcesJson),
            response_status: responseStatus,
            reply_to_message_id: replyToMessageId,
            created_at: timestamp
          };
          messages.push(message);
          return { rows: [{ id: message.id }] };
        }

        throw new Error(`Unexpected SQL: ${normalized}`);
      },
      release: () => {
        state.releases += 1;
      }
    };

    return {
      sessions,
      messages,
      state,
      pool: { connect: async () => client },
      query: async (sql, params = []) => {
        const normalized = normalizeSql(sql);

        if (normalized.includes('FROM public.chat_messages a')) {
          const [sessionFilter, limit] = params;
          const sessionsById = new Map(
            [...sessions.values()].map((session) => [session.id, session])
          );
          const messagesById = new Map(
            messages.map((message) => [message.id, message])
          );

          const assistantMessages = messages
            .filter((message) => message.role === 'assistant')
            .filter((message) => {
              if (!sessionFilter) return true;
              return (
                sessionsById.get(message.session_id)?.external_id ===
                sessionFilter
              );
            })
            .sort(
              (left, right) =>
                new Date(right.created_at) - new Date(left.created_at) ||
                right.id - left.id
            )
            .slice(0, limit);

          return {
            rows: assistantMessages.map((message) => {
              const session = sessionsById.get(message.session_id);
              const userMessage = messagesById.get(
                message.reply_to_message_id
              );

              return {
                session_id: session?.external_id,
                user_message: userMessage?.content,
                assistant_reply: message.content,
                sources_used: message.sources_used,
                timestamp: message.created_at
              };
            })
          };
        }

        throw new Error(`Unexpected SQL: ${normalized}`);
      }
    };
  }

  function createRepository(db) {
    return createChatHistoryRepository({
      isDatabaseConfigured: () => true,
      getPool: () => db.pool,
      query: db.query,
      shouldSkipPersistence: () => false
    });
  }

  it('menyimpan turn fallback ke chat_sessions + chat_messages dalam satu transaksi', async () => {
    const db = createInMemoryChatDb();
    const repo = createRepository(db);

    const testApp = express();
    testApp.use(express.json());
    testApp.post(
      '/api/v1/chat',
      createChatHandler({ saveChatHistory: repo.saveChatHistory })
    );

    const { server, baseUrl } = await startTestServer(testApp);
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

      expect(db.sessions.size).toBe(1);
      expect(db.sessions.get('session-test-001')).toBeDefined();
      expect(db.messages).toHaveLength(2);

      const [userMessage, assistantMessage] = db.messages;
      expect(userMessage.role).toBe('user');
      expect(userMessage.content).toBe('Rekomendasi bahan kemeja PDL?');
      expect(assistantMessage.role).toBe('assistant');
      expect(assistantMessage.content).toBe(json.data.reply);
      expect(assistantMessage.reply_to_message_id).toBe(userMessage.id);
      expect(assistantMessage.sources_used).toEqual(['static_fallback']);
      expect(assistantMessage.response_status).toBe('success');
      expect(Number.isNaN(Date.parse(userMessage.created_at))).toBe(false);

      expect(db.state.commits).toBe(1);
      expect(db.state.rollbacks).toBe(0);
      expect(db.state.releases).toBe(1);
    } finally {
      await closeServer(server);
    }
  });

  it('menambahkan turn baru dan mendukung listChatHistory per session_id', async () => {
    const db = createInMemoryChatDb();
    const repo = createRepository(db);

    const testApp = express();
    testApp.use(express.json());
    testApp.post(
      '/api/v1/chat',
      createChatHandler({ saveChatHistory: repo.saveChatHistory })
    );

    const { server, baseUrl } = await startTestServer(testApp);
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

      expect(db.messages).toHaveLength(4);

      const sessionA = await repo.listChatHistory({ session_id: 'session-a' });
      expect(sessionA).toHaveLength(1);
      expect(sessionA[0].session_id).toBe('session-a');
      expect(sessionA[0].user_message).toBe('Pertanyaan ke-1');
      expect(sessionA[0].sources_used).toEqual(['static_fallback']);

      const all = await repo.listChatHistory();
      expect(all.map((entry) => entry.session_id)).toEqual([
        'session-b',
        'session-a'
      ]);
    } finally {
      await closeServer(server);
    }
  });

  it('menerima session_id non-UUID sebagai external_id text dan menormalisasi response_status', async () => {
    const db = createInMemoryChatDb();
    const repo = createRepository(db);

    const saved = await repo.saveChatHistory({
      session_id: '  session-non-uuid-123  ',
      user_message: 'Halo',
      assistant_reply: 'Hai',
      sources_used: ['kb'],
      response_status: 'STATUS-ANEH'
    });

    expect(saved.storage).toBe('postgresql');
    expect(saved.session_id).toBe('session-non-uuid-123');
    expect(saved.response_status).toBe('success');
    expect(db.sessions.has('session-non-uuid-123')).toBe(true);
    expect(db.messages[1].response_status).toBe('success');
  });

  it('membuat UUID baru bila session_id kosong atau blank', async () => {
    const db = createInMemoryChatDb();
    const repo = createRepository(db);

    const saved = await repo.saveChatHistory({
      session_id: '   ',
      user_message: 'Halo',
      assistant_reply: 'Hai'
    });

    expect(saved.session_id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    );
    expect(db.sessions.has(saved.session_id)).toBe(true);
  });

  it('melewati INSERT bila pesan user atau assistant blank', async () => {
    const db = createInMemoryChatDb();
    const repo = createRepository(db);

    const saved = await repo.saveChatHistory({
      session_id: 'blank-session',
      user_message: '   ',
      assistant_reply: 'Hai'
    });

    expect(saved.storage).toBe('skipped');
    expect(db.messages).toHaveLength(0);
    expect(db.sessions.size).toBe(0);
    expect(db.state.releases).toBe(0);
  });

  it('melakukan ROLLBACK dan release client saat INSERT gagal', async () => {
    const errorSpy = jest
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    const db = createInMemoryChatDb({ failOnAssistantInsert: true });
    const repo = createRepository(db);

    try {
      const saved = await repo.saveChatHistory({
        session_id: 'rollback-session',
        user_message: 'Halo',
        assistant_reply: 'Hai'
      });

      expect(saved.storage).toBe('failed');
      expect(db.state.rollbacks).toBe(1);
      expect(db.state.commits).toBe(0);
      expect(db.state.releases).toBe(1);
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('melewati persistensi bila DATABASE_URL belum dikonfigurasi', async () => {
    const repo = createChatHistoryRepository({
      isDatabaseConfigured: () => false,
      shouldSkipPersistence: () => false
    });

    const saved = await repo.saveChatHistory({
      session_id: 'no-db',
      user_message: 'Halo',
      assistant_reply: 'Hai'
    });

    expect(saved.storage).toBe('skipped');
    await expect(repo.listChatHistory()).resolves.toEqual([]);
  });
});

describe('catalogRepository — 6 tabel katalog live', () => {
  const PRODUCT_ROWS = [
    {
      id: '17',
      product_code: 'PR017',
      slug: 'kemeja-cotton-poplin-lengan-pendek',
      name: 'Lengan Pendek – Cotton Poplin',
      category: 'kemeja',
      category_name: 'Kemeja',
      model: 'Lengan Pendek',
      drive_file_id: 'drive-pr017',
      description: 'Kemeja lengan pendek bahan cotton poplin.',
      min_order: '12',
      is_featured: false,
      supports_long_sleeve: false,
      long_sleeve_surcharge: '0',
      supports_zipper: false,
      estimated_days_min: '14',
      estimated_days_max: '21',
      default_print_method: 'polos',
      highlights: ['Kerah rapi'],
      aliases: ['pr017'],
      image_url: '',
      base_price: '100000.00'
    }
  ];

  const RELATION_ROWS = [
    {
      product_id: '17',
      is_default: true,
      material_id: '2',
      code: 'cotton-poplin',
      name: 'Cotton Poplin',
      unit_price: '100000.00'
    },
    {
      product_id: '17',
      is_default: false,
      material_id: '3',
      code: 'twill',
      name: 'Twill',
      unit_price: '135000.00'
    }
  ];

  const MATERIAL_ROWS = [
    {
      id: '2',
      code: 'cotton-poplin',
      name: 'Cotton Poplin',
      category_suitability: ['kemeja'],
      thickness: 'Sedang',
      characteristics: 'Adem',
      gsm: '200 gsm',
      best_for: 'Kemeja'
    },
    {
      id: '3',
      code: 'twill',
      name: 'Twill',
      category_suitability: ['celana', 'jaket'],
      thickness: 'Tebal',
      characteristics: 'Kuat',
      gsm: '250 gsm',
      best_for: 'Celana'
    }
  ];

  beforeEach(() => {
    jest.spyOn(postgres, 'isDatabaseConfigured').mockReturnValue(true);
    jest.spyOn(postgres, 'query').mockImplementation(async (sql, params = []) => {
      const normalized = String(sql).replace(/\s+/g, ' ');

      if (normalized.includes('FROM public.product_materials pm')) {
        return { rows: RELATION_ROWS };
      }
      if (normalized.includes('COUNT(*)::int AS count FROM public.products')) {
        return { rows: [{ count: 1 }] };
      }
      if (normalized.includes('COUNT(*)::int AS count FROM public.materials')) {
        return { rows: [{ count: 1 }] };
      }
      if (normalized.includes('FROM public.products p')) {
        if (normalized.includes('p.slug = $1')) {
          const slug = String(params[0] || '')
            .trim()
            .toLowerCase();
          return {
            rows: PRODUCT_ROWS.filter(
              (row) => row.slug === slug || row.aliases.includes(slug)
            )
          };
        }
        return { rows: PRODUCT_ROWS };
      }
      if (normalized.includes('FROM public.materials')) {
        if (normalized.includes('code = lower(btrim($1))')) {
          const code = String(params[0] || '')
            .trim()
            .toLowerCase();
          return {
            rows: MATERIAL_ROWS.filter((row) => row.code === code)
          };
        }
        return { rows: MATERIAL_ROWS };
      }

      throw new Error(`Unexpected SQL: ${normalized}`);
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('memetakan produk DS, relasi bahan default-first, dan cast bigint/numeric ke Number', async () => {
    const products = await catalogRepository.getProducts('KEMEJA');

    expect(products).toHaveLength(1);
    const [product] = products;
    expect(product.id).toBe(17);
    expect(typeof product.id).toBe('number');
    expect(product.product_code).toBe('PR017');
    expect(product.model).toBe('Lengan Pendek');
    expect(product.drive_file_id).toBe('drive-pr017');
    expect(product.base_price).toBe(100000);
    expect(product.min_order).toBe(12);
    expect(product.moq).toBe(12);
    expect(product.long_sleeve_surcharge).toBe(0);
    expect(product.estimated_days_min).toBe(14);
    expect(product.estimated_days_max).toBe(21);
    expect(product.category).toBe('kemeja');
    expect(product.category_name).toBe('Kemeja');
    expect(product.image_url).toBe('');
    expect(product.compatible_fabrics).toEqual(['cotton-poplin', 'twill']);
    expect(product.recommended_fabrics).toEqual(['Cotton Poplin', 'Twill']);
    expect(product.fabric_prices).toEqual({
      'cotton-poplin': 100000,
      twill: 135000
    });
    expect(product.is_featured).toBe(false);
    expect(product.highlights).toEqual(['Kerah rapi']);
    expect(product.pricing_status).toBe('terkunci');
    expect(product.pricing_options).toHaveLength(2);

    const sqls = postgres.query.mock.calls.map(([sql]) => sql);
    const productSql = sqls.find((sql) => sql.includes('pi.image_url'));
    expect(productSql).toContain('p.product_code');
    expect(productSql).toContain('p.model');
    expect(productSql).toContain('p.drive_file_id');
    expect(productSql).toContain('p.is_active = true');
    expect(productSql).toContain('c.is_active = true');
    expect(productSql).toContain('pi.permission_approved = true');
    expect(productSql).toContain('ORDER BY pi.sort_order ASC, pi.id ASC');
    expect(productSql).toContain('SELECT MIN(pr.min_unit_price)');
    expect(productSql).toContain('pr.owner_approved = true');
    expect(productSql).toContain('pr.valid_from <= CURRENT_DATE');
    expect(productSql).toContain('pr.valid_until >= CURRENT_DATE');
    expect(productSql).toContain("NOT ILIKE '%placehold.co%'");

    const relationSql = sqls.find((sql) =>
      sql.includes('FROM public.product_materials pm')
    );
    expect(relationSql).toContain('pm.is_default DESC, m.id ASC');
    expect(relationSql).toContain('pr.material_id IS NULL');
  });

  it('mendukung lookup produk via kode/slug DS dan null bila tidak cocok', async () => {
    const byCode = await catalogRepository.getProducts('PR017');
    expect(byCode.map((product) => product.slug)).toEqual([
      'kemeja-cotton-poplin-lengan-pendek'
    ]);

    const detail = await catalogRepository.getProductBySlug('PR017');
    expect(detail.slug).toBe('kemeja-cotton-poplin-lengan-pendek');
    expect(detail.product_code).toBe('PR017');
    expect(detail.fabric_prices['cotton-poplin']).toBe(100000);

    const missing = await catalogRepository.getProductBySlug(
      'slug-tidak-ada'
    );
    expect(missing).toBeNull();
  });

  it('membaca materials dengan price_modifier 0 dan null bila code tidak cocok', async () => {
    const fabrics = await catalogRepository.getFabrics();

    expect(fabrics).toHaveLength(2);
    expect(fabrics[0].id).toBe(2);
    expect(typeof fabrics[0].id).toBe('number');
    expect(fabrics[0].code).toBe('cotton-poplin');
    expect(fabrics[0].price_modifier).toBe(0);
    expect(fabrics[0].best_for).toBe('Kemeja');
    expect(fabrics[0].gsm).toBe('200 gsm');

    const fabric = await catalogRepository.getFabricByCode('COTTON-POPLIN');
    expect(fabric.code).toBe('cotton-poplin');
    expect(fabric.price_modifier).toBe(0);

    const missing = await catalogRepository.getFabricByCode('tidak-ada');
    expect(missing).toBeNull();
  });

  it('getPricingTiers mengembalikan DISCOUNT_TIERS kanonik tanpa query DB', async () => {
    const tiers = await catalogRepository.getPricingTiers();
    expect(tiers).toEqual(DISCOUNT_TIERS);
    expect(postgres.query).not.toHaveBeenCalled();
  });

  it('calculateQuote memakai fabricPricesOverride bila diberikan', () => {
    const quote = calculateQuote({
      productId: 'kemeja-cotton-poplin-lengan-pendek',
      fabricId: 'cotton-poplin',
      quantity: 24,
      fabricPricesOverride: { 'cotton-poplin': 150000 }
    });

    expect(quote.unitBasePrice).toBe(150000);
    expect(quote.unitBasePriceMin).toBe(150000);
    expect(quote.unitBasePriceMax).toBe(150000);
    expect(quote.subtotalBase).toBe(3600000);
  });

  it('POST /orders/estimate mempertahankan rentang tarif DS untuk produk kanonik', async () => {
    const { server, baseUrl } = await startTestServer(app);

    try {
      const res = await fetch(`${baseUrl}/api/v1/orders/estimate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: 'Uji Repo DS',
          organization_name: 'QA',
          product_slug: 'kemeja-cotton-poplin-lengan-pendek',
          fabric_code: 'cotton-poplin',
          quantity: 24
        })
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.data.quote.unitBasePriceMin).toBe(100000);
      expect(json.data.quote.unitBasePriceMax).toBe(110000);
      expect(json.data.quote.unitBasePrice).toBe(110000);
      expect(json.data.quote.fabricId).toBe('cotton-poplin');
      expect(json.data.estimated_min).toBe(2400000);
      expect(json.data.estimated_max).toBe(2640000);
      expect(json.data.estimated_total).toBe(2640000);
    } finally {
      await closeServer(server);
    }
  });
});
