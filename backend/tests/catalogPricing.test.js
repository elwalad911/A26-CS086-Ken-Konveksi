const app = require('../src/app');
const { startTestServer, closeServer } = require('./helpers/server');
const {
  CATEGORIES,
  MATERIALS,
  PRODUCTS,
  FABRICS,
  PRICING_RULES,
  GLOBAL_PRICING_RULES,
  FAQS,
  getProductByCode,
  getProductById,
  getFabricByCode,
  filterProductsByCategory
} = require('../src/data/catalog');
const DS = require('../src/data/dsCatalogData');
const { calculateQuote } = require('../src/services/konveksi/pricingService');
const { createAiTools } = require('../src/services/ai/tools');

// Test offline: jangan pernah menghubungi database live dari environment.
const ORIGINAL_DATABASE_URL = process.env.DATABASE_URL;
delete process.env.DATABASE_URL;

afterAll(() => {
  if (ORIGINAL_DATABASE_URL === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = ORIGINAL_DATABASE_URL;
});

const CATEGORY_EXPECTATIONS = {
  celana: [
    'PR001',
    'PR002',
    'PR003',
    'PR004',
    'PR005',
    'PR006',
    'PR007',
    'PR010',
    'PR011',
    'PR012',
    'PR013',
    'PR014',
    'PR015',
    'PR016',
    'PR018',
    'PR020',
    'PR022',
    'PR033'
  ],
  jaket: ['PR009', 'PR019', 'PR024', 'PR025', 'PR026', 'PR030'],
  kemeja: ['PR017', 'PR023', 'PR027', 'PR028', 'PR029', 'PR031']
};

describe('Katalog DS kanonik (satu sumber kebenaran)', () => {
  it('memuat 3 kategori, 30 produk, 16 bahan, 36 aturan harga, dan 8 FAQ', () => {
    expect(CATEGORIES).toHaveLength(3);
    expect(MATERIALS).toHaveLength(16);
    expect(FABRICS).toHaveLength(16);
    expect(PRODUCTS).toHaveLength(30);
    expect(PRICING_RULES).toHaveLength(36);
    expect(GLOBAL_PRICING_RULES).toHaveLength(3);
    expect(FAQS).toHaveLength(8);

    expect(PRODUCTS.every((product) => /^PR\d{3}$/.test(product.product_code))).toBe(
      true
    );
    expect(new Set(PRODUCTS.map((product) => product.slug)).size).toBe(30);

    // Produk template lama tidak lagi ada di katalog aktif.
    const templateSlugs = [
      'kaos-oblong',
      'polo-shirt',
      'kemeja-pdh',
      'kemeja-pdl',
      'hoodie',
      'jaket-varsity',
      'jersey-printing',
      'almamater-wearpack',
      'totebag'
    ];
    for (const slug of templateSlugs) {
      expect(getProductById(slug)).toBeNull();
    }
    expect(PRODUCTS.some((product) => /placehold\.co/i.test(product.image_url))).toBe(
      false
    );
    expect(PRODUCTS.every((product) => product.image_url === '')).toBe(true);
  });

  it('memetakan 30/30 foto produk DS secara unik', () => {
    const photoFiles = DS.products.map((product) => product.photo_file);

    expect(photoFiles).toHaveLength(30);
    expect(photoFiles.every((name) => typeof name === 'string' && /\.jpg$/i.test(name))).toBe(
      true
    );
    expect(new Set(photoFiles.map((name) => name.toLowerCase())).size).toBe(30);

    for (const product of PRODUCTS) {
      expect(product.photo_file).toBeTruthy();
      expect(product.drive_file_id).toBeTruthy();
      expect(product.image_url).toBe('');
    }
  });

  it('memfilter kategori per slug secara case-insensitive', () => {
    for (const [category, expectedCodes] of Object.entries(
      CATEGORY_EXPECTATIONS
    )) {
      const lower = filterProductsByCategory(PRODUCTS, category).map(
        (product) => product.product_code
      );
      const upper = filterProductsByCategory(
        PRODUCTS,
        category.toUpperCase()
      ).map((product) => product.product_code);

      expect(lower).toEqual(expectedCodes);
      expect(upper).toEqual(expectedCodes);
    }

    expect(
      filterProductsByCategory(PRODUCTS, 'Celana').map(
        (product) => product.product_code
      )
    ).toHaveLength(18);
    expect(
      filterProductsByCategory(PRODUCTS, 'Jaket').map(
        (product) => product.product_code
      )
    ).toHaveLength(6);
    expect(
      filterProductsByCategory(PRODUCTS, 'Kemeja').map(
        (product) => product.product_code
      )
    ).toHaveLength(6);
  });

  it('mendukung filter kode produk, slug, dan bahan DS', () => {
    expect(
      filterProductsByCategory(PRODUCTS, 'PR017').map(
        (product) => product.product_code
      )
    ).toEqual(['PR017']);
    expect(
      filterProductsByCategory(
        PRODUCTS,
        'kemeja-cotton-poplin-lengan-pendek'
      ).map((product) => product.product_code)
    ).toEqual(['PR017']);
    expect(
      filterProductsByCategory(PRODUCTS, 'fleece').map(
        (product) => product.product_code
      )
    ).toEqual(['PR006', 'PR024', 'PR025', 'PR026', 'PR030']);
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

  it('lookup produk DS via kode, slug, dan nama; kode bahan via lowercase', () => {
    expect(getProductByCode('PR016')?.slug).toBe('celana-twill-boardshort');
    expect(getProductByCode('pr016')?.product_code).toBe('PR016');
    expect(getProductById('PR016')?.product_code).toBe('PR016');
    expect(getProductById('celana-twill-boardshort')?.product_code).toBe(
      'PR016'
    );
    expect(getProductById('Boardshort – Twill')?.product_code).toBe('PR016');

    expect(getFabricByCode('TWILL')?.name).toBe('Twill');
    expect(getFabricByCode('tidak-ada')).toBeNull();
  });

  it('menyimpan status_aturan DS pada aturan harga', () => {
    const statusByRuleCode = Object.fromEntries(
      PRICING_RULES.map((rule) => [rule.rule_code, rule.status_rule])
    );

    expect(statusByRuleCode.RL009).toBe('perlu_konfirmasi');
    expect(statusByRuleCode.RL010).toBe('perlu_konfirmasi');
    expect(statusByRuleCode.RL021).toBe('perlu_konfirmasi');
    expect(statusByRuleCode.RL033).toBe('perlu_konfirmasi');
    expect(statusByRuleCode.RL022).toBe('estimasi_faq');
    expect(statusByRuleCode.RL023).toBe('estimasi_simulasi');
    expect(statusByRuleCode.RL035).toBe('estimasi_pasar');
    expect(statusByRuleCode.RL036).toBe('estimasi_pasar');
    expect(statusByRuleCode.RL037).toBe('estimasi_pasar');
    expect(statusByRuleCode.RL024).toBeUndefined();
  });
});

describe('Parity harga endpoint estimasi vs AI tool (DS)', () => {
  let server;
  let baseUrl;

  beforeAll(async () => {
    ({ server, baseUrl } = await startTestServer(app));
  });

  afterAll(async () => {
    await closeServer(server);
  });

  it('endpoint katalog mengembalikan hasil untuk semua kategori DS', async () => {
    for (const category of ['celana', 'jaket', 'kemeja']) {
      const res = await fetch(
        `${baseUrl}/api/v1/products?category=${category}`
      );
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json.status).toBe('success');
      expect(json.data.length).toBeGreaterThan(0);
      expect(
        json.data.every(
          (product) => product.category.toLowerCase() === category
        )
      ).toBe(true);
    }
  });

  for (const quantity of [24, 50, 100]) {
    it(`${quantity} pcs Kemeja Lengan Pendek Cotton Poplin identik di endpoint dan AI tool`, async () => {
      const res = await fetch(`${baseUrl}/api/v1/orders/estimate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: 'Uji Parity',
          organization_name: 'QA',
          product_slug: 'kemeja-cotton-poplin-lengan-pendek',
          fabric_code: 'cotton-poplin',
          quantity
        })
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.status).toBe('success');

      const serviceQuote = calculateQuote({
        productId: 'kemeja-cotton-poplin-lengan-pendek',
        fabricId: 'cotton-poplin',
        quantity
      });

      const tools = createAiTools({});
      const aiResult = await tools.calculateKonveksiQuote.execute({
        productId: 'PR017',
        fabricId: 'cotton-poplin',
        quantity
      });
      const { formatted, ...aiQuote } = aiResult;

      expect(serviceQuote.totalPriceMin).toBe(quantity * 100000);
      expect(serviceQuote.totalPriceMax).toBe(quantity * 110000);
      expect(serviceQuote.pricingStatus).toBe('terkunci');

      expect(json.data.quote).toEqual(serviceQuote);
      expect(aiQuote).toEqual(serviceQuote);
      expect(json.data.estimated_min).toBe(serviceQuote.totalPriceMin);
      expect(json.data.estimated_max).toBe(serviceQuote.totalPriceMax);
      expect(json.data.estimated_total).toBe(serviceQuote.totalPriceMax);
      expect(formatted.totalPrice).toBeDefined();
    });
  }
});

describe('Aturan harga DS: MOQ per warna, bordir, rentang, dan status', () => {
  it('MOQ produksi 12 pcs per warna (ukuran boleh dicampur)', () => {
    const belowPerColor = calculateQuote({
      productId: 'PR017',
      fabricId: 'cotton-poplin',
      quantity: 20,
      colorCount: 2
    });
    expect(belowPerColor.meetsMoq).toBe(false);
    expect(belowPerColor.quantityPerColor).toBe(10);
    expect(
      belowPerColor.warnings.some((warning) =>
        warning.includes('12 pcs per warna')
      )
    ).toBe(true);

    const meetsPerColor = calculateQuote({
      productId: 'PR017',
      fabricId: 'cotton-poplin',
      quantity: 24,
      colorCount: 2
    });
    expect(meetsPerColor.meetsMoq).toBe(true);
    expect(meetsPerColor.quantityPerColor).toBe(12);

    const breakdownShort = calculateQuote({
      productId: 'PR017',
      fabricId: 'cotton-poplin',
      quantity: 24,
      colorBreakdown: { Hitam: 20, Putih: 4 }
    });
    expect(breakdownShort.meetsMoq).toBe(false);
    expect(
      breakdownShort.warnings.some((warning) =>
        warning.includes('hanya 4 pcs per warna')
      )
    ).toBe(true);
  });

  it('pembelian stok boleh mulai 1 pcs dan memakai aturan layanan stok', () => {
    const quote = calculateQuote({
      productId: 'celana-twill-boardshort-bersabuk',
      fabricId: 'twill',
      quantity: 6
    });

    expect(quote.meetsMoq).toBe(true);
    expect(quote.serviceType).toBe('stok');
    expect(quote.minQuantity).toBe(1);
    expect(quote.totalPriceMin).toBe(6 * 104000);
    expect(quote.totalPriceMax).toBe(6 * 104000);
    expect(quote.pricingStatus).toBe('terkunci');
  });

  it('bordir Rp15.000/pcs + file Rp35.000/desain (gratis mulai 101 pcs)', () => {
    const under100 = calculateQuote({
      productId: 'PR027',
      fabricId: 'american-drill',
      quantity: 25,
      useEmbroidery: true,
      embroideryDesignCount: 1
    });

    expect(under100.embroidery.enabled).toBe(true);
    expect(under100.embroidery.serviceTotal).toBe(25 * 15000);
    expect(under100.embroidery.filePricePerDesign).toBe(35000);
    expect(under100.embroidery.fileTotal).toBe(35000);
    expect(under100.embroidery.total).toBe(375000 + 35000);
    expect(under100.embroidery.freeFile).toBe(false);
    expect(under100.totalPriceMin).toBe(25 * 130000 + 410000);
    expect(under100.totalPriceMax).toBe(25 * 135000 + 410000);

    const over100 = calculateQuote({
      productId: 'PR027',
      fabricId: 'american-drill',
      quantity: 120,
      useEmbroidery: true,
      embroideryDesignCount: 2
    });

    expect(over100.embroidery.freeFile).toBe(true);
    expect(over100.embroidery.fileTotal).toBe(0);
    expect(over100.embroidery.serviceTotal).toBe(120 * 15000);
    expect(over100.totalPriceMin).toBe(120 * 130000 + 1800000);
    expect(over100.totalPriceMax).toBe(120 * 135000 + 1800000);
  });

  it('PR007 berstatus perlu_konfirmasi dan PR029 berstatus estimasi_pasar', () => {
    const pr007 = calculateQuote({
      productId: 'PR007',
      fabricId: 'twill',
      quantity: 24
    });
    expect(pr007.pricingStatus).toBe('perlu_konfirmasi');
    expect(pr007.requiresConfirmation).toBe(true);
    expect(pr007.pricingRuleCode).toBe('RL010');
    expect(
      pr007.warnings.some((warning) =>
        warning.includes('Perlu konfirmasi')
      )
    ).toBe(true);

    const pr029 = calculateQuote({
      productId: 'PR029',
      fabricId: 'american-drill',
      quantity: 24
    });
    expect(pr029.pricingStatus).toBe('estimasi_pasar');
    expect(pr029.requiresConfirmation).toBe(true);
    expect(pr029.pricingStatusLabel).toBe('Estimasi pasar');
    expect(pr029.pricingRuleCode).toBe('RL036');
    expect(pr029.totalPriceMin).toBe(24 * 100000);
    expect(pr029.totalPriceMax).toBe(24 * 110000);
    expect(
      pr029.warnings.some((warning) => warning.includes('Estimasi pasar'))
    ).toBe(true);
  });
});

describe('Parity harga 30 produk x 16 bahan (480 kombinasi)', () => {
  let server;
  let baseUrl;

  beforeAll(async () => {
    ({ server, baseUrl } = await startTestServer(app));
  });

  afterAll(async () => {
    await closeServer(server);
  });

  it(
    'POST /orders/estimate, calculateKonveksiQuote, dan calculateQuote identik untuk 480 pasangan',
    async () => {
      const tools = createAiTools({});
      const quantity = 24;

      expect(PRODUCTS).toHaveLength(30);
      expect(FABRICS).toHaveLength(16);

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
            productId: product.product_code,
            fabricId: fabric.code,
            quantity
          });
          const { formatted, ...aiQuote } = aiResult;

          expect(json.data.quote).toEqual(serviceQuote);
          expect(aiQuote).toEqual(serviceQuote);
          expect(json.data.estimated_min).toBe(serviceQuote.totalPriceMin);
          expect(json.data.estimated_max).toBe(serviceQuote.totalPriceMax);
          expect(json.data.estimated_total).toBe(serviceQuote.totalPriceMax);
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

      expect(checkedCombinations).toBe(480);
    },
    240000
  );
});
