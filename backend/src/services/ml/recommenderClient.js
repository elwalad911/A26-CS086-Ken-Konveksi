const {
  KONVEKSI_FABRICS,
  KONVEKSI_PRODUCTS,
  formatRupiah
} = require('../konveksi/catalog');
const {
  getProductByCode,
  getProductById
} = require('../../data/catalog');

const ML_SUPPORTED_CATEGORIES = ['Celana', 'Jaket', 'Kemeja', 'Bordir'];
const ML_SERVICE_TYPES = ['Produksi', 'Stok', 'Ongkos proses', 'Bordir'];
const ML_MATERIAL_PROVIDERS = ['Konveksi', 'Pelanggan'];
const ML_USE_CASES = [
  'brand_clothing',
  'event_panitia',
  'kampus_sekolah',
  'kantor_formal',
  'komunitas',
  'lapangan_outdoor',
  'olahraga_santai'
];
const ML_ENVIRONMENTS = [
  'hujan_angin',
  'indoor_ac',
  'lapangan_berat',
  'outdoor_panas',
  'santai_harian'
];
const ML_PRIORITIES = [
  'adem_nyaman',
  'awet_kokoh',
  'hemat_biaya',
  'tampilan_eksklusif'
];

const DEFAULT_ML_TIMEOUT_MS = 5000;

const ML_CATEGORY_ALIASES = new Map([
  ['celana', 'Celana'],
  ['jaket', 'Jaket'],
  ['hoodie', 'Jaket'],
  ['kemeja', 'Kemeja'],
  ['bordir', 'Bordir'],
  ['semua', 'Semua'],
  ['all', 'Semua']
]);

const ML_SERVICE_TYPE_ALIASES = new Map([
  ['produksi', 'Produksi'],
  ['stok', 'Stok'],
  ['ongkos proses', 'Ongkos proses'],
  ['ongkos_proses', 'Ongkos proses'],
  ['bordir', 'Bordir']
]);

const ML_PROVIDER_ALIASES = new Map([
  ['konveksi', 'Konveksi'],
  ['pelanggan', 'Pelanggan']
]);

const ML_SPECIAL_CANONICAL_MAP = {
  'SVC-BORDIR': {
    productSlug: null,
    fabricCode: null,
    printMethodId: 'bordir-standar'
  }
};

const ML_SERVICE_TYPE_LABELS = {
  produksi: 'Produksi',
  stok: 'Stok',
  ongkos_proses: 'Ongkos proses'
};

function getMlServiceUrl() {
  const raw = process.env.ML_SERVICE_URL?.trim() || '';
  return raw.replace(/\/+$/, '');
}

function isMlRecommenderConfigured() {
  return Boolean(getMlServiceUrl());
}

function getMlRecommenderTimeoutMs() {
  const parsed = Number(process.env.ML_SERVICE_TIMEOUT_MS);
  if (Number.isFinite(parsed) && parsed > 0) {
    return parsed;
  }
  return DEFAULT_ML_TIMEOUT_MS;
}

function normalizeByMap(raw, aliasMap, fallback) {
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  const trimmed = raw.trim();
  return aliasMap.get(trimmed.toLowerCase()) || trimmed;
}

function normalizeAllowedValue(raw, allowedList, fallback) {
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  const normalized = raw.trim().toLowerCase();
  const matched = allowedList.find((item) => item.toLowerCase() === normalized);
  return matched || fallback;
}

function isCategorySupportedByMl(category) {
  if (!category) return true;
  if (category === 'Semua') return true;
  return ML_SUPPORTED_CATEGORIES.includes(category);
}

function buildMlRequestPayload(input = {}) {
  const rawBudget = Number(input.budgetPerPcs ?? input.budget_per_pcs);
  const budgetPerPcs =
    Number.isFinite(rawBudget) && rawBudget > 0 ? Math.round(rawBudget) : 100000;

  const rawQty = Number(input.quantity ?? input.jumlah_pcs);
  const jumlahPcs =
    Number.isFinite(rawQty) && rawQty >= 1 ? Math.round(rawQty) : 12;

  const kategoriProduk = normalizeByMap(
    input.productCategory ?? input.kategori_produk,
    ML_CATEGORY_ALIASES,
    'Semua'
  );
  const jenisItem = normalizeByMap(
    input.serviceType ?? input.jenis_item,
    ML_SERVICE_TYPE_ALIASES,
    'Produksi'
  );
  const penyediaBahan = normalizeByMap(
    input.materialProvider ?? input.penyedia_bahan,
    ML_PROVIDER_ALIASES,
    'Konveksi'
  );

  const useCase = normalizeAllowedValue(
    input.useCase ?? input.use_case,
    ML_USE_CASES,
    'komunitas'
  );
  const environment = normalizeAllowedValue(
    input.environment,
    ML_ENVIRONMENTS,
    'santai_harian'
  );
  const priority = normalizeAllowedValue(
    input.priority,
    ML_PRIORITIES,
    'adem_nyaman'
  );

  const rawTopK = Number(input.topK ?? input.top_k);
  const topK =
    Number.isFinite(rawTopK) && rawTopK >= 1
      ? Math.min(24, Math.round(rawTopK))
      : 3;

  const rawTol = Number(input.budgetTolerance ?? input.budget_tolerance);
  const budgetTolerance =
    Number.isFinite(rawTol) && rawTol >= 1 && rawTol <= 3 ? rawTol : 1.1;

  return {
    budget_per_pcs: budgetPerPcs,
    jumlah_pcs: jumlahPcs,
    kategori_produk: kategoriProduk,
    jenis_item: jenisItem,
    penyedia_bahan: penyediaBahan,
    use_case: useCase,
    environment,
    priority,
    top_k: topK,
    budget_tolerance: budgetTolerance
  };
}

function mapMlProductToCanonical(idProduk) {
  const raw = String(idProduk ?? '').trim();
  const upper = raw.toUpperCase();

  if (ML_SPECIAL_CANONICAL_MAP[upper]) {
    return ML_SPECIAL_CANONICAL_MAP[upper];
  }

  const product = getProductByCode(upper) || getProductById(raw);
  if (product) {
    return {
      productSlug: product.slug,
      fabricCode: product.material_code,
      printMethodId: null
    };
  }

  return {
    productSlug: null,
    fabricCode: null,
    printMethodId: null
  };
}

function enrichMlRecommendation(rec) {
  const mapping = mapMlProductToCanonical(rec.id_produk);
  const estPrice = Number(rec.estimasi_harga_rp) || 0;

  return {
    rank: rec.rank,
    productCode: rec.id_produk,
    productName: rec.nama_item,
    category: rec.kategori_produk,
    material: rec.bahan,
    estimatedUnitPrice: estPrice,
    estimatedUnitPriceFormatted: formatRupiah(estPrice),
    minPrice: rec.min_harga_rp ?? null,
    maxPrice: rec.max_harga_rp ?? null,
    supportedServiceTypes: Array.isArray(rec.supported_jenis)
      ? rec.supported_jenis
      : [],
    rawProbability: rec.raw_probability,
    matchScore: rec.match_score,
    withinBudget: Boolean(rec.within_budget),
    canonicalProductSlug: mapping.productSlug,
    canonicalFabricCode: mapping.fabricCode,
    canonicalPrintMethodId: mapping.printMethodId ?? null
  };
}

function scoreCatalogCandidate(product, fabric, payload) {
  const unitPrice = product.fabricPrices[fabric.code] ?? product.base_price;
  const maxAllowed = payload.budget_per_pcs * payload.budget_tolerance;
  const withinBudget = unitPrice <= maxAllowed;

  const requestedCat = (payload.kategori_produk || '').toLowerCase();
  const isWildcard = !requestedCat || requestedCat === 'semua';
  const sameCategory = isWildcard || product.category.toLowerCase() === requestedCat;

  // Kedekatan harga terhadap budget tanpa melebihi batas atas
  const priceDiffRatio = Math.abs(unitPrice - payload.budget_per_pcs) / Math.max(payload.budget_per_pcs, 1);
  let score = Math.max(0.05, 1 - Math.min(priceDiffRatio, 0.9));

  if (!sameCategory) {
    score *= 0.25;
  }
  if (!withinBudget) {
    score *= 0.45;
  }

  const descriptor = `${product.name} ${product.description} ${fabric.characteristics} ${fabric.bestFor}`.toLowerCase();
  if (payload.priority === 'adem_nyaman' && /adem|sejuk|katun|cotton|bamboo|dryfit/.test(descriptor)) {
    score *= 1.15;
  } else if (payload.priority === 'awet_kokoh' && /kuat|kokoh|tebal|drill|ripstop|canvas/.test(descriptor)) {
    score *= 1.15;
  } else if (payload.priority === 'hemat_biaya' && unitPrice <= payload.budget_per_pcs) {
    score *= 1.15;
  }

  return {
    unitPrice,
    withinBudget,
    score: Number(Math.min(0.9999, score).toFixed(4))
  };
}

function recommendFromCanonicalCatalog(input = {}, fallbackReason = null) {
  const payload = buildMlRequestPayload(input);
  const candidates = [];

  for (const product of Object.values(KONVEKSI_PRODUCTS)) {
    for (const fabricCode of product.compatibleFabrics) {
      const fabric = KONVEKSI_FABRICS[fabricCode];
      if (!fabric) continue;

      const { unitPrice, withinBudget, score } = scoreCatalogCandidate(
        product,
        fabric,
        payload
      );

      candidates.push({
        productCode: product.product_code,
        productName: product.name,
        category: product.category_name ?? product.category,
        material: fabric.name,
        estimatedUnitPrice: unitPrice,
        estimatedUnitPriceFormatted: formatRupiah(unitPrice),
        minPrice: unitPrice,
        maxPrice: unitPrice,
        supportedServiceTypes: (product.service_types ?? ['produksi']).map(
          (service) => ML_SERVICE_TYPE_LABELS[service] ?? service
        ),
        rawProbability: score,
        matchScore: score,
        withinBudget,
        canonicalProductSlug: product.slug,
        canonicalFabricCode: fabric.code,
        canonicalPrintMethodId: product.defaultPrintMethod ?? null
      });
    }
  }

  candidates.sort((a, b) => b.matchScore - a.matchScore);
  const recommendations = candidates
    .slice(0, payload.top_k)
    .map((item, idx) => ({
      rank: idx + 1,
      ...item
    }));

  return {
    source: 'catalog_fallback',
    usedMlModel: false,
    fallbackReason,
    query: payload,
    recommendations
  };
}

async function callMlRecommendEndpoint(mlPayload, options = {}) {
  const baseUrl = (options.baseUrl ?? getMlServiceUrl()).replace(/\/+$/, '');
  const fetchFn = options.fetchFn || globalThis.fetch;
  const timeoutMs = options.timeoutMs ?? getMlRecommenderTimeoutMs();

  if (!baseUrl) {
    throw new Error('ML_SERVICE_URL belum dikonfigurasi');
  }
  if (typeof fetchFn !== 'function') {
    throw new Error('HTTP fetch tidak tersedia di runtime');
  }

  const endpoint = `${baseUrl}/api/ml/recommend-products`;
  const response = await fetchFn(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(mlPayload),
    signal:
      typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
        ? AbortSignal.timeout(timeoutMs)
        : undefined
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    throw new Error(
      `ML service merespons HTTP ${response.status}${errBody ? `: ${errBody.slice(0, 160)}` : ''}`
    );
  }

  const data = await response.json();
  if (!data || !Array.isArray(data.recommendations)) {
    throw new Error('Format respons ML service tidak valid (recommendations kosong)');
  }

  return data.recommendations.map(enrichMlRecommendation);
}

async function recommendProducts(input = {}, deps = {}) {
  const mlPayload = buildMlRequestPayload(input);
  const hasExplicitUrl = Boolean(deps.baseUrl || getMlServiceUrl());

  if (!isCategorySupportedByMl(mlPayload.kategori_produk)) {
    return recommendFromCanonicalCatalog(
      input,
      `Kategori "${mlPayload.kategori_produk}" dilayani langsung dari katalog kanonik (model ML dilatih untuk Celana, Jaket, Kemeja, dan Bordir).`
    );
  }

  if (!hasExplicitUrl) {
    return recommendFromCanonicalCatalog(
      input,
      'ML_SERVICE_URL belum dikonfigurasi; menggunakan rekomendasi katalog kanonik.'
    );
  }

  try {
    const recommendations = await callMlRecommendEndpoint(mlPayload, {
      baseUrl: deps.baseUrl,
      fetchFn: deps.fetchFn,
      timeoutMs: deps.timeoutMs
    });

    return {
      source: 'ml_recommender',
      usedMlModel: true,
      fallbackReason: null,
      query: mlPayload,
      recommendations
    };
  } catch (error) {
    console.warn(`[ML Recommender Fallback]: ${error.message}`);
    return recommendFromCanonicalCatalog(
      input,
      `Layanan ML sementara tidak dapat dijangkau (${error.message}); menggunakan fallback katalog kanonik.`
    );
  }
}

async function checkMlServiceHealth(deps = {}) {
  const baseUrl = (deps.baseUrl ?? getMlServiceUrl()).replace(/\/+$/, '');
  const fetchFn = deps.fetchFn || globalThis.fetch;
  const timeoutMs = deps.timeoutMs ?? getMlRecommenderTimeoutMs();

  if (!baseUrl) {
    return { configured: false, ready: false };
  }

  try {
    const response = await fetchFn(`${baseUrl}/health`, {
      method: 'GET',
      signal:
        typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
          ? AbortSignal.timeout(timeoutMs)
          : undefined
    });
    if (!response.ok) {
      return { configured: true, ready: false, status: response.status };
    }
    const payload = await response.json();
    return {
      configured: true,
      ready: Boolean(payload?.model_loaded),
      status: payload?.status || 'ok',
      catalogItems: payload?.catalog_items ?? 0,
      classesCount: payload?.classes_count ?? 0
    };
  } catch (error) {
    return { configured: true, ready: false, error: error.message };
  }
}

module.exports = {
  ML_SUPPORTED_CATEGORIES,
  ML_SERVICE_TYPES,
  ML_MATERIAL_PROVIDERS,
  ML_USE_CASES,
  ML_ENVIRONMENTS,
  ML_PRIORITIES,
  DEFAULT_ML_TIMEOUT_MS,
  getMlServiceUrl,
  isMlRecommenderConfigured,
  getMlRecommenderTimeoutMs,
  isCategorySupportedByMl,
  buildMlRequestPayload,
  mapMlProductToCanonical,
  enrichMlRecommendation,
  recommendFromCanonicalCatalog,
  callMlRecommendEndpoint,
  recommendProducts,
  checkMlServiceHealth
};
