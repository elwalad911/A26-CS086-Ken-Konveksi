/**
 * SNAPSHOT CADANGAN KATALOG DATASET DS (admin panel)
 * ==================================================
 * Sumber kebenaran tetap backend/src/data/catalog.js (lewat API).
 * Fallback offline ini hanya dipakai bila backend tidak dapat dihubungi.
 * Berisi 3 kategori (Celana, Jaket, Kemeja), 30 produk DS, dan 16 bahan.
 * Semua URL gambar wajib lolos isUsableImageUrl (tanpa placehold.co).
 */

export const CATEGORY_LABELS = {
  "celana": "Celana",
  "jaket": "Jaket",
  "kemeja": "Kemeja"
};

export const CATEGORY_ORDER = [
  "Celana",
  "Jaket",
  "Kemeja"
];

export const CATEGORY_TEXT = {
  "Celana": "Celana panjang, pendek, jeans, chinos, boardshort, dan jorts",
  "Jaket": "Jaket fleece, denim, windbreaker, dan hoodie",
  "Kemeja": "Kemeja lengan pendek/panjang, drill, poplin, linen, dan PDH"
};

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
  Celana: 'pants-carpenter.jpg',
  Jaket: 'hoodie.jpg',
  Kemeja: 'shirt-white.jpg',
}

// Foto produk DS berasal dari Supabase Storage lewat API (image_url).
export const PRODUCT_IMAGES = {}

export function resolveProductImage(product) {
  const remote = product?.image_url
  if (isUsableImageUrl(remote)) return normalizeLocalImageUrl(remote.trim())
  if (!product?.slug) return null
  const slug = String(product.slug).trim().toLowerCase()
  const emptyKeys = Object.keys(PRODUCT_IMAGES)
  if (emptyKeys.length === 0) return null
  const local = PRODUCT_IMAGES[slug]
  return local && isUsableImageUrl(local) ? normalizeLocalImageUrl(local) : null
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
  return local && isUsableImageUrl(local) ? normalizeLocalImageUrl(local) : null
}

export const FALLBACK_PRODUCTS = [
  {
    "id": 1,
    "product_code": "PR001",
    "slug": "celana-canvas-carpenter",
    "name": "Carpenter – Canvas",
    "category": "celana",
    "category_name": "Celana",
    "model": "Carpenter",
    "material": "Canvas",
    "material_code": "canvas",
    "description": "Carpenter berbahan Canvas untuk kategori Celana.",
    "image_url": "",
    "base_price": 75000,
    "min_order": 12,
    "is_featured": false,
    "compatible_fabrics": [
      "canvas"
    ],
    "recommended_fabrics": [
      "Canvas"
    ],
    "fabric_prices": {
      "canvas": 75000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Carpenter",
      "Bahan Canvas",
      "Layanan: produksi"
    ],
    "aliases": [
      "pr001"
    ],
    "pricing_status": "terkunci"
  },
  {
    "id": 2,
    "product_code": "PR002",
    "slug": "celana-dryfit-pendek-bergaris",
    "name": "Pendek Bergaris – Dryfit",
    "category": "celana",
    "category_name": "Celana",
    "model": "Pendek Bergaris",
    "material": "Dryfit",
    "material_code": "dryfit",
    "description": "Pendek Bergaris berbahan Dryfit untuk kategori Celana.",
    "image_url": "",
    "base_price": 75000,
    "min_order": 12,
    "is_featured": false,
    "compatible_fabrics": [
      "dryfit"
    ],
    "recommended_fabrics": [
      "Dryfit"
    ],
    "fabric_prices": {
      "dryfit": 75000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Pendek Bergaris",
      "Bahan Dryfit",
      "Layanan: produksi"
    ],
    "aliases": [
      "pr002"
    ],
    "pricing_status": "terkunci"
  },
  {
    "id": 3,
    "product_code": "PR003",
    "slug": "celana-twill-boardshort-bersabuk",
    "name": "Boardshort Bersabuk – Twill",
    "category": "celana",
    "category_name": "Celana",
    "model": "Boardshort Bersabuk",
    "material": "Twill",
    "material_code": "twill",
    "description": "Boardshort Bersabuk berbahan Twill untuk kategori Celana.",
    "image_url": "",
    "base_price": 104000,
    "min_order": 1,
    "is_featured": true,
    "compatible_fabrics": [
      "twill"
    ],
    "recommended_fabrics": [
      "Twill"
    ],
    "fabric_prices": {
      "twill": 104000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 3,
    "estimated_days_max": 7,
    "highlights": [
      "Model Boardshort Bersabuk",
      "Bahan Twill",
      "Layanan: stok"
    ],
    "aliases": [
      "pr003"
    ],
    "pricing_status": "terkunci"
  },
  {
    "id": 4,
    "product_code": "PR004",
    "slug": "celana-denim-jeans-wash",
    "name": "Jeans Wash – Denim",
    "category": "celana",
    "category_name": "Celana",
    "model": "Jeans Wash",
    "material": "Denim",
    "material_code": "denim",
    "description": "Jeans Wash berbahan Denim untuk kategori Celana.",
    "image_url": "",
    "base_price": 125000,
    "min_order": 1,
    "is_featured": false,
    "compatible_fabrics": [
      "denim"
    ],
    "recommended_fabrics": [
      "Denim"
    ],
    "fabric_prices": {
      "denim": 125000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 3,
    "estimated_days_max": 7,
    "highlights": [
      "Model Jeans Wash",
      "Bahan Denim",
      "Layanan: stok"
    ],
    "aliases": [
      "pr004"
    ],
    "pricing_status": "terkunci"
  },
  {
    "id": 5,
    "product_code": "PR005",
    "slug": "celana-corduroy-jorts",
    "name": "Jorts – Corduroy",
    "category": "celana",
    "category_name": "Celana",
    "model": "Jorts",
    "material": "Corduroy",
    "material_code": "corduroy",
    "description": "Jorts berbahan Corduroy untuk kategori Celana.",
    "image_url": "",
    "base_price": 75000,
    "min_order": 12,
    "is_featured": false,
    "compatible_fabrics": [
      "corduroy"
    ],
    "recommended_fabrics": [
      "Corduroy"
    ],
    "fabric_prices": {
      "corduroy": 75000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Jorts",
      "Bahan Corduroy",
      "Layanan: produksi"
    ],
    "aliases": [
      "pr005"
    ],
    "pricing_status": "terkunci"
  },
  {
    "id": 6,
    "product_code": "PR006",
    "slug": "celana-fleece-jorts",
    "name": "Jorts – Fleece",
    "category": "celana",
    "category_name": "Celana",
    "model": "Jorts",
    "material": "Fleece",
    "material_code": "fleece",
    "description": "Jorts berbahan Fleece untuk kategori Celana.",
    "image_url": "",
    "base_price": 100000,
    "min_order": 1,
    "is_featured": false,
    "compatible_fabrics": [
      "fleece"
    ],
    "recommended_fabrics": [
      "Fleece"
    ],
    "fabric_prices": {
      "fleece": 100000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 3,
    "estimated_days_max": 7,
    "highlights": [
      "Model Jorts",
      "Bahan Fleece",
      "Layanan: stok"
    ],
    "aliases": [
      "pr006"
    ],
    "pricing_status": "perlu_konfirmasi"
  },
  {
    "id": 7,
    "product_code": "PR007",
    "slug": "celana-twill-boardshort-kargo",
    "name": "Boardshort Kargo – Twill",
    "category": "celana",
    "category_name": "Celana",
    "model": "Boardshort Kargo",
    "material": "Twill",
    "material_code": "twill",
    "description": "Boardshort Kargo berbahan Twill untuk kategori Celana.",
    "image_url": "",
    "base_price": 139000,
    "min_order": 12,
    "is_featured": true,
    "compatible_fabrics": [
      "twill"
    ],
    "recommended_fabrics": [
      "Twill"
    ],
    "fabric_prices": {
      "twill": 139000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Boardshort Kargo",
      "Bahan Twill",
      "Layanan: produksi"
    ],
    "aliases": [
      "pr007"
    ],
    "pricing_status": "perlu_konfirmasi"
  },
  {
    "id": 8,
    "product_code": "PR009",
    "slug": "jaket-parachute-windbreaker",
    "name": "Windbreaker – Parachute",
    "category": "jaket",
    "category_name": "Jaket",
    "model": "Windbreaker",
    "material": "Parachute",
    "material_code": "parachute",
    "description": "Windbreaker berbahan Parachute untuk kategori Jaket.",
    "image_url": "",
    "base_price": 130000,
    "min_order": 12,
    "is_featured": false,
    "compatible_fabrics": [
      "parachute"
    ],
    "recommended_fabrics": [
      "Parachute"
    ],
    "fabric_prices": {
      "parachute": 130000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Windbreaker",
      "Bahan Parachute",
      "Layanan: produksi"
    ],
    "aliases": [
      "pr009"
    ],
    "pricing_status": "estimasi_simulasi"
  },
  {
    "id": 9,
    "product_code": "PR010",
    "slug": "celana-canvas-boardshort-kargo",
    "name": "Boardshort Kargo – Canvas",
    "category": "celana",
    "category_name": "Celana",
    "model": "Boardshort Kargo",
    "material": "Canvas",
    "material_code": "canvas",
    "description": "Boardshort Kargo berbahan Canvas untuk kategori Celana.",
    "image_url": "",
    "base_price": 95000,
    "min_order": 12,
    "is_featured": false,
    "compatible_fabrics": [
      "canvas"
    ],
    "recommended_fabrics": [
      "Canvas"
    ],
    "fabric_prices": {
      "canvas": 95000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Boardshort Kargo",
      "Bahan Canvas",
      "Layanan: produksi"
    ],
    "aliases": [
      "pr010"
    ],
    "pricing_status": "terkunci"
  },
  {
    "id": 10,
    "product_code": "PR011",
    "slug": "celana-microfiber-boardshort",
    "name": "Boardshort – Microfiber",
    "category": "celana",
    "category_name": "Celana",
    "model": "Boardshort",
    "material": "Microfiber",
    "material_code": "microfiber",
    "description": "Boardshort berbahan Microfiber untuk kategori Celana.",
    "image_url": "",
    "base_price": 50000,
    "min_order": 12,
    "is_featured": false,
    "compatible_fabrics": [
      "microfiber"
    ],
    "recommended_fabrics": [
      "Microfiber"
    ],
    "fabric_prices": {
      "microfiber": 50000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Boardshort",
      "Bahan Microfiber",
      "Layanan: produksi, ongkos_proses"
    ],
    "aliases": [
      "pr011"
    ],
    "pricing_status": "terkunci"
  },
  {
    "id": 11,
    "product_code": "PR012",
    "slug": "celana-denim-spandex-cutbray-tali-samping",
    "name": "Cutbray Tali Samping – Denim Spandex",
    "category": "celana",
    "category_name": "Celana",
    "model": "Cutbray Tali Samping",
    "material": "Denim Spandex",
    "material_code": "denim-spandex",
    "description": "Cutbray Tali Samping berbahan Denim Spandex untuk kategori Celana.",
    "image_url": "",
    "base_price": 90000,
    "min_order": 12,
    "is_featured": false,
    "compatible_fabrics": [
      "denim-spandex"
    ],
    "recommended_fabrics": [
      "Denim Spandex"
    ],
    "fabric_prices": {
      "denim-spandex": 90000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Cutbray Tali Samping",
      "Bahan Denim Spandex",
      "Layanan: produksi"
    ],
    "aliases": [
      "pr012"
    ],
    "pricing_status": "terkunci"
  },
  {
    "id": 12,
    "product_code": "PR013",
    "slug": "celana-stretch-denim-cutbray-bersabuk",
    "name": "Cutbray Bersabuk – Stretch Denim",
    "category": "celana",
    "category_name": "Celana",
    "model": "Cutbray Bersabuk",
    "material": "Stretch Denim",
    "material_code": "stretch-denim",
    "description": "Cutbray Bersabuk berbahan Stretch Denim untuk kategori Celana.",
    "image_url": "",
    "base_price": 90000,
    "min_order": 12,
    "is_featured": false,
    "compatible_fabrics": [
      "stretch-denim"
    ],
    "recommended_fabrics": [
      "Stretch Denim"
    ],
    "fabric_prices": {
      "stretch-denim": 90000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Cutbray Bersabuk",
      "Bahan Stretch Denim",
      "Layanan: produksi"
    ],
    "aliases": [
      "pr013"
    ],
    "pricing_status": "terkunci"
  },
  {
    "id": 13,
    "product_code": "PR014",
    "slug": "celana-stretch-denim-cutbray-tali-depan",
    "name": "Cutbray Tali Depan – Stretch Denim",
    "category": "celana",
    "category_name": "Celana",
    "model": "Cutbray Tali Depan",
    "material": "Stretch Denim",
    "material_code": "stretch-denim",
    "description": "Cutbray Tali Depan berbahan Stretch Denim untuk kategori Celana.",
    "image_url": "",
    "base_price": 90000,
    "min_order": 12,
    "is_featured": false,
    "compatible_fabrics": [
      "stretch-denim"
    ],
    "recommended_fabrics": [
      "Stretch Denim"
    ],
    "fabric_prices": {
      "stretch-denim": 90000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Cutbray Tali Depan",
      "Bahan Stretch Denim",
      "Layanan: produksi"
    ],
    "aliases": [
      "pr014"
    ],
    "pricing_status": "terkunci"
  },
  {
    "id": 14,
    "product_code": "PR015",
    "slug": "celana-denim-jeans-benang-putih",
    "name": "Jeans Benang Putih – Denim",
    "category": "celana",
    "category_name": "Celana",
    "model": "Jeans Benang Putih",
    "material": "Denim",
    "material_code": "denim",
    "description": "Jeans Benang Putih berbahan Denim untuk kategori Celana.",
    "image_url": "",
    "base_price": 75000,
    "min_order": 12,
    "is_featured": false,
    "compatible_fabrics": [
      "denim"
    ],
    "recommended_fabrics": [
      "Denim"
    ],
    "fabric_prices": {
      "denim": 75000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Jeans Benang Putih",
      "Bahan Denim",
      "Layanan: produksi"
    ],
    "aliases": [
      "pr015"
    ],
    "pricing_status": "terkunci"
  },
  {
    "id": 15,
    "product_code": "PR016",
    "slug": "celana-twill-boardshort",
    "name": "Boardshort – Twill",
    "category": "celana",
    "category_name": "Celana",
    "model": "Boardshort",
    "material": "Twill",
    "material_code": "twill",
    "description": "Boardshort berbahan Twill untuk kategori Celana.",
    "image_url": "",
    "base_price": 95000,
    "min_order": 12,
    "is_featured": true,
    "compatible_fabrics": [
      "twill"
    ],
    "recommended_fabrics": [
      "Twill"
    ],
    "fabric_prices": {
      "twill": 95000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Boardshort",
      "Bahan Twill",
      "Layanan: produksi"
    ],
    "aliases": [
      "pr016"
    ],
    "pricing_status": "terkunci"
  },
  {
    "id": 16,
    "product_code": "PR017",
    "slug": "kemeja-cotton-poplin-lengan-pendek",
    "name": "Lengan Pendek – Cotton Poplin",
    "category": "kemeja",
    "category_name": "Kemeja",
    "model": "Lengan Pendek",
    "material": "Cotton Poplin",
    "material_code": "cotton-poplin",
    "description": "Lengan Pendek berbahan Cotton Poplin untuk kategori Kemeja.",
    "image_url": "",
    "base_price": 85000,
    "min_order": 12,
    "is_featured": false,
    "compatible_fabrics": [
      "cotton-poplin"
    ],
    "recommended_fabrics": [
      "Cotton Poplin"
    ],
    "fabric_prices": {
      "cotton-poplin": 85000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Lengan Pendek",
      "Bahan Cotton Poplin",
      "Layanan: produksi"
    ],
    "aliases": [
      "pr017"
    ],
    "pricing_status": "terkunci"
  },
  {
    "id": 17,
    "product_code": "PR018",
    "slug": "celana-terry-klasik",
    "name": "Klasik – Terry",
    "category": "celana",
    "category_name": "Celana",
    "model": "Klasik",
    "material": "Terry",
    "material_code": "terry",
    "description": "Klasik berbahan Terry untuk kategori Celana.",
    "image_url": "",
    "base_price": 100000,
    "min_order": 12,
    "is_featured": false,
    "compatible_fabrics": [
      "terry"
    ],
    "recommended_fabrics": [
      "Terry"
    ],
    "fabric_prices": {
      "terry": 100000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Klasik",
      "Bahan Terry",
      "Layanan: produksi"
    ],
    "aliases": [
      "pr018"
    ],
    "pricing_status": "terkunci"
  },
  {
    "id": 18,
    "product_code": "PR019",
    "slug": "jaket-denim-berkerah",
    "name": "Berkerah – Denim",
    "category": "jaket",
    "category_name": "Jaket",
    "model": "Berkerah",
    "material": "Denim",
    "material_code": "denim",
    "description": "Berkerah berbahan Denim untuk kategori Jaket.",
    "image_url": "",
    "base_price": 130000,
    "min_order": 12,
    "is_featured": false,
    "compatible_fabrics": [
      "denim"
    ],
    "recommended_fabrics": [
      "Denim"
    ],
    "fabric_prices": {
      "denim": 130000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Berkerah",
      "Bahan Denim",
      "Layanan: produksi"
    ],
    "aliases": [
      "pr019"
    ],
    "pricing_status": "terkunci"
  },
  {
    "id": 19,
    "product_code": "PR020",
    "slug": "celana-dryfit-pendek-lapis-jaring",
    "name": "Pendek Lapis Jaring – Dryfit",
    "category": "celana",
    "category_name": "Celana",
    "model": "Pendek Lapis Jaring",
    "material": "Dryfit",
    "material_code": "dryfit",
    "description": "Pendek Lapis Jaring berbahan Dryfit untuk kategori Celana.",
    "image_url": "",
    "base_price": 75000,
    "min_order": 12,
    "is_featured": false,
    "compatible_fabrics": [
      "dryfit"
    ],
    "recommended_fabrics": [
      "Dryfit"
    ],
    "fabric_prices": {
      "dryfit": 75000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Pendek Lapis Jaring",
      "Bahan Dryfit",
      "Layanan: ongkos_proses"
    ],
    "aliases": [
      "pr020"
    ],
    "pricing_status": "terkunci"
  },
  {
    "id": 20,
    "product_code": "PR022",
    "slug": "celana-nylon-boardshort-kargo",
    "name": "Boardshort Kargo – Nylon",
    "category": "celana",
    "category_name": "Celana",
    "model": "Boardshort Kargo",
    "material": "Nylon",
    "material_code": "nylon",
    "description": "Boardshort Kargo berbahan Nylon untuk kategori Celana.",
    "image_url": "",
    "base_price": 90000,
    "min_order": 1,
    "is_featured": false,
    "compatible_fabrics": [
      "nylon"
    ],
    "recommended_fabrics": [
      "Nylon"
    ],
    "fabric_prices": {
      "nylon": 90000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 3,
    "estimated_days_max": 7,
    "highlights": [
      "Model Boardshort Kargo",
      "Bahan Nylon",
      "Layanan: stok"
    ],
    "aliases": [
      "pr022"
    ],
    "pricing_status": "perlu_konfirmasi"
  },
  {
    "id": 21,
    "product_code": "PR023",
    "slug": "kemeja-drill-lengan-pendek",
    "name": "Lengan Pendek – Drill",
    "category": "kemeja",
    "category_name": "Kemeja",
    "model": "Lengan Pendek",
    "material": "Drill",
    "material_code": "drill",
    "description": "Lengan Pendek berbahan Drill untuk kategori Kemeja.",
    "image_url": "",
    "base_price": 100000,
    "min_order": 12,
    "is_featured": false,
    "compatible_fabrics": [
      "drill"
    ],
    "recommended_fabrics": [
      "Drill"
    ],
    "fabric_prices": {
      "drill": 100000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Lengan Pendek",
      "Bahan Drill",
      "Layanan: produksi"
    ],
    "aliases": [
      "pr023"
    ],
    "pricing_status": "terkunci"
  },
  {
    "id": 22,
    "product_code": "PR024",
    "slug": "jaket-fleece-klasik",
    "name": "Klasik – Fleece",
    "category": "jaket",
    "category_name": "Jaket",
    "model": "Klasik",
    "material": "Fleece",
    "material_code": "fleece",
    "description": "Klasik berbahan Fleece untuk kategori Jaket.",
    "image_url": "",
    "base_price": 164000,
    "min_order": 12,
    "is_featured": true,
    "compatible_fabrics": [
      "fleece"
    ],
    "recommended_fabrics": [
      "Fleece"
    ],
    "fabric_prices": {
      "fleece": 164000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Klasik",
      "Bahan Fleece",
      "Layanan: produksi"
    ],
    "aliases": [
      "pr024"
    ],
    "pricing_status": "terkunci"
  },
  {
    "id": 23,
    "product_code": "PR025",
    "slug": "jaket-fleece-hoodie-ritsleting",
    "name": "Hoodie Ritsleting – Fleece",
    "category": "jaket",
    "category_name": "Jaket",
    "model": "Hoodie Ritsleting",
    "material": "Fleece",
    "material_code": "fleece",
    "description": "Hoodie Ritsleting berbahan Fleece untuk kategori Jaket.",
    "image_url": "",
    "base_price": 173000,
    "min_order": 12,
    "is_featured": false,
    "compatible_fabrics": [
      "fleece"
    ],
    "recommended_fabrics": [
      "Fleece"
    ],
    "fabric_prices": {
      "fleece": 173000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Hoodie Ritsleting",
      "Bahan Fleece",
      "Layanan: produksi"
    ],
    "aliases": [
      "pr025"
    ],
    "pricing_status": "terkunci"
  },
  {
    "id": 24,
    "product_code": "PR026",
    "slug": "jaket-fleece-kerah-tinggi",
    "name": "Kerah Tinggi – Fleece",
    "category": "jaket",
    "category_name": "Jaket",
    "model": "Kerah Tinggi",
    "material": "Fleece",
    "material_code": "fleece",
    "description": "Kerah Tinggi berbahan Fleece untuk kategori Jaket.",
    "image_url": "",
    "base_price": 173000,
    "min_order": 12,
    "is_featured": false,
    "compatible_fabrics": [
      "fleece"
    ],
    "recommended_fabrics": [
      "Fleece"
    ],
    "fabric_prices": {
      "fleece": 173000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Kerah Tinggi",
      "Bahan Fleece",
      "Layanan: produksi"
    ],
    "aliases": [
      "pr026"
    ],
    "pricing_status": "terkunci"
  },
  {
    "id": 25,
    "product_code": "PR027",
    "slug": "kemeja-american-drill-lengan-panjang",
    "name": "Lengan Panjang – American drill",
    "category": "kemeja",
    "category_name": "Kemeja",
    "model": "Lengan Panjang",
    "material": "American drill",
    "material_code": "american-drill",
    "description": "Lengan Panjang berbahan American drill untuk kategori Kemeja.",
    "image_url": "",
    "base_price": 130000,
    "min_order": 12,
    "is_featured": false,
    "compatible_fabrics": [
      "american-drill"
    ],
    "recommended_fabrics": [
      "American drill"
    ],
    "fabric_prices": {
      "american-drill": 130000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Lengan Panjang",
      "Bahan American drill",
      "Layanan: produksi"
    ],
    "aliases": [
      "pr027"
    ],
    "pricing_status": "terkunci"
  },
  {
    "id": 26,
    "product_code": "PR028",
    "slug": "kemeja-linen-summer",
    "name": "Summer – Linen",
    "category": "kemeja",
    "category_name": "Kemeja",
    "model": "Summer",
    "material": "Linen",
    "material_code": "linen",
    "description": "Summer berbahan Linen untuk kategori Kemeja.",
    "image_url": "",
    "base_price": 150000,
    "min_order": 12,
    "is_featured": false,
    "compatible_fabrics": [
      "linen"
    ],
    "recommended_fabrics": [
      "Linen"
    ],
    "fabric_prices": {
      "linen": 150000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Summer",
      "Bahan Linen",
      "Layanan: produksi"
    ],
    "aliases": [
      "pr028"
    ],
    "pricing_status": "estimasi_pasar"
  },
  {
    "id": 27,
    "product_code": "PR029",
    "slug": "kemeja-american-drill-pdh",
    "name": "PDH – American drill",
    "category": "kemeja",
    "category_name": "Kemeja",
    "model": "PDH",
    "material": "American drill",
    "material_code": "american-drill",
    "description": "PDH berbahan American drill untuk kategori Kemeja.",
    "image_url": "",
    "base_price": 100000,
    "min_order": 12,
    "is_featured": true,
    "compatible_fabrics": [
      "american-drill"
    ],
    "recommended_fabrics": [
      "American drill"
    ],
    "fabric_prices": {
      "american-drill": 100000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model PDH",
      "Bahan American drill",
      "Layanan: produksi"
    ],
    "aliases": [
      "pr029"
    ],
    "pricing_status": "estimasi_pasar"
  },
  {
    "id": 28,
    "product_code": "PR030",
    "slug": "jaket-fleece-hoodie",
    "name": "Hoodie – Fleece",
    "category": "jaket",
    "category_name": "Jaket",
    "model": "Hoodie",
    "material": "Fleece",
    "material_code": "fleece",
    "description": "Hoodie berbahan Fleece untuk kategori Jaket.",
    "image_url": "",
    "base_price": 130000,
    "min_order": 12,
    "is_featured": false,
    "compatible_fabrics": [
      "fleece"
    ],
    "recommended_fabrics": [
      "Fleece"
    ],
    "fabric_prices": {
      "fleece": 130000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Hoodie",
      "Bahan Fleece",
      "Layanan: produksi"
    ],
    "aliases": [
      "pr030"
    ],
    "pricing_status": "terkunci"
  },
  {
    "id": 29,
    "product_code": "PR031",
    "slug": "kemeja-american-drill-seragam-hotel",
    "name": "Seragam Hotel – American drill",
    "category": "kemeja",
    "category_name": "Kemeja",
    "model": "Seragam Hotel",
    "material": "American drill",
    "material_code": "american-drill",
    "description": "Seragam Hotel berbahan American drill untuk kategori Kemeja.",
    "image_url": "",
    "base_price": 135000,
    "min_order": 12,
    "is_featured": true,
    "compatible_fabrics": [
      "american-drill"
    ],
    "recommended_fabrics": [
      "American drill"
    ],
    "fabric_prices": {
      "american-drill": 135000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Seragam Hotel",
      "Bahan American drill",
      "Layanan: produksi"
    ],
    "aliases": [
      "pr031"
    ],
    "pricing_status": "estimasi_pasar"
  },
  {
    "id": 30,
    "product_code": "PR033",
    "slug": "celana-twill-chinos",
    "name": "Chinos – Twill",
    "category": "celana",
    "category_name": "Celana",
    "model": "Chinos",
    "material": "Twill",
    "material_code": "twill",
    "description": "Chinos berbahan Twill untuk kategori Celana.",
    "image_url": "",
    "base_price": 75000,
    "min_order": 12,
    "is_featured": false,
    "compatible_fabrics": [
      "twill"
    ],
    "recommended_fabrics": [
      "Twill"
    ],
    "fabric_prices": {
      "twill": 75000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "supports_zipper": false,
    "estimated_days_min": 14,
    "estimated_days_max": 21,
    "highlights": [
      "Model Chinos",
      "Bahan Twill",
      "Layanan: produksi"
    ],
    "aliases": [
      "pr033"
    ],
    "pricing_status": "estimasi_faq"
  }
].map((product) => ({
  ...product,
  img: resolveProductImage(product),
}));

export const FALLBACK_CATEGORIES = CATEGORY_ORDER.map((label) => ({
  name: label,
  label,
  text: CATEGORY_TEXT[label] ?? '',
  img: resolveCategoryImage(label),
}));

export const FALLBACK_FABRICS = [
  {
    "id": 1,
    "code": "american-drill",
    "name": "American drill",
    "category_suitability": [
      "kemeja"
    ],
    "thickness": "",
    "characteristics": "Bahan American drill untuk produk Kemeja.",
    "gsm": "",
    "best_for": "Lengan Panjang, PDH, Seragam Hotel",
    "price_modifier": 0
  },
  {
    "id": 2,
    "code": "canvas",
    "name": "Canvas",
    "category_suitability": [
      "celana"
    ],
    "thickness": "",
    "characteristics": "Bahan Canvas untuk produk Celana.",
    "gsm": "",
    "best_for": "Boardshort Kargo, Carpenter",
    "price_modifier": 0
  },
  {
    "id": 3,
    "code": "corduroy",
    "name": "Corduroy",
    "category_suitability": [
      "celana"
    ],
    "thickness": "",
    "characteristics": "Bahan Corduroy untuk produk Celana.",
    "gsm": "",
    "best_for": "Jorts",
    "price_modifier": 0
  },
  {
    "id": 4,
    "code": "cotton-poplin",
    "name": "Cotton Poplin",
    "category_suitability": [
      "kemeja"
    ],
    "thickness": "",
    "characteristics": "Bahan Cotton Poplin untuk produk Kemeja.",
    "gsm": "",
    "best_for": "Lengan Pendek",
    "price_modifier": 0
  },
  {
    "id": 5,
    "code": "denim",
    "name": "Denim",
    "category_suitability": [
      "celana",
      "jaket"
    ],
    "thickness": "",
    "characteristics": "Bahan Denim untuk produk Celana, Jaket.",
    "gsm": "",
    "best_for": "Jeans Benang Putih, Jeans Wash, Berkerah",
    "price_modifier": 0
  },
  {
    "id": 6,
    "code": "denim-spandex",
    "name": "Denim Spandex",
    "category_suitability": [
      "celana"
    ],
    "thickness": "",
    "characteristics": "Bahan Denim Spandex untuk produk Celana.",
    "gsm": "",
    "best_for": "Cutbray Tali Samping",
    "price_modifier": 0
  },
  {
    "id": 7,
    "code": "drill",
    "name": "Drill",
    "category_suitability": [
      "kemeja"
    ],
    "thickness": "",
    "characteristics": "Bahan Drill untuk produk Kemeja.",
    "gsm": "",
    "best_for": "Lengan Pendek",
    "price_modifier": 0
  },
  {
    "id": 8,
    "code": "dryfit",
    "name": "Dryfit",
    "category_suitability": [
      "celana"
    ],
    "thickness": "",
    "characteristics": "Bahan Dryfit untuk produk Celana.",
    "gsm": "",
    "best_for": "Pendek Bergaris, Pendek Lapis Jaring",
    "price_modifier": 0
  },
  {
    "id": 9,
    "code": "fleece",
    "name": "Fleece",
    "category_suitability": [
      "celana",
      "jaket"
    ],
    "thickness": "",
    "characteristics": "Bahan Fleece untuk produk Celana, Jaket.",
    "gsm": "",
    "best_for": "Jorts, Hoodie, Hoodie Ritsleting, Kerah Tinggi, Klasik",
    "price_modifier": 0
  },
  {
    "id": 10,
    "code": "linen",
    "name": "Linen",
    "category_suitability": [
      "kemeja"
    ],
    "thickness": "",
    "characteristics": "Bahan Linen untuk produk Kemeja.",
    "gsm": "",
    "best_for": "Summer",
    "price_modifier": 0
  },
  {
    "id": 11,
    "code": "microfiber",
    "name": "Microfiber",
    "category_suitability": [
      "celana"
    ],
    "thickness": "",
    "characteristics": "Bahan Microfiber untuk produk Celana.",
    "gsm": "",
    "best_for": "Boardshort",
    "price_modifier": 0
  },
  {
    "id": 12,
    "code": "nylon",
    "name": "Nylon",
    "category_suitability": [
      "celana"
    ],
    "thickness": "",
    "characteristics": "Bahan Nylon untuk produk Celana.",
    "gsm": "",
    "best_for": "Boardshort Kargo",
    "price_modifier": 0
  },
  {
    "id": 13,
    "code": "parachute",
    "name": "Parachute",
    "category_suitability": [
      "jaket"
    ],
    "thickness": "",
    "characteristics": "Bahan Parachute untuk produk Jaket.",
    "gsm": "",
    "best_for": "Windbreaker",
    "price_modifier": 0
  },
  {
    "id": 14,
    "code": "stretch-denim",
    "name": "Stretch Denim",
    "category_suitability": [
      "celana"
    ],
    "thickness": "",
    "characteristics": "Bahan Stretch Denim untuk produk Celana.",
    "gsm": "",
    "best_for": "Cutbray Bersabuk, Cutbray Tali Depan",
    "price_modifier": 0
  },
  {
    "id": 15,
    "code": "terry",
    "name": "Terry",
    "category_suitability": [
      "celana"
    ],
    "thickness": "",
    "characteristics": "Bahan Terry untuk produk Celana.",
    "gsm": "",
    "best_for": "Klasik",
    "price_modifier": 0
  },
  {
    "id": 16,
    "code": "twill",
    "name": "Twill",
    "category_suitability": [
      "celana"
    ],
    "thickness": "",
    "characteristics": "Bahan Twill untuk produk Celana.",
    "gsm": "",
    "best_for": "Boardshort, Boardshort Bersabuk, Boardshort Kargo, Chinos",
    "price_modifier": 0
  }
];

export const PRINT_METHODS = {
  "polos": {
    "id": "polos",
    "name": "Polos (Tanpa Bordir)",
    "pricePerUnit": 0,
    "minRecommendedQty": 1,
    "description": "Produk tanpa tambahan jasa bordir."
  },
  "bordir-standar": {
    "id": "bordir-standar",
    "name": "Bordir Komputer (Rp15.000/pcs + file desain)",
    "pricePerUnit": 15000,
    "minRecommendedQty": 12,
    "description": "Jasa bordir Rp15.000/pcs dan biaya file Rp35.000/desain untuk pesanan 1–100 pcs (gratis mulai 101 pcs)."
  }
};

export const FALLBACK_DISCOUNT_TIERS = [
  {
    "minQty": 1,
    "maxQty": null,
    "discountPercent": 0,
    "estimatedDays": "14-21 hari kerja",
    "label": "Tarif dataset DS (tanpa diskon volume)"
  }
];

export function getFallbackDiscountTier(quantity) {
  const qty = Number(quantity) || 0
  for (let index = FALLBACK_DISCOUNT_TIERS.length - 1; index >= 0; index -= 1) {
    const tier = FALLBACK_DISCOUNT_TIERS[index]
    if (qty >= tier.minQty && (tier.maxQty == null || qty <= tier.maxQty)) {
      return tier
    }
  }
  return FALLBACK_DISCOUNT_TIERS[0]
}
