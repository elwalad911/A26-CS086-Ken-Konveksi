const app = require('../src/app');
const { startTestServer, closeServer } = require('./helpers/server');
const {
  PRODUCTS,
  FABRICS,
  getFabricByCode,
  getProductById,
  filterProductsByCategory
} = require('../src/data/catalog');
const { calculateQuote } = require('../src/services/konveksi/pricingService');
const { createAiTools } = require('../src/services/ai/tools');

const CATEGORY_EXPECTATIONS = {
  kaos: ['kaos-oblong'],
  polo: ['polo-shirt'],
  kemeja: ['kemeja-pdh', 'kemeja-pdl'],
  jaket: ['hoodie', 'jaket-varsity'],
  seragam: ['jersey-printing', 'almamater-wearpack'],
  totebag: ['totebag']
};

describe('Katalog kanonik', () => {
  it('memfilter kategori secara case-insensitive dan tepat', () => {
    for (const [category, expectedSlugs] of Object.entries(
      CATEGORY_EXPECTATIONS
    )) {
      const lower = filterProductsByCategory(PRODUCTS, category).map(
        (product) => product.slug
      );
      const upper = filterProductsByCategory(
        PRODUCTS,
        category.toUpperCase()
      ).map((product) => product.slug);

      expect(lower).toEqual(expectedSlugs);
      expect(upper).toEqual(expectedSlugs);
    }
  });

  it('mendukung slug dan alias lama sebagai filter kategori', () => {
    expect(
      filterProductsByCategory(PRODUCTS, 'kemeja-pdl').map((p) => p.slug)
    ).toEqual(['kemeja-pdl']);
    expect(
      filterProductsByCategory(PRODUCTS, 'kemeja-pdl-instansi-drill').map(
        (p) => p.slug
      )
    ).toEqual(['kemeja-pdl']);
    expect(
      filterProductsByCategory(PRODUCTS, 'outerwear').map((p) => p.slug)
    ).toEqual(['hoodie', 'jaket-varsity']);
    expect(
      filterProductsByCategory(PRODUCTS, 'sportswear').map((p) => p.slug)
    ).toEqual(['jersey-printing']);
  });

  it('setiap bahan kompatibel punya data kain dan harga', () => {
    for (const product of PRODUCTS) {
      expect(product.compatibleFabrics.length).toBeGreaterThan(0);

      for (const fabricCode of product.compatibleFabrics) {
        expect(getFabricByCode(fabricCode)).not.toBeNull();
        expect(typeof product.fabricPrices[fabricCode]).toBe('number');
        expect(product.fabricPrices[fabricCode]).toBeGreaterThan(0);
      }
    }
  });

  it('alias produk lama tetap resolve ke produk kanonik', () => {
    expect(getProductById('kemeja-pdl-instansi-drill')?.slug).toBe(
      'kemeja-pdl'
    );
    expect(getProductById('kaos-distro-combed-24s')?.slug).toBe('kaos-oblong');
  });
});

describe('Parity harga endpoint estimasi vs AI tool', () => {
  let server;
  let baseUrl;

  beforeAll(async () => {
    ({ server, baseUrl } = await startTestServer(app));
  });

  afterAll(async () => {
    await closeServer(server);
  });

  it('endpoint katalog mengembalikan hasil untuk semua kategori', async () => {
    for (const category of Object.keys(CATEGORY_EXPECTATIONS)) {
      const res = await fetch(
        `${baseUrl}/api/v1/products?category=${category}`
      );
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json.status).toBe('success');
      expect(json.data.length).toBeGreaterThan(0);
    }
  });

  for (const quantity of [24, 50, 100]) {
    it(`${quantity} pcs Kemeja PDL American Drill identik di endpoint dan AI tool`, async () => {
      const res = await fetch(`${baseUrl}/api/v1/orders/estimate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: 'Uji Parity',
          organization_name: 'QA',
          product_slug: 'kemeja-pdl',
          fabric_code: 'american-drill',
          quantity
        })
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.status).toBe('success');

      const serviceQuote = calculateQuote({
        productId: 'kemeja-pdl',
        fabricId: 'american-drill',
        quantity
      });

      const tools = createAiTools({});
      const aiResult = await tools.calculateKonveksiQuote.execute({
        productId: 'kemeja-pdl',
        fabricId: 'american-drill',
        quantity
      });
      const { formatted, ...aiQuote } = aiResult;

      expect(json.data.quote).toEqual(serviceQuote);
      expect(aiQuote).toEqual(serviceQuote);
      expect(json.data.estimated_total).toBe(serviceQuote.totalPrice);
      expect(json.data.estimated_min).toBe(serviceQuote.totalPrice);
      expect(json.data.estimated_max).toBe(serviceQuote.totalPrice);
      expect(formatted.totalPrice).toBeDefined();
    });
  }
});

describe('Parity harga 9 produk x 14 bahan (126 kombinasi)', () => {
  let server;
  let baseUrl;

  beforeAll(async () => {
    ({ server, baseUrl } = await startTestServer(app));
  });

  afterAll(async () => {
    await closeServer(server);
  });

  it(
    'POST /orders/estimate, calculateKonveksiQuote, dan calculateQuote identik untuk 126 pasangan',
    async () => {
      const tools = createAiTools({});
      const quantity = 24;

      expect(PRODUCTS).toHaveLength(9);
      expect(FABRICS).toHaveLength(14);

      let checkedCombinations = 0;

      for (const product of PRODUCTS) {
        for (const fabric of FABRICS) {
          const res = await fetch(`${baseUrl}/api/v1/orders/estimate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              customer_name: 'Uji Matriks Parity',
              organization_name: 'QA',
              product_slug: product.slug,
              fabric_code: fabric.code,
              quantity
            })
          });

          expect(res.status).toBe(200);
          const json = await res.json();
          expect(json.status).toBe('success');

          const serviceQuote = calculateQuote({
            productId: product.slug,
            fabricId: fabric.code,
            quantity
          });

          const aiResult = await tools.calculateKonveksiQuote.execute({
            productId: product.slug,
            fabricId: fabric.code,
            quantity
          });
          const { formatted, ...aiQuote } = aiResult;

          expect(json.data.quote).toEqual(serviceQuote);
          expect(aiQuote).toEqual(serviceQuote);
          expect(json.data.estimated_total).toBe(serviceQuote.totalPrice);
          expect(json.data.estimated_min).toBe(serviceQuote.totalPrice);
          expect(json.data.estimated_max).toBe(serviceQuote.totalPrice);
          expect(formatted.totalPrice).toBeDefined();

          const compatible = product.compatibleFabrics.includes(fabric.code);

          if (compatible) {
            expect(serviceQuote.fabricId).toBe(fabric.code);
          } else {
            expect(serviceQuote.fabricId).toBe(product.compatibleFabrics[0]);
            expect(
              serviceQuote.warnings.some((warning) =>
                warning.includes('dialihkan ke bahan rekomendasi')
              )
            ).toBe(true);
          }

          checkedCombinations += 1;
        }
      }

      expect(checkedCombinations).toBe(126);
    },
    120000
  );
});
