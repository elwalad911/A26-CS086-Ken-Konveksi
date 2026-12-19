/**
 * SNAPSHOT CADANGAN KATALOG (salinan dari frontend/src/data/fallbackCatalog.js)
 * ===========================================================================
 * Sumber kebenaran tetap backend/src/data/catalog.js (lewat API).
 * Dipakai admin panel hanya bila backend offline. Bila frontend memperbarui
 * snapshot-nya, salin ulang file ini agar tetap sama.
 */

export const CATEGORY_LABELS = {
  kaos: 'Kaos',
  polo: 'Polo',
  kemeja: 'Kemeja',
  jaket: 'Jaket',
  seragam: 'Seragam',
  totebag: 'Totebag',
}

export const CATEGORY_ORDER = [
  'Kaos',
  'Polo',
  'Kemeja',
  'Jaket',
  'Seragam',
  'Totebag',
]

export const CATEGORY_TEXT = {
  Kaos: 'Oblong, oversize, dan kaos komunitas',
  Polo: 'Polo shirt seragam dan komunitas',
  Kemeja: 'PDH, PDL, dan seragam kerja',
  Jaket: 'Hoodie, varsity, coach, dan bomber',
  Seragam: 'Jersey olahraga dan wearpack',
  Totebag: 'Goodiebag dan tas kanvas custom',
}

const PLACEHOLDER_IMAGE_RE = /(?:placehold\.co|via\.placeholder\.com)/i
const SIMPLE_IMAGE_FILE_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*\.(?:jpe?g|png|webp|gif|svg|avif)$/i

function getBasePath() {
  const env = import.meta.env || {}
  const rawBase = env.BASE_URL || '/'
  return rawBase.endsWith('/') ? rawBase : `${rawBase}/`
}

export function isUsableImageUrl(value) {
  if (typeof value !== 'string') return false
  const url = value.trim()
  if (!url) return false
  if (PLACEHOLDER_IMAGE_RE.test(url)) return false
  if (/\s/.test(url)) return false

  if (/^https?:\/\//i.test(url)) {
    try {
      const parsed = new URL(url)
      return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && Boolean(parsed.hostname)
    } catch {
      return false
    }
  }

  // Tolak scheme lain (data:, javascript:, blob:, file:, dll.).
  if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return false
  if (url.includes('..')) return false

  if (url.startsWith('/')) return !url.startsWith('//') && url.length > 1
  if (url.startsWith('./')) return url.length > 2
  if (url.startsWith('images/')) return url.length > 'images/'.length
  return SIMPLE_IMAGE_FILE_RE.test(url)
}

export function normalizeLocalImageUrl(filenameOrPath) {
  if (!filenameOrPath) return null
  const value = String(filenameOrPath).trim()
  if (!value) return null
  if (/^https?:\/\//i.test(value)) return value
  if (value.startsWith('/')) return value

  const base = getBasePath()
  if (value.startsWith('./images/')) {
    const rest = value.slice('./images/'.length).replace(/^\/+/, '')
    return rest ? `${base}images/${rest}` : null
  }
  if (value.startsWith('images/')) {
    const rest = value.slice('images/'.length).replace(/^\/+/, '')
    return rest ? `${base}images/${rest}` : null
  }
  if (value.startsWith('./')) {
    const rest = value.slice(2)
    return rest ? `${base}images/${rest}` : null
  }
  return `${base}images/${value.replace(/^\/+/, '')}`
}

export const CATEGORY_IMAGES = {
  Kemeja: 'shirt-white.jpg',
  Jaket: 'hoodie.jpg',
  Kaos: null,
  Polo: null,
  Seragam: null,
  Totebag: null,
}

export const PRODUCT_IMAGES = {
  'kaos-oblong': null,
  'polo-shirt': null,
  'kemeja-pdh': 'shirt-black.jpg',
  'kemeja-pdl': 'shirt-white.jpg',
  hoodie: 'hoodie.jpg',
  'jaket-varsity': null,
  'jersey-printing': null,
  'almamater-wearpack': null,
  totebag: null,
}

export function resolveProductImage(product) {
  const remote = product?.image_url
  if (isUsableImageUrl(remote)) return normalizeLocalImageUrl(remote.trim())

  const local = product?.slug ? PRODUCT_IMAGES[product.slug] : null
  return local ? normalizeLocalImageUrl(local) : null
}

export function resolveCategoryImage(categoryOrLabel) {
  const isObject = categoryOrLabel !== null && typeof categoryOrLabel === 'object'
  if (isObject && isUsableImageUrl(categoryOrLabel.image_url)) {
    return normalizeLocalImageUrl(categoryOrLabel.image_url.trim())
  }

  const rawLabel = isObject
    ? categoryOrLabel.label ?? categoryOrLabel.name ?? categoryOrLabel.cat ?? categoryOrLabel.category ?? ''
    : categoryOrLabel ?? ''
  let label = String(rawLabel)
  if (!CATEGORY_IMAGES[label] && CATEGORY_LABELS[label.toLowerCase()]) {
    label = CATEGORY_LABELS[label.toLowerCase()]
  }

  const local = CATEGORY_IMAGES[label]
  return local ? normalizeLocalImageUrl(local) : null
}

// Harga per pcs mengikuti tarif historis di backend/src/data/catalog.js.
export const FALLBACK_PRODUCTS = [
  {
    slug: 'kaos-oblong',
    name: 'Kaos Oblong / T-Shirt',
    category: 'kaos',
    description:
      'Kaos standar distro dengan jahitan rantai pundak dan opsi sablon DTF/plastisol tahan cuci.',
    base_price: 50000,
    min_order: 12,
    is_featured: true,
    compatible_fabrics: ['combed-30s', 'combed-24s', 'combed-20s', 'cotton-bamboo'],
    fabric_prices: {
      'combed-30s': 50000,
      'combed-24s': 55000,
      'combed-20s': 62000,
      'cotton-bamboo': 68000,
    },
    default_print_method: 'sablon-dtf',
    supports_long_sleeve: true,
    supports_zipper: false,
    estimated_days_min: 7,
    estimated_days_max: 10,
    highlights: [
      'Jahitan rantai pundak & overdeck 3 jarum rapi standar distro',
      'Pilihan kerah O-neck / V-neck dan rib leher anti-melar',
      'Cocok untuk kaos event, komunitas, merchandise, hingga brand clothing',
    ],
  },
  {
    slug: 'polo-shirt',
    name: 'Polo Shirt / Kaos Kerah',
    category: 'polo',
    description:
      'Polo shirt dengan kerah & manset rajut custom list warna, cocok untuk seragam kantor dan komunitas.',
    base_price: 70000,
    min_order: 12,
    is_featured: true,
    compatible_fabrics: ['lacoste-cvc', 'lacoste-cotton', 'combed-24s'],
    fabric_prices: {
      'lacoste-cvc': 75000,
      'lacoste-cotton': 88000,
      'combed-24s': 70000,
    },
    default_print_method: 'bordir-standar',
    supports_long_sleeve: true,
    supports_zipper: false,
    estimated_days_min: 10,
    estimated_days_max: 14,
    highlights: [
      'Kerah & manset rajut custom list warna',
      'Plaket 2-3 kancing rapi dengan penguat obras 4 benang',
      'Ideal untuk seragam kantor kasual, panitia, dan komunitas',
    ],
  },
  {
    slug: 'kemeja-pdh',
    name: 'Kemeja PDH / Seragam Kantor',
    category: 'kemeja',
    description:
      'Kemeja formal/semi-formal dengan kerah keras, saku tempel/bobok, dan opsi bordir komputer.',
    base_price: 115000,
    min_order: 12,
    is_featured: true,
    compatible_fabrics: ['american-drill', 'nagata-drill'],
    fabric_prices: {
      'american-drill': 115000,
      'nagata-drill': 135000,
    },
    default_print_method: 'bordir-standar',
    supports_long_sleeve: true,
    supports_zipper: false,
    estimated_days_min: 12,
    estimated_days_max: 16,
    highlights: [
      'Pola formal/semi-formal dengan kerah keras & saku tempel/bobok',
      'Jahitan double stick presisi dan kancing eksklusif',
      'Bisa tambah skoder bahu, lubang pulpen, dan variasi lis warna',
    ],
  },
  {
    slug: 'kemeja-pdl',
    name: 'Kemeja PDL / Lapangan',
    category: 'kemeja',
    description:
      'Kemeja kerja lapangan dengan jahitan rantai kuat, saku bobok/tempel, dan opsi bordir komputer.',
    base_price: 125000,
    min_order: 12,
    is_featured: true,
    compatible_fabrics: ['ripstop', 'nagata-drill', 'american-drill'],
    fabric_prices: {
      ripstop: 135000,
      'nagata-drill': 145000,
      'american-drill': 125000,
    },
    default_print_method: 'bordir-standar',
    supports_long_sleeve: true,
    supports_zipper: false,
    estimated_days_min: 14,
    estimated_days_max: 18,
    highlights: [
      'Dua saku dada bertutup + skoder bahu & tali penggulung lengan',
      'Ventilasi punggung (air flow) opsional untuk kerja lapangan',
      'Tahan gesekan & sobek untuk kegiatan outdoor, teknik, dan organisasi',
    ],
  },
  {
    slug: 'hoodie',
    name: 'Hoodie / Sweater Pullover',
    category: 'jaket',
    description:
      'Hoodie/sweater dengan furing lembut, saku kangguru, dan opsi pullover, crewneck, atau zipper.',
    base_price: 130000,
    min_order: 12,
    is_featured: false,
    compatible_fabrics: ['cotton-fleece', 'baby-terry'],
    fabric_prices: {
      'cotton-fleece': 145000,
      'baby-terry': 130000,
    },
    default_print_method: 'sablon-plastisol',
    supports_long_sleeve: false,
    supports_zipper: true,
    estimated_days_min: 14,
    estimated_days_max: 18,
    highlights: [
      'Tali hoodie cotton dengan stopper/eyelets metal rapi',
      'Saku kangguru depan dengan penguat jahitan bartack',
      'Opsi model Pullover, Crewneck, atau Zipper Hoodie',
    ],
  },
  {
    slug: 'jaket-varsity',
    name: 'Jaket Varsity / Coach / Bomber',
    category: 'jaket',
    description:
      'Jaket semi-waterproof dengan furing dalam yang nyaman untuk acara outdoor maupun seragam angkatan.',
    base_price: 170000,
    min_order: 12,
    is_featured: true,
    compatible_fabrics: ['cotton-fleece', 'taslan-balon', 'canvas-marsoto'],
    fabric_prices: {
      'cotton-fleece': 175000,
      'taslan-balon': 170000,
      'canvas-marsoto': 185000,
    },
    default_print_method: 'bordir-timbul',
    supports_long_sleeve: false,
    supports_zipper: true,
    estimated_days_min: 14,
    estimated_days_max: 21,
    highlights: [
      'Furing dalam adem (quilting / jaring / satin puring)',
      'Kancing snap metal atau resleting YKK berkualitas',
      'Cocok untuk jaket angkatan, komunitas motor, dan brand outerwear',
    ],
  },
  {
    slug: 'jersey-printing',
    name: 'Jersey Olahraga / Esports',
    category: 'seragam',
    description:
      'Jersey full printing dengan bahan dryfit ringan, quick-dry, dan gratis nama/nomor punggung.',
    base_price: 85000,
    min_order: 12,
    is_featured: false,
    compatible_fabrics: ['dryfit-milano'],
    fabric_prices: { 'dryfit-milano': 85000 },
    default_print_method: 'full-sublim',
    supports_long_sleeve: true,
    supports_zipper: false,
    estimated_days_min: 10,
    estimated_days_max: 14,
    highlights: [
      'Gratis custom nama & nomor punggung per pemain',
      'Pilihan kerah V-neck sport, kerah sanghai, atau kerah polo sport',
      'Tinta sublimasi cerah, anti-luntur, dan ringan dipakai bertanding',
    ],
  },
  {
    slug: 'almamater-wearpack',
    name: 'Jas Almamater / Wearpack Safety',
    category: 'seragam',
    description:
      'Jas almamater berfuring penuh atau wearpack safety dengan opsi pita reflektif.',
    base_price: 155000,
    min_order: 12,
    is_featured: false,
    compatible_fabrics: [
      'american-drill',
      'nagata-drill',
      'ripstop',
      'canvas-marsoto',
    ],
    fabric_prices: {
      'american-drill': 155000,
      'nagata-drill': 175000,
      ripstop: 170000,
      'canvas-marsoto': 185000,
    },
    default_print_method: 'bordir-standar',
    supports_long_sleeve: false,
    supports_zipper: true,
    estimated_days_min: 14,
    estimated_days_max: 21,
    highlights: [
      'Jas almamater berfuring penuh + bantalan bahu rapi',
      'Wearpack safety mendukung pita scotlight reflektif',
      'Jahitan rantai kuat untuk kebutuhan industri, bengkel, dan kampus',
    ],
  },
  {
    slug: 'totebag',
    name: 'Totebag / Goodiebag Custom',
    category: 'totebag',
    description:
      'Totebag kanvas custom ukuran standar 30x40 cm atau sesuai kebutuhan seminar/brand.',
    base_price: 28000,
    min_order: 12,
    is_featured: false,
    compatible_fabrics: ['canvas-marsoto', 'american-drill'],
    fabric_prices: {
      'canvas-marsoto': 32000,
      'american-drill': 28000,
    },
    default_print_method: 'sablon-dtf',
    supports_long_sleeve: false,
    supports_zipper: true,
    estimated_days_min: 7,
    estimated_days_max: 10,
    highlights: [
      'Ukuran standar 30x40 cm atau custom sesuai kebutuhan seminar/brand',
      'Tali webbing/kanvas dengan jahitan silang (X-box) kuat menahan beban',
      'Opsi tambahan resleting, kancing magnet, dan saku dalam',
    ],
  },
].map((product) => ({
  ...product,
  img: resolveProductImage(product),
}))

export const FALLBACK_CATEGORIES = CATEGORY_ORDER.map((label) => ({
  name: label,
  label,
  text: CATEGORY_TEXT[label] ?? '',
  img: resolveCategoryImage(label),
}))

export const FALLBACK_FABRICS = [
  {
    code: 'combed-30s',
    name: 'Cotton Combed 30s',
    category_suitability: ['kaos'],
    thickness: 'Ringan (140-150 gsm)',
    characteristics:
      '100% serat kapas murni, halus, ringan, adem, dan menyerap keringat dengan baik.',
    gsm: '140-150 gsm',
    best_for:
      'Kaos event, kaos distro, merchandise, dan pemakaian harian tropis.',
    price_modifier: 0,
  },
  {
    code: 'combed-24s',
    name: 'Cotton Combed 24s',
    category_suitability: ['kaos', 'polo'],
    thickness: 'Sedang (170-185 gsm)',
    characteristics:
      'Ketebalan sedang (bestseller), tidak menerawang, tetap adem, dan jatuh rapi di badan.',
    gsm: '170-185 gsm',
    best_for: 'Kaos komunitas, seragam kasual perusahaan, kaos brand premium.',
    price_modifier: 0,
  },
  {
    code: 'combed-20s',
    name: 'Cotton Combed 20s',
    category_suitability: ['kaos'],
    thickness: 'Tebal (190-210 gsm)',
    characteristics:
      'Paling tebal di lini combed, struktur kokoh, awet dicuci berulang kali.',
    gsm: '190-210 gsm',
    best_for: 'Kaos oversize, kaos kerja lapangan ringan, streetwear.',
    price_modifier: 0,
  },
  {
    code: 'cotton-bamboo',
    name: 'Cotton Bamboo 30s',
    category_suitability: ['kaos'],
    thickness: 'Ringan (150-160 gsm)',
    characteristics:
      'Campuran katun & serat bambu, super lembut, antibakteri alami, anti-bau, ekstra sejuk.',
    gsm: '150-160 gsm',
    best_for: 'Kaos eksklusif, executive gift, brand fashion sensitif kulit.',
    price_modifier: 0,
  },
  {
    code: 'lacoste-cvc',
    name: 'Lacoste CVC Pique',
    category_suitability: ['polo'],
    thickness: 'Sedang-Tebal (200-220 gsm)',
    characteristics:
      'Rajutan berpori segi enam khas polo, rapi, tidak mudah melar atau menyusut.',
    gsm: '200-220 gsm',
    best_for: 'Polo shirt seragam kantor, panitia event, komunitas otomotif.',
    price_modifier: 0,
  },
  {
    code: 'lacoste-cotton',
    name: 'Lacoste Cotton 100%',
    category_suitability: ['polo'],
    thickness: 'Tebal (210-230 gsm)',
    characteristics:
      'Lebih lembut dan lebih dingin dibanding CVC karena 100% katun.',
    gsm: '210-230 gsm',
    best_for:
      'Polo shirt premium, seragam hospitality & golf/corporate gift.',
    price_modifier: 0,
  },
  {
    code: 'american-drill',
    name: 'American Drill 1919',
    category_suitability: ['kemeja', 'seragam', 'totebag'],
    thickness: 'Tebal (220-240 gsm)',
    characteristics:
      'Tenunan twill diagonal kuat, tidak mudah kusut, tekstur tegas & profesional.',
    gsm: '220-240 gsm',
    best_for:
      'Kemeja PDH, seragam kerja, almamater ekonomis, dan totebag tebal.',
    price_modifier: 0,
  },
  {
    code: 'nagata-drill',
    name: 'Nagata / Japan Drill',
    category_suitability: ['kemeja', 'seragam'],
    thickness: 'Tebal (230-250 gsm)',
    characteristics:
      'Kadar katun tinggi, lebih adem dan halus dibanding American Drill, warna awet.',
    gsm: '230-250 gsm',
    best_for: 'Kemeja PDH/PDL premium, seragam organisasi, jas almamater.',
    price_modifier: 0,
  },
  {
    code: 'ripstop',
    name: 'Ripstop Kotak-Kotak',
    category_suitability: ['kemeja', 'seragam'],
    thickness: 'Sedang-Tebal (200-220 gsm)',
    characteristics:
      'Pola kotak penguat benang anti-sobek, ringan, cepat kering, tangguh di lapangan.',
    gsm: '200-220 gsm',
    best_for: 'Kemeja PDL outdoor, seragam teknik/tambang, wearpack ringan.',
    price_modifier: 0,
  },
  {
    code: 'cotton-fleece',
    name: 'Cotton Fleece',
    category_suitability: ['jaket'],
    thickness: 'Sangat Tebal (280-330 gsm)',
    characteristics:
      'Luar halus rata, dalam berbulu lembut & hangat, empuk serta nyaman.',
    gsm: '280-330 gsm',
    best_for: 'Hoodie pullover, zipper hoodie, crewneck, dan jaket varsity.',
    price_modifier: 0,
  },
  {
    code: 'baby-terry',
    name: 'Baby Terry',
    category_suitability: ['jaket'],
    thickness: 'Tebal (240-260 gsm)',
    characteristics:
      'Bagian dalam berloop (tidak berbulu tebal), lebih ringan dan tidak gerah.',
    gsm: '240-260 gsm',
    best_for: 'Sweater/hoodie harian untuk cuaca hangat & seragam santai.',
    price_modifier: 0,
  },
  {
    code: 'taslan-balon',
    name: 'Taslan / Parasut Micro',
    category_suitability: ['jaket'],
    thickness: 'Ringan (140-170 gsm)',
    characteristics:
      'Tahan angin (windproof) dan tahan percikan air (water-repellent), ringan.',
    gsm: '140-170 gsm',
    best_for: 'Jaket coach, bomber, jaket motor/touring, dan jaket outdoor.',
    price_modifier: 0,
  },
  {
    code: 'dryfit-milano',
    name: 'Dryfit Milano / Benzema',
    category_suitability: ['seragam'],
    thickness: 'Ringan (150-170 gsm)',
    characteristics:
      'Berpori zig-zag/heksagonal, sangat ringan, quick-dry, menyerap dan melepas keringat cepat.',
    gsm: '150-170 gsm',
    best_for: 'Jersey futsal, sepak bola, lari, sepeda, dan esports full print.',
    price_modifier: 0,
  },
  {
    code: 'canvas-marsoto',
    name: 'Canvas Marsoto / Twill',
    category_suitability: ['jaket', 'seragam', 'totebag'],
    thickness: 'Sangat Tebal (260-300 gsm)',
    characteristics:
      'Serat kanvas tebal, kokoh, dan bertekstur natural yang kuat menahan beban.',
    gsm: '260-300 gsm',
    best_for: 'Totebag seminar/brand, goodiebag, apron, dan jaket canvas.',
    price_modifier: 0,
  },
]

// Hanya untuk tampilan/metode fallback saat backend offline.
export const PRINT_METHODS = {
  polos: { id: 'polos', name: 'Polos (Tanpa Sablon/Bordir)', pricePerUnit: 0 },
  'sablon-rubber': {
    id: 'sablon-rubber',
    name: 'Sablon Rubber (1 Sisi)',
    pricePerUnit: 10000,
  },
  'sablon-dtf': {
    id: 'sablon-dtf',
    name: 'Sablon DTF Full Color (1 Sisi)',
    pricePerUnit: 12000,
  },
  'sablon-plastisol': {
    id: 'sablon-plastisol',
    name: 'Sablon Plastisol (1 Sisi)',
    pricePerUnit: 15000,
  },
  'sablon-discharge': {
    id: 'sablon-discharge',
    name: 'Sablon Discharge (1 Sisi)',
    pricePerUnit: 18000,
  },
  'bordir-standar': {
    id: 'bordir-standar',
    name: 'Bordir Komputer Standar (1-2 Titik)',
    pricePerUnit: 15000,
  },
  'bordir-timbul': {
    id: 'bordir-timbul',
    name: 'Bordir Komputer 3D / Timbul',
    pricePerUnit: 22000,
  },
  'full-sublim': {
    id: 'full-sublim',
    name: 'Printing Sublimasi Full Body',
    pricePerUnit: 20000,
  },
}

// Tier diskon kanonik backend (5/10/15/20%) untuk mode offline.
export const FALLBACK_DISCOUNT_TIERS = [
  { minQty: 1, maxQty: 11, discountPercent: 0, label: 'Di bawah MOQ (< 12 pcs)' },
  { minQty: 12, maxQty: 23, discountPercent: 0, label: 'Standar (12-23 pcs)' },
  { minQty: 24, maxQty: 49, discountPercent: 5, label: 'Grosir Tier 1 (24-49 pcs, Diskon 5%)' },
  { minQty: 50, maxQty: 99, discountPercent: 10, label: 'Grosir Tier 2 (50-99 pcs, Diskon 10%)' },
  { minQty: 100, maxQty: 249, discountPercent: 15, label: 'Korporat (100-249 pcs, Diskon 15%)' },
  { minQty: 250, maxQty: Infinity, discountPercent: 20, label: 'Partai Besar (250+ pcs, Diskon 20%)' },
]

export function getFallbackDiscountTier(quantity) {
  const qty = Number(quantity) || 0
  for (let index = FALLBACK_DISCOUNT_TIERS.length - 1; index >= 0; index -= 1) {
    if (qty >= FALLBACK_DISCOUNT_TIERS[index].minQty) {
      return FALLBACK_DISCOUNT_TIERS[index]
    }
  }
  return FALLBACK_DISCOUNT_TIERS[0]
}
