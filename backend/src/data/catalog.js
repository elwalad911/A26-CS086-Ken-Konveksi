/**
 * SUMBER DATA KATALOG KANONIK (SINGLE SOURCE OF TRUTH)
 * =====================================================
 * Data produk, bahan, aturan harga, dan FAQ berasal dari dataset DS
 * `ai-ml/data/*.csv` yang sudah digenerate ke `src/data/dsCatalogData.js`.
 *
 * Semua konsumen katalog wajib membaca dari modul ini:
 * - `catalogRepository` (API /products, /fabrics, /orders/estimate)
 * - `pricingService` (kalkulasi harga endpoint & AI tool)
 * - `services/konveksi/catalog` (AI tools, WhatsApp, katalog overview)
 * - `scripts/initDatabase` (seed PostgreSQL)
 *
 * Jangan menambahkan daftar produk/bahan/harga di file lain. Produk template
 * lama (kaos/polo/seragam/totebag) sudah tidak ada di katalog aktif.
 * Regenerasi data: node backend/scripts/generateCatalogFromDs.js
 */

const DS = require('./dsCatalogData');

const CATEGORIES = DS.categories;
const MATERIALS = DS.materials;
const PRICING_RULES = DS.pricing_rules;
const FAQS = DS.faqs;
const GLOBAL_PRICING_RULES = PRICING_RULES.filter((rule) => !rule.product_code);
const PRODUCT_DS_BY_CODE = new Map(
  DS.products.map((product) => [product.product_code, product])
);
const PRICING_RULE_BY_CODE = new Map(
  PRICING_RULES.map((rule) => [rule.rule_code, rule])
);

const SERVICE_TYPE_LABELS = {
  produksi: 'Produksi custom',
  stok: 'Pembelian stok',
  ongkos_proses: 'Ongkos proses',
  jasa_bordir: 'Jasa bordir',
  file_bordir: 'Pembuatan file bordir'
};

const MATERIAL_PROVIDER_LABELS = {
  konveksi: 'Bahan dari konveksi',
  pelanggan: 'Bahan dari pelanggan',
  tidak_tercatat: 'Penyedia bahan belum tercatat',
  semua: 'Semua penyedia bahan'
};

const PRICING_STATUS_LABELS = {
  terkunci: 'Harga acuan terkunci',
  perlu_konfirmasi: 'Perlu konfirmasi',
  estimasi_faq: 'Estimasi FAQ',
  estimasi_simulasi: 'Estimasi simulasi',
  estimasi_pasar: 'Estimasi pasar'
};

const EMBROIDERY_SERVICE_RULE = PRICING_RULE_BY_CODE.get('RL001');
const EMBROIDERY_FILE_RULE_UNDER_100 = PRICING_RULE_BY_CODE.get('RL002');
const EMBROIDERY_FILE_RULE_OVER_100 = PRICING_RULE_BY_CODE.get('RL003');

const EMBROIDERY_PRICING = {
  serviceRule: EMBROIDERY_SERVICE_RULE,
  fileRuleUnder100: EMBROIDERY_FILE_RULE_UNDER_100,
  fileRuleOver100: EMBROIDERY_FILE_RULE_OVER_100,
  servicePricePerPcs: EMBROIDERY_SERVICE_RULE?.max_unit_price ?? 15000,
  filePricePerDesignUnder100:
    EMBROIDERY_FILE_RULE_UNDER_100?.max_unit_price ?? 35000,
  freeFileThreshold: EMBROIDERY_FILE_RULE_OVER_100?.min_quantity ?? 101
};

/**
 * Metode cetak yang masih relevan untuk katalog DS. Dataset DS hanya memuat
 * jasa bordir sebagai komponen tambahan; sablon tidak menjadi bagian tarif.
 */
const PRINT_METHODS = {
  polos: {
    id: 'polos',
    name: 'Polos (Tanpa Bordir)',
    pricePerUnit: 0,
    minRecommendedQty: 1,
    description: 'Produk tanpa tambahan jasa bordir.'
  },
  'bordir-standar': {
    id: 'bordir-standar',
    name: 'Bordir Komputer (Rp15.000/pcs + file desain)',
    pricePerUnit: EMBROIDERY_PRICING.servicePricePerPcs,
    minRecommendedQty: 12,
    description:
      'Jasa bordir Rp15.000/pcs dan biaya file Rp35.000/desain untuk pesanan 1–100 pcs (gratis mulai 101 pcs).'
  }
};

const FABRICS = MATERIALS.map((material, index) => ({
  id: index + 1,
  code: material.code,
  name: material.name,
  gsm: material.gsm,
  thickness: material.thickness,
  category_suitability: material.category_suitability,
  characteristics: material.characteristics,
  bestFor: material.best_for,
  price_modifier: 0,
  product_codes: material.product_codes
}));

const FABRIC_BY_CODE = new Map(FABRICS.map((fabric) => [fabric.code, fabric]));

function getRulesForProductCode(productCode) {
  return PRICING_RULES.filter((rule) => rule.product_code === productCode);
}

function toPricingOption(rule) {
  return {
    rule_code: rule.rule_code,
    component_name: rule.component_name,
    service_type: rule.service_type,
    service_type_label: SERVICE_TYPE_LABELS[rule.service_type] ?? rule.service_type,
    material_provider: rule.material_provider,
    material_provider_label:
      MATERIAL_PROVIDER_LABELS[rule.material_provider] ?? rule.material_provider,
    min_quantity: rule.min_quantity,
    max_quantity: rule.max_quantity,
    min_unit_price: rule.min_unit_price,
    max_unit_price: rule.max_unit_price,
    unit: rule.unit,
    status_rule: rule.status_rule,
    status_label: PRICING_STATUS_LABELS[rule.status_rule] ?? rule.status_rule,
    requires_confirmation: rule.status_rule !== 'terkunci',
    notes: rule.notes
  };
}

const PRODUCTS = DS.products.map((product, index) => {
  const rules = getRulesForProductCode(product.product_code);
  const material = FABRIC_BY_CODE.get(product.material_code);
  const pricingOptions = rules.map(toPricingOption);
  const minOrder = Math.min(...rules.map((rule) => rule.min_quantity));
  const basePrice = Math.min(...rules.map((rule) => rule.min_unit_price));
  const isStockProduct = rules.some((rule) => rule.service_type === 'stok');

  return {
    id: index + 1,
    product_code: product.product_code,
    slug: product.slug,
    name: product.name,
    category: product.category,
    category_name: product.category_name,
    model: product.model,
    material: product.material,
    material_code: product.material_code,
    description: product.description,
    image_url: '',
    drive_url: product.drive_url,
    drive_file_id: product.drive_file_id,
    photo_file: product.photo_file,
    is_featured: ['PR003', 'PR007', 'PR016', 'PR024', 'PR029', 'PR031'].includes(
      product.product_code
    ),
    aliases: [product.product_code.toLowerCase()],
    compatibleFabrics: [product.material_code],
    fabricPrices: { [product.material_code]: basePrice },
    base_price: basePrice,
    min_order: minOrder,
    moq: minOrder,
    recommended_fabrics: material ? [material.name] : [],
    pricingOptions,
    pricing_status: pricingOptions[0]?.status_rule ?? 'perlu_konfirmasi',
    service_types: product.service_types,
    defaultPrintMethod: 'polos',
    supportsLongSleeve: false,
    longSleeveSurcharge: 0,
    supportsZipper: false,
    estimatedDaysMin: isStockProduct ? 3 : 14,
    estimatedDaysMax: isStockProduct ? 7 : 21,
    highlights: product.highlights
  };
});

const PRODUCT_BY_SLUG = new Map();
const PRODUCT_BY_CODE = new Map();
const PRODUCT_BY_ID = new Map();
const PRODUCT_BY_NAME = new Map();

for (const product of PRODUCTS) {
  PRODUCT_BY_SLUG.set(product.slug, product);
  PRODUCT_BY_CODE.set(product.product_code, product);
  PRODUCT_BY_CODE.set(product.product_code.toLowerCase(), product);
  PRODUCT_BY_ID.set(String(product.id), product);
  PRODUCT_BY_NAME.set(product.name.toLowerCase(), product);
  for (const alias of product.aliases || []) {
    PRODUCT_BY_SLUG.set(alias, product);
  }
}

const DISCOUNT_TIERS = [
  {
    minQty: 1,
    maxQty: null,
    discountPercent: 0,
    estimatedDays: '14-21 hari kerja',
    label: 'Tarif dataset DS (tanpa diskon volume)'
  }
];

const PRICING_TIERS = DISCOUNT_TIERS.map((tier) => ({
  min_qty: tier.minQty,
  max_qty: tier.maxQty ?? 100000,
  discount_percentage: tier.discountPercent,
  estimated_days: tier.estimatedDays
}));

// Komponen opsional lama dipertahankan agar kontrak API tidak berubah, tetapi
// tidak dipakai dalam perhitungan dataset DS.
const JUMBO_SURCHARGES = { XXL: 0, '3XL': 0, '4XL': 0 };
const EXTRA_DESIGN_POINT_PRICE = 0;
const ZIPPER_SURCHARGE = 0;
const EXTRA_POCKET_OR_REFLECTOR_SURCHARGE = 0;

const KONVEKSI_PRODUCTS = Object.fromEntries(
  PRODUCTS.map((product) => [
    product.slug,
    {
      ...product,
      id: product.slug,
      moq: product.min_order
    }
  ])
);

const KONVEKSI_FABRICS = Object.fromEntries(
  FABRICS.map((fabric) => [fabric.code, { ...fabric, id: fabric.code }])
);

function normalizeKey(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase();
}

function getProductByCode(value) {
  return PRODUCT_BY_CODE.get(String(value ?? '').trim()) || null;
}

function getProductById(value) {
  const key = normalizeKey(value);
  return (
    PRODUCT_BY_ID.get(key) ||
    PRODUCT_BY_SLUG.get(key) ||
    PRODUCT_BY_CODE.get(key) ||
    PRODUCT_BY_CODE.get(key.toUpperCase()) ||
    PRODUCT_BY_NAME.get(key) ||
    null
  );
}

function getProductBySlug(slug) {
  return getProductById(slug);
}

function getFabricByCode(code) {
  return FABRIC_BY_CODE.get(normalizeKey(code)) || null;
}

function getFabricById(value) {
  const key = normalizeKey(value);
  const byCode = FABRIC_BY_CODE.get(key);
  if (byCode) return byCode;
  return FABRICS.find((fabric) => String(fabric.id) === key) || null;
}

function getDiscountTier() {
  return DISCOUNT_TIERS[0];
}

function getPricingOptionsForProduct(value) {
  const product = getProductById(value);
  return product ? product.pricingOptions : [];
}

function productMatchesCategory(product, category) {
  const needle = normalizeKey(category);
  if (!needle) return true;

  const candidates = [
    product.category,
    product.category_name,
    product.model,
    product.product_code,
    product.slug,
    product.material,
    product.material_code,
    ...(product.aliases || [])
  ].map(normalizeKey);

  return candidates.includes(needle);
}

function filterProductsByCategory(products, category) {
  const needle = normalizeKey(category);
  if (!needle) return products;
  return products.filter((product) => productMatchesCategory(product, needle));
}

function toApiProduct(product) {
  return {
    id: product.id,
    product_code: product.product_code,
    slug: product.slug,
    name: product.name,
    category: product.category,
    category_name: product.category_name,
    model: product.model,
    material: product.material,
    material_code: product.material_code,
    description: product.description,
    base_price: product.base_price,
    min_order: product.min_order,
    image_url: product.image_url,
    drive_url: product.drive_url,
    drive_file_id: product.drive_file_id,
    recommended_fabrics: product.recommended_fabrics,
    is_featured: product.is_featured,
    moq: product.min_order,
    compatible_fabrics: product.compatibleFabrics,
    fabric_prices: product.fabricPrices,
    default_print_method: product.defaultPrintMethod,
    supports_long_sleeve: product.supportsLongSleeve,
    long_sleeve_surcharge: product.longSleeveSurcharge,
    supports_zipper: product.supportsZipper,
    estimated_days_min: product.estimatedDaysMin,
    estimated_days_max: product.estimatedDaysMax,
    highlights: product.highlights,
    aliases: product.aliases || [],
    pricing_options: product.pricingOptions,
    pricing_status: product.pricing_status,
    service_types: product.service_types
  };
}

function toApiFabric(fabric) {
  return {
    id: fabric.id,
    code: fabric.code,
    name: fabric.name,
    category_suitability: fabric.category_suitability,
    thickness: fabric.thickness,
    characteristics: fabric.characteristics,
    price_modifier: fabric.price_modifier,
    gsm: fabric.gsm,
    best_for: fabric.bestFor,
    product_codes: fabric.product_codes ?? []
  };
}

module.exports = {
  PRINT_METHODS,
  FABRICS,
  PRODUCTS,
  DISCOUNT_TIERS,
  PRICING_TIERS,
  JUMBO_SURCHARGES,
  EXTRA_DESIGN_POINT_PRICE,
  ZIPPER_SURCHARGE,
  EXTRA_POCKET_OR_REFLECTOR_SURCHARGE,
  KONVEKSI_PRODUCTS,
  KONVEKSI_FABRICS,
  CATEGORIES,
  MATERIALS,
  PRICING_RULES,
  GLOBAL_PRICING_RULES,
  FAQS,
  EMBROIDERY_PRICING,
  SERVICE_TYPE_LABELS,
  MATERIAL_PROVIDER_LABELS,
  PRICING_STATUS_LABELS,
  normalizeKey,
  getProductByCode,
  getProductById,
  getProductBySlug,
  getFabricByCode,
  getFabricById,
  getDiscountTier,
  getPricingOptionsForProduct,
  productMatchesCategory,
  filterProductsByCategory,
  toApiProduct,
  toApiFabric
};
