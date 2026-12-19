const express = require('express');
const http = require('node:http');

const app = require('../src/app');
const { createChatHandler } = require('../src/controllers/chatController');
const { runAgentChat } = require('../src/services/ai/agent');
const { createAiTools } = require('../src/services/ai/tools');
const {
  buildMlRequestPayload,
  checkMlServiceHealth,
  recommendProducts
} = require('../src/services/ml');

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

describe('ML Recommender Client & AI Agent Integration', () => {
  it('normalizes request payload to match FastAPI RecommendRequest schema', () => {
    const payload = buildMlRequestPayload({
      budgetPerPcs: 125000,
      quantity: 30,
      productCategory: 'jaket',
      serviceType: 'produksi',
      materialProvider: 'konveksi',
      useCase: 'komunitas',
      environment: 'hujan_angin',
      priority: 'awet_kokoh',
      topK: 4,
      budgetTolerance: 1.15
    });

    expect(payload).toEqual({
      budget_per_pcs: 125000,
      jumlah_pcs: 30,
      kategori_produk: 'Jaket',
      jenis_item: 'Produksi',
      penyedia_bahan: 'Konveksi',
      use_case: 'komunitas',
      environment: 'hujan_angin',
      priority: 'awet_kokoh',
      top_k: 4,
      budget_tolerance: 1.15
    });
  });

  it('calls FastAPI ML endpoint and enriches recommendations with canonical mapping', async () => {
    let capturedUrl = null;
    let capturedBody = null;

    const mockFetch = async (url, options) => {
      capturedUrl = url;
      capturedBody = JSON.parse(options.body);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          recommendations: [
            {
              rank: 1,
              id_produk: 'PR030',
              nama_item: 'Jaket Hoodie',
              kategori_produk: 'Jaket',
              bahan: 'Fleece',
              estimasi_harga_rp: 123500,
              min_harga_rp: 78000,
              max_harga_rp: 136000,
              supported_jenis: ['Produksi'],
              raw_probability: 0.42,
              match_score: 0.42,
              within_budget: true
            }
          ]
        })
      };
    };

    const result = await recommendProducts(
      {
        budgetPerPcs: 130000,
        quantity: 25,
        productCategory: 'Jaket',
        useCase: 'komunitas',
        environment: 'indoor_ac',
        priority: 'adem_nyaman'
      },
      {
        baseUrl: 'http://127.0.0.1:8000/',
        fetchFn: mockFetch
      }
    );

    expect(capturedUrl).toBe('http://127.0.0.1:8000/api/ml/recommend-products');
    expect(capturedBody.kategori_produk).toBe('Jaket');
    expect(capturedBody.budget_per_pcs).toBe(130000);
    expect(result.source).toBe('ml_recommender');
    expect(result.usedMlModel).toBe(true);
    expect(result.recommendations).toHaveLength(1);
    expect(result.recommendations[0]).toMatchObject({
      rank: 1,
      productCode: 'PR030',
      productName: 'Jaket Hoodie',
      canonicalProductSlug: 'jaket-fleece-hoodie',
      canonicalFabricCode: 'fleece',
      withinBudget: true
    });
  });

  it('falls back to canonical catalog when ML service fails or is unconfigured', async () => {
    const prevUrl = process.env.ML_SERVICE_URL;
    delete process.env.ML_SERVICE_URL;

    try {
      const unconfigured = await recommendProducts({
        budgetPerPcs: 140000,
        quantity: 20,
        productCategory: 'Jaket'
      });
      expect(unconfigured.source).toBe('catalog_fallback');
      expect(unconfigured.usedMlModel).toBe(false);
      expect(unconfigured.recommendations.length).toBeGreaterThan(0);

      const errorFallback = await recommendProducts(
        {
          budgetPerPcs: 100000,
          quantity: 30,
          productCategory: 'Celana'
        },
        {
          baseUrl: 'http://127.0.0.1:8000',
          fetchFn: async () => {
            throw new Error('ECONNREFUSED');
          }
        }
      );
      expect(errorFallback.source).toBe('catalog_fallback');
      expect(errorFallback.usedMlModel).toBe(false);
      expect(errorFallback.fallbackReason).toMatch(/ECONNREFUSED/);
    } finally {
      if (prevUrl !== undefined) process.env.ML_SERVICE_URL = prevUrl;
    }
  });

  it('uses canonical catalog directly for categories outside ML training scope (e.g. Kaos)', async () => {
    let fetchCalled = false;
    const result = await recommendProducts(
      {
        budgetPerPcs: 60000,
        quantity: 50,
        productCategory: 'Kaos',
        priority: 'adem_nyaman'
      },
      {
        baseUrl: 'http://127.0.0.1:8000',
        fetchFn: async () => {
          fetchCalled = true;
          throw new Error('Should not call ML service for Kaos');
        }
      }
    );

    expect(fetchCalled).toBe(false);
    expect(result.source).toBe('catalog_fallback');
    expect(result.usedMlModel).toBe(false);
    expect(result.fallbackReason).toMatch(/Kategori "Kaos"/);
    expect(result.recommendations.length).toBeGreaterThan(0);
    expect(result.recommendations[0].productCode).toMatch(/^PR\d{3}$/);
    expect(['Celana', 'Jaket', 'Kemeja']).toContain(
      result.recommendations[0].category
    );
  });

  it('checks ML service health gracefully', async () => {
    const healthy = await checkMlServiceHealth({
      baseUrl: 'http://127.0.0.1:8000',
      fetchFn: async () => ({
        ok: true,
        json: async () => ({
          status: 'ok',
          model_loaded: true,
          catalog_items: 24,
          classes_count: 24
        })
      })
    });
    expect(healthy).toEqual({
      configured: true,
      ready: true,
      status: 'ok',
      catalogItems: 24,
      classesCount: 24
    });

    const unreachable = await checkMlServiceHealth({
      baseUrl: 'http://127.0.0.1:8000',
      fetchFn: async () => {
        throw new Error('connect ECONNREFUSED');
      }
    });
    expect(unreachable.configured).toBe(true);
    expect(unreachable.ready).toBe(false);
    expect(unreachable.error).toMatch(/ECONNREFUSED/);
  });

  it('exposes recommendKonveksiProducts tool and extracts ML artifacts in runAgentChat', async () => {
    const tools = createAiTools(
      {},
      {
        recommendProducts: async () => ({
          source: 'ml_recommender',
          usedMlModel: true,
          recommendations: [
            {
              rank: 1,
              productCode: 'PR023',
              productName: 'Kemeja Lengan Pendek Drill',
              category: 'Kemeja',
              material: 'Drill',
              estimatedUnitPrice: 114000,
              canonicalProductSlug: 'kemeja-american-drill-pdh',
              canonicalFabricCode: 'american-drill',
              withinBudget: true
            }
          ]
        })
      }
    );

    const toolOutput = await tools.recommendKonveksiProducts.execute({
      budgetPerPcs: 120000,
      quantity: 24,
      productCategory: 'Kemeja'
    });
    expect(toolOutput.usedMlModel).toBe(true);
    expect(toolOutput.recommendations[0].productCode).toBe('PR023');

    const agentResult = await runAgentChat({
      messages: [
        {
          id: 'u1',
          role: 'user',
          parts: [
            {
              type: 'text',
              text: 'Rekomendasi kemeja kantor budget 120rb untuk 24 pcs dong'
            }
          ]
        }
      ],
      deps: {
        generateText: async () => ({
          text: 'Kami merekomendasikan Kemeja Lengan Pendek Drill (PR023) sekitar Rp 114.000/pcs.',
          steps: [
            {
              toolResults: [
                {
                  toolCallId: 'tc-ml-1',
                  toolName: 'recommendKonveksiProducts',
                  input: {
                    budgetPerPcs: 120000,
                    quantity: 24,
                    productCategory: 'Kemeja'
                  },
                  output: toolOutput
                }
              ]
            }
          ]
        })
      }
    });

    expect(agentResult.guardrailRejected).toBe(false);
    expect(agentResult.sources).toContain('ml_recommender');
    expect(agentResult.suggestedFabrics).toContain('american-drill');
    expect(agentResult.recommendations).toEqual(toolOutput);
  });

  it('includes recommendations in POST /api/v1/chat JSON response and ml_recommender in GET /api/v1/health', async () => {
    const testApp = express();
    testApp.use(express.json());
    testApp.post(
      '/api/v1/chat',
      createChatHandler({
        isOpenAIConfigured: () => true,
        saveChatHistory: async () => ({ storage: 'skipped' }),
        runAgentChat: async () => ({
          guardrailRejected: false,
          guardrail: {
            allowed: true,
            category: 'konveksi_inquiry',
            reason: 'Permintaan rekomendasi produk.'
          },
          reply: 'Berikut rekomendasi produk sesuai budget Anda.',
          suggestedFabrics: ['fleece'],
          sources: ['ml_recommender'],
          quote: null,
          order: null,
          recommendations: {
            source: 'ml_recommender',
            usedMlModel: true,
            recommendations: [
              {
                rank: 1,
                productCode: 'PR030',
                productName: 'Jaket Hoodie'
              }
            ]
          },
          memoryState: null,
          toolCalls: []
        })
      })
    );

    const { server: mockServer, baseUrl: mockBaseUrl } =
      await startTestServer(testApp);
    const { server: mainServer, baseUrl: mainBaseUrl } = await startTestServer();
    try {
      const chatRes = await fetch(`${mockBaseUrl}/api/v1/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: 'Rekomendasi jaket budget 130rb 30 pcs',
          stream: false
        })
      });
      expect(chatRes.status).toBe(200);
      const chatJson = await chatRes.json();
      expect(chatJson.data.sources).toContain('ml_recommender');
      expect(chatJson.data.recommendations.usedMlModel).toBe(true);
      expect(chatJson.data.recommendations.recommendations[0].productCode).toBe(
        'PR030'
      );

      const healthRes = await fetch(`${mainBaseUrl}/api/v1/health`);
      expect(healthRes.status).toBe(200);
      const healthJson = await healthRes.json();
      expect(healthJson.services.ml_recommender).toBeDefined();
      expect(typeof healthJson.services.ml_recommender.configured).toBe(
        'boolean'
      );
      expect(typeof healthJson.services.ml_recommender.timeout_ms).toBe(
        'number'
      );
    } finally {
      await new Promise((r) => mockServer.close(r));
      await new Promise((r) => mainServer.close(r));
    }
  });
});
