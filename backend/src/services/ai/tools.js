const Joi = require('joi');
const tool = (definition) => definition;
const {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  calculateKonveksiQuote,
  formatRupiah,
  formatSizeBreakdown,
  getCatalogOverview,
  getKonveksiConfig,
  KONVEKSI_FABRICS,
  KONVEKSI_PRODUCTS,
  PRINT_METHODS
} = require('../konveksi/catalog');
const catalogRepository = require('../database/catalogRepository');
const { getVectorStore } = require('../rag');
const {
  ML_ENVIRONMENTS,
  ML_MATERIAL_PROVIDERS,
  ML_PRIORITIES,
  ML_SERVICE_TYPES,
  ML_USE_CASES,
  recommendProducts
} = require('../ml');
const { joiToAiSchema } = require('./schema');

const PRODUCT_IDS = [
  ...Object.keys(KONVEKSI_PRODUCTS),
  ...Object.values(KONVEKSI_PRODUCTS).flatMap((product) => [
    product.product_code,
    product.product_code.toLowerCase()
  ])
];
const FABRIC_IDS = Object.keys(KONVEKSI_FABRICS);
const PRINT_METHOD_IDS = Object.keys(PRINT_METHODS);

const sizeBreakdownSchema = Joi.object({
  S: Joi.number().integer().min(0).optional(),
  M: Joi.number().integer().min(0).optional(),
  L: Joi.number().integer().min(0).optional(),
  XL: Joi.number().integer().min(0).optional(),
  XXL: Joi.number().integer().min(0).optional(),
  '3XL': Joi.number().integer().min(0).optional(),
  '4XL': Joi.number().integer().min(0).optional()
});

const optionalString = (description) =>
  Joi.string().allow('').optional().description(description);

function normalizeProductMatchText(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ');
}

function findMatchingProduct(products, query) {
  const needle = normalizeProductMatchText(query);
  if (!needle) return null;

  const exact = products.find((p) => {
    const candidates = [p.slug, p.name, ...(p.aliases || [])]
      .map(normalizeProductMatchText)
      .filter(Boolean);
    return candidates.includes(needle);
  });
  if (exact) return exact;

  const byIdentity = products.find((p) => {
    const haystacks = [p.slug, p.name, ...(p.aliases || [])]
      .map(normalizeProductMatchText)
      .filter(Boolean);
    return haystacks.some((h) => h.includes(needle) || needle.includes(h));
  });
  if (byIdentity) return byIdentity;

  return (
    products.find((p) => {
      const category = normalizeProductMatchText(p.category);
      return Boolean(category) && (category.includes(needle) || needle.includes(category));
    }) || null
  );
}

function buildProductDetailPayload(product) {
  const compatibleFabrics = (product.compatible_fabrics || []).map((code) => {
    const fabric = KONVEKSI_FABRICS[code];
    const unitPrice = product.fabric_prices?.[code] ?? null;
    return {
      code,
      name: fabric?.name ?? code,
      gsm: fabric?.gsm ?? '',
      thickness: fabric?.thickness ?? '',
      characteristics: fabric?.characteristics ?? '',
      bestFor: fabric?.bestFor ?? '',
      unitPrice,
      formattedUnitPrice:
        typeof unitPrice === 'number' && unitPrice > 0
          ? formatRupiah(unitPrice)
          : null
    };
  });

  const printMethodId = product.default_print_method;
  const printSpec = printMethodId ? PRINT_METHODS[printMethodId] : null;
  const minOrder = Number(product.min_order ?? product.moq ?? 12);

  return {
    id: product.id,
    productCode: product.product_code,
    slug: product.slug,
    name: product.name,
    category: product.category,
    model: product.model,
    material: product.material,
    description: product.description,
    basePrice: product.base_price,
    formattedBasePrice:
      typeof product.base_price === 'number' && product.base_price > 0
        ? formatRupiah(product.base_price)
        : null,
    minOrder,
    moq: Number(product.moq ?? minOrder),
    estimatedWorkDays: `${product.estimated_days_min}–${product.estimated_days_max} hari kerja`,
    serviceTypes: product.service_types ?? [],
    pricingOptions: product.pricing_options ?? product.pricingOptions ?? [],
    pricingStatus: product.pricing_status ?? null,
    supportsLongSleeve: Boolean(product.supports_long_sleeve),
    longSleeveSurcharge: product.long_sleeve_surcharge ?? 0,
    supportsZipper: Boolean(product.supports_zipper),
    defaultPrintMethod: printMethodId
      ? {
          id: printMethodId,
          name: printSpec?.name ?? printMethodId,
          pricePerUnit: printSpec?.pricePerUnit ?? null
        }
      : null,
    compatibleFabrics,
    recommendedFabrics: product.recommended_fabrics ?? [],
    highlights: product.highlights ?? [],
    aliases: product.aliases ?? []
  };
}

function createAiTools(storedOrderDraft, deps = {}) {
  const vectorStoreResolver = deps.getVectorStore || getVectorStore;
  const recommendProductsFn = deps.recommendProducts || recommendProducts;
  const catalogRepo = deps.catalogRepository || catalogRepository;

  return {
    searchKnowledgeBase: tool({
      description:
        'Sumber RAG untuk informasi umum dan kebijakan (MOQ umum bila tidak menyebut produk spesifik, pembelian stok vs custom, panduan bahan kain, sablon/bordir, size chart, diskon, pembayaran, garansi, alur pemesanan, SOP, promo, dan FAQ). Untuk pertanyaan produk spesifik (MOQ produk, harga, bahan kompatibel, lead time), utamakan hasil `getProductDetail`.',
      inputSchema: joiToAiSchema(
        Joi.object({
          query: Joi.string()
            .min(2)
            .required()
            .description('Pertanyaan atau kata kunci pencarian semantik.'),
          topK: Joi.number()
            .min(1)
            .max(8)
            .optional()
            .description('Jumlah chunk paling relevan yang diambil (default: 4).')
        })
      ),
      execute: async ({ query, topK = 4 }) => {
        try {
          const store = vectorStoreResolver();
          const results = await store.search(query, topK);

          return {
            query,
            found: results.length > 0,
            totalMatches: results.length,
            matches: results.map((item) => ({
              documentId: item.chunk.documentId,
              documentTitle: item.chunk.documentTitle,
              source: item.chunk.source,
              chunkIndex: item.chunk.chunkIndex,
              similarity: Number(item.score.toFixed(4)),
              excerpt: item.chunk.content
            }))
          };
        } catch (error) {
          return {
            query,
            found: false,
            totalMatches: 0,
            matches: [],
            error: error?.message || 'Gagal mencari di knowledge base.'
          };
        }
      }
    }),

    getProductDetail: tool({
      description:
        'Ambil detail lengkap satu produk spesifik Ken Konveksi langsung dari katalog database (nama, kategori, deskripsi, harga dasar, minimal order/MOQ aktual produk, bahan kain kompatibel & harganya, metode cetak default, opsi lengan panjang/resleting, estimasi waktu produksi, dan keunggulan). Wajib dipanggil dan diprioritaskan di atas FAQ umum saat pelanggan menanyakan produk spesifik apa pun.',
      inputSchema: joiToAiSchema(
        Joi.object({
          productQuery: Joi.string()
            .trim()
            .min(1)
            .required()
            .description(
              "Kode produk, slug, alias, atau nama produk (contoh: 'PR016', 'celana-twill-boardshort', 'kemeja-american-drill-pdh', 'jaket-fleece-hoodie', atau nama seperti 'Boardshort – Twill')."
            )
        })
      ),
      execute: async ({ productQuery }) => {
        let product = await catalogRepo.getProductBySlug(productQuery);
        let allProducts = null;

        if (!product) {
          allProducts = await catalogRepo.getProducts();
          product = findMatchingProduct(allProducts, productQuery);
        }

        if (!product) {
          const catalogList = allProducts || (await catalogRepo.getProducts());
          return {
            found: false,
            query: productQuery,
            message: `Produk "${productQuery}" tidak ditemukan di katalog Ken Konveksi.`,
            availableProducts: catalogList.map((p) => ({
              slug: p.slug,
              name: p.name,
              category: p.category
            }))
          };
        }

        return {
          found: true,
          query: productQuery,
          product: buildProductDetailPayload(product)
        };
      }
    }),

    getKonveksiCatalog: tool({
      description:
        'Ambil katalog terstruktur konveksi berisi daftar lengkap produk DS (celana, jaket, kemeja), pilihan bahan kain, aturan harga per layanan/penyedia bahan, tarif bordir, dan FAQ.',
      inputSchema: joiToAiSchema(
        Joi.object({
          categoryFilter: optionalString(
            "Opsional: kata kunci produk, kategori, atau bahan (mis. 'celana', 'jaket', 'kemeja', 'fleece', 'twill')."
          )
        })
      ),
      execute: async ({ categoryFilter }) => {
        const catalog = getCatalogOverview();
        if (!categoryFilter?.trim()) {
          return catalog;
        }

        const keyword = categoryFilter.toLowerCase();
        const filteredProducts = catalog.products.filter(
          (p) =>
            p.name.toLowerCase().includes(keyword) ||
            p.category.toLowerCase().includes(keyword) ||
            p.id.toLowerCase().includes(keyword)
        );

        return {
          ...catalog,
          products:
            filteredProducts.length > 0 ? filteredProducts : catalog.products,
          appliedFilter: categoryFilter
        };
      }
    }),

    recommendKonveksiProducts: tool({
      description:
        'Rekomendasikan produk konveksi terbaik (Top-K) menggunakan model Machine Learning Ken Konveksi berdasarkan budget per pcs, jumlah pesanan, kategori produk, jenis layanan, penyedia bahan, tujuan penggunaan (useCase), lingkungan pemakaian (environment), dan prioritas pelanggan.',
      inputSchema: joiToAiSchema(
        Joi.object({
          budgetPerPcs: Joi.number()
            .integer()
            .min(1000)
            .required()
            .description('Budget per pcs dalam Rupiah (contoh: 100000).'),
          quantity: Joi.number()
            .integer()
            .min(1)
            .max(100000)
            .required()
            .description('Jumlah pesanan dalam pcs.'),
          productCategory: Joi.string()
            .valid('Celana', 'Jaket', 'Kemeja', 'Bordir', 'Semua')
            .required()
            .description(
              "Kategori produk (gunakan 'Celana', 'Jaket', 'Kemeja', 'Bordir', atau 'Semua' jika pelanggan belum spesifik)."
            ),
          serviceType: Joi.string()
            .valid(...ML_SERVICE_TYPES)
            .default('Produksi')
            .optional()
            .description(
              "Jenis layanan: 'Produksi' (buat baru custom), 'Stok' (beli stok jadi), 'Ongkos proses' (jasa jahit/proses), atau 'Bordir'."
            ),
          materialProvider: Joi.string()
            .valid(...ML_MATERIAL_PROVIDERS)
            .default('Konveksi')
            .optional()
            .description(
              "Penyedia bahan kain: 'Konveksi' (bahan dari Ken Konveksi) atau 'Pelanggan' (bahan dibawa sendiri)."
            ),
          useCase: Joi.string()
            .valid(...ML_USE_CASES)
            .default('komunitas')
            .optional()
            .description('Konteks atau tujuan penggunaan produk.'),
          environment: Joi.string()
            .valid(...ML_ENVIRONMENTS)
            .default('santai_harian')
            .optional()
            .description('Lingkungan atau kondisi cuaca pemakaian produk.'),
          priority: Joi.string()
            .valid(...ML_PRIORITIES)
            .default('adem_nyaman')
            .optional()
            .description('Prioritas utama pelanggan.'),
          topK: Joi.number()
            .integer()
            .min(1)
            .max(10)
            .default(3)
            .optional()
            .description('Jumlah rekomendasi teratas yang dikembalikan (default: 3).'),
          budgetTolerance: Joi.number()
            .min(1)
            .max(3)
            .default(1.1)
            .optional()
            .description('Faktor toleransi budget (default: 1.10 = +10%).')
        })
      ),
      execute: async (input) => recommendProductsFn(input)
    }),

    calculateKonveksiQuote: tool({
      description:
        'Hitung estimasi biaya pemesanan konveksi sesuai dataset DS: tarif produk per layanan (produksi/stok/ongkos proses) dan penyedia bahan, rentang harga min–maks, MOQ 12 pcs per warna, tambahan bordir, estimasi DP 50%, dan waktu produksi.',
      inputSchema: joiToAiSchema(
        Joi.object({
          productId: Joi.string()
            .valid(...PRODUCT_IDS)
            .required()
            .description(
              "Slug produk konveksi yang dipesan (contoh: 'celana-twill-boardshort', 'jaket-fleece-hoodie')."
            ),
          fabricId: Joi.string()
            .valid(...FABRIC_IDS)
            .optional()
            .description(
              'Kode bahan kain yang dipilih (opsional, default bahan produk).'
            ),
          quantity: Joi.number()
            .integer()
            .min(1)
            .max(100000)
            .required()
            .description('Total jumlah pesanan dalam pcs.'),
          serviceType: Joi.string()
            .valid('produksi', 'stok', 'ongkos_proses')
            .optional()
            .description(
              "Jenis layanan: 'produksi', 'stok', atau 'ongkos_proses'."
            ),
          materialProvider: Joi.string()
            .valid('konveksi', 'pelanggan', 'tidak_tercatat')
            .optional()
            .description(
              "Penyedia bahan: 'konveksi', 'pelanggan', atau 'tidak_tercatat'."
            ),
          colorCount: Joi.number()
            .integer()
            .min(1)
            .max(100)
            .optional()
            .description(
              'Jumlah warna dalam pesanan (untuk validasi MOQ 12 pcs per warna).'
            ),
          useEmbroidery: Joi.boolean()
            .optional()
            .description('True jika pesanan memakai jasa bordir.'),
          embroideryDesignCount: Joi.number()
            .integer()
            .min(0)
            .max(100)
            .optional()
            .description(
              'Jumlah desain bordir berbeda (biaya file Rp35.000/desain untuk 1–100 pcs, gratis mulai 101 pcs).'
            ),
          printMethod: Joi.string()
            .valid(...PRINT_METHOD_IDS)
            .optional()
            .description('Metode cetak/bordir yang digunakan.'),
          extraDesignPoints: Joi.number()
            .integer()
            .min(0)
            .max(10)
            .optional()
            .description('Dipertahankan untuk kompatibilitas; tidak dipakai di dataset DS.'),
          longSleeve: Joi.boolean()
            .optional()
            .description('Dipertahankan untuk kompatibilitas kontrak.'),
          zipper: Joi.boolean()
            .optional()
            .description('Dipertahankan untuk kompatibilitas kontrak.'),
          extraPocketOrReflector: Joi.boolean()
            .optional()
            .description('Dipertahankan untuk kompatibilitas kontrak.'),
          sizeBreakdown: sizeBreakdownSchema
            .optional()
            .description(
              'Rincian jumlah per ukuran (divalidasi terhadap total jumlah pesanan).'
            )
        })
      ),
      execute: async (input) => {
        const quote = calculateKonveksiQuote(input);
        return {
          ...quote,
          formatted: {
            unitBasePrice: formatRupiah(quote.unitBasePrice),
            discountAmount: formatRupiah(quote.discountAmount),
            totalPrice: formatRupiah(quote.totalPrice),
            averageUnitPrice: formatRupiah(quote.averageUnitPrice),
            dpAmount: formatRupiah(quote.dpAmount),
            remainingAmount: formatRupiah(quote.remainingAmount),
            estimatedWorkDays: `${quote.estimatedDaysMin}–${quote.estimatedDaysMax} hari kerja`
          }
        };
      }
    }),

    prepareKonveksiOrder: tool({
      description:
        'Validasi kelengkapan data pemesanan konveksi yang dikumpulkan AI langsung di chat, simpan ke draft order, dan buat link + template pesan WhatsApp jika semua field wajib sudah terisi. Jika masih ada field wajib yang kosong, tool akan mengembalikan missingFields agar AI menanyakannya lagi kepada pelanggan.',
      inputSchema: joiToAiSchema(
        Joi.object({
          customerName: optionalString('Nama lengkap pemesan.'),
          organization: optionalString(
            'Nama instansi, perusahaan, komunitas, atau brand (opsional).'
          ),
          customerWhatsapp: optionalString('Nomor HP/WhatsApp aktif pemesan.'),
          productId: Joi.string()
            .valid(...PRODUCT_IDS)
            .optional()
            .description(
              'Slug produk jika diketahui agar harga bisa dihitung otomatis bila belum ada estimasi.'
            ),
          productName: optionalString(
            'Nama produk yang dipesan (mis. Boardshort – Twill, Kemeja PDH – American drill).'
          ),
          fabricId: Joi.string()
            .valid(...FABRIC_IDS)
            .optional()
            .description('ID bahan kain jika diketahui.'),
          fabricName: optionalString(
            'Nama bahan kain (mis. Twill, American drill, Fleece).'
          ),
          color: optionalString(
            'Warna kain yang diinginkan (mis. Hitam Jetblack, Navy).'
          ),
          quantity: Joi.number()
            .integer()
            .min(1)
            .optional()
            .description('Jumlah pesanan total (pcs).'),
          sizeBreakdown: sizeBreakdownSchema
            .optional()
            .description('Rincian ukuran jika tersedia.'),
          sizeBreakdownText: optionalString(
            "Rincian ukuran dalam bentuk teks (mis. 'M: 10, L: 15, XL: 5')."
          ),
          printMethodId: Joi.string()
            .valid(...PRINT_METHOD_IDS)
            .optional()
            .description('ID metode sablon/bordir jika diketahui.'),
          printMethod: optionalString(
            'Nama metode cetak/bordir (mis. Bordir Komputer).'
          ),
          designNotes: optionalString(
            'Detail posisi & keterangan desain (mis. Logo dada kiri 8cm + tulisan punggung).'
          ),
          shippingAddress: optionalString('Alamat lengkap pengiriman.'),
          deadlineDate: optionalString(
            'Target tanggal selesai/acara (opsional).'
          ),
          notes: optionalString('Catatan tambahan dari pelanggan.'),
          estimatedTotal: Joi.number()
            .optional()
            .description('Estimasi total biaya jika sudah dihitung sebelumnya.'),
          estimatedDp: Joi.number()
            .optional()
            .description('Estimasi DP 50% jika sudah dihitung sebelumnya.'),
          estimatedDays: optionalString(
            "Estimasi lama pengerjaan (mis. '10–14 hari kerja')."
          ),
          longSleeve: Joi.boolean().optional(),
          zipper: Joi.boolean().optional(),
          extraPocketOrReflector: Joi.boolean().optional()
        })
      ),
      execute: async (input) => {
        const config = getKonveksiConfig();

        const resolvedQuantity =
          input.quantity ?? storedOrderDraft?.quantity ?? 0;
        let estimatedTotal =
          input.estimatedTotal ?? storedOrderDraft?.estimatedTotal;
        let estimatedDp = input.estimatedDp ?? storedOrderDraft?.estimatedDp;
        let estimatedDays =
          input.estimatedDays || storedOrderDraft?.estimatedDays;
        let resolvedFabricName =
          input.fabricName || storedOrderDraft?.fabricName;
        let resolvedPrintMethod =
          input.printMethod || storedOrderDraft?.printMethod;

        if (
          (!estimatedTotal || estimatedTotal <= 0) &&
          input.productId &&
          resolvedQuantity >= 1
        ) {
          const autoQuote = calculateKonveksiQuote({
            productId: input.productId,
            fabricId: input.fabricId,
            quantity: resolvedQuantity,
            printMethod: input.printMethodId,
            useEmbroidery: Boolean(input.printMethodId === 'bordir-standar')
          });
          estimatedTotal = autoQuote.totalPrice;
          estimatedDp = autoQuote.dpAmount;
          estimatedDays = `${autoQuote.estimatedDaysMin}–${autoQuote.estimatedDaysMax} hari kerja`;
          resolvedFabricName = resolvedFabricName || autoQuote.fabricName;
          resolvedPrintMethod =
            resolvedPrintMethod || autoQuote.printMethodName;
        }

        const sizeText =
          input.sizeBreakdownText?.trim() ||
          formatSizeBreakdown(input.sizeBreakdown) ||
          storedOrderDraft?.sizeBreakdownText?.trim() ||
          '';

        const orderDraft = {
          customerName:
            input.customerName?.trim() ||
            storedOrderDraft?.customerName?.trim() ||
            '',
          organization:
            input.organization?.trim() ||
            storedOrderDraft?.organization?.trim() ||
            '',
          customerWhatsapp:
            input.customerWhatsapp?.trim() ||
            storedOrderDraft?.customerWhatsapp?.trim() ||
            '',
          productName:
            input.productName?.trim() ||
            storedOrderDraft?.productName?.trim() ||
            '',
          fabricName: resolvedFabricName?.trim() || '',
          color:
            input.color?.trim() || storedOrderDraft?.color?.trim() || '',
          quantity: resolvedQuantity,
          sizeBreakdownText: sizeText,
          printMethod: resolvedPrintMethod?.trim() || '',
          designNotes:
            input.designNotes?.trim() ||
            storedOrderDraft?.designNotes?.trim() ||
            '',
          shippingAddress:
            input.shippingAddress?.trim() ||
            storedOrderDraft?.shippingAddress?.trim() ||
            '',
          deadlineDate:
            input.deadlineDate?.trim() ||
            storedOrderDraft?.deadlineDate?.trim() ||
            '',
          notes:
            input.notes?.trim() || storedOrderDraft?.notes?.trim() || '',
          estimatedTotal,
          estimatedDp,
          estimatedDays
        };

        const missingFields = [];
        if (orderDraft.customerName.length < 2) {
          missingFields.push('Nama Pemesan');
        }
        if (orderDraft.customerWhatsapp.replace(/\D/g, '').length < 8) {
          missingFields.push('Nomor WhatsApp Pemesan');
        }
        if (orderDraft.productName.length < 2) {
          missingFields.push('Produk Konveksi');
        }
        if (orderDraft.quantity < 1) {
          missingFields.push('Jumlah Pesanan (pcs)');
        }
        if (!orderDraft.sizeBreakdownText) {
          missingFields.push('Rincian Ukuran (S/M/L/XL/XXL)');
        }
        if (
          !orderDraft.shippingAddress ||
          orderDraft.shippingAddress.length < 5
        ) {
          missingFields.push('Alamat Pengiriman Lengkap');
        }

        const readyToSend = missingFields.length === 0;
        const whatsappMessage = readyToSend
          ? buildWhatsAppOrderMessage(orderDraft, config.brandName)
          : null;
        const whatsappUrl =
          readyToSend && whatsappMessage
            ? buildWhatsAppUrl(whatsappMessage, config.whatsappNumber)
            : null;

        return {
          brandName: config.brandName,
          adminWhatsapp: config.whatsappNumber,
          readyToSend,
          missingFields,
          orderDraft,
          whatsappMessage,
          whatsappUrl
        };
      }
    })
  };
}

module.exports = { createAiTools };
