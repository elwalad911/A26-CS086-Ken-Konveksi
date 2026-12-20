/**
 * SNAPSHOT CADANGAN KATALOG DATASET DS (frontend)
 * ===============================================
 * Sumber kebenaran tetap backend/src/data/catalog.js (lewat API /products,
 * /fabrics). Snapshot ini hanya dipakai bila backend sedang offline.
 * Berisi 3 kategori DS (Celana, Jaket, Kemeja), 30 produk DS, dan 16 bahan.
 * URL gambar dari API (Supabase Storage HTTPS) diprioritaskan dan divalidasi
 * ketat oleh isUsableImageUrl; tidak ada URL placeholder.
 */

export const CATEGORY_LABELS = {
  "celana": "Celana",
  "jaket": "Jaket",
  "kemeja": "Kemeja"
}

export const CATEGORY_ORDER = [
  "Celana",
  "Jaket",
  "Kemeja"
]

export const CATEGORY_TEXT = {
  "Celana": "Celana panjang, pendek, jeans, chinos, boardshort, dan jorts",
  "Jaket": "Jaket fleece, denim, windbreaker, dan hoodie",
  "Kemeja": "Kemeja lengan pendek/panjang, drill, poplin, linen, dan PDH"
}

export const PRICING_STATUS_LABELS = {
  "terkunci": "Harga acuan terkunci",
  "perlu_konfirmasi": "Perlu konfirmasi",
  "estimasi_faq": "Estimasi FAQ",
  "estimasi_simulasi": "Estimasi simulasi",
  "estimasi_pasar": "Estimasi pasar"
}

export const SERVICE_TYPE_LABELS = {
  "produksi": "Produksi custom",
  "stok": "Pembelian stok",
  "ongkos_proses": "Ongkos proses",
  "jasa_bordir": "Jasa bordir",
  "file_bordir": "Pembuatan file bordir"
}

export const MATERIAL_PROVIDER_LABELS = {
  "konveksi": "Bahan dari konveksi",
  "pelanggan": "Bahan dari pelanggan",
  "tidak_tercatat": "Penyedia bahan belum tercatat",
  "semua": "Semua penyedia bahan"
}

export const EMBROIDERY_PRICING = {
  "servicePricePerPcs": 15000,
  "filePricePerDesignUnder100": 35000,
  "freeFileThreshold": 101
}

const BLOCKED_HOST_PATTERNS = [/placehold/i, /placeholder\.com$/i]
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
  if (/\s/.test(url)) return false

  if (/^https?:\/\//i.test(url)) {
    try {
      const parsed = new URL(url)
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false
      if (!parsed.hostname) return false
      return !BLOCKED_HOST_PATTERNS.some((pattern) => pattern.test(parsed.hostname))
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
  "Celana": "pants-carpenter.jpg",
  "Jaket": "hoodie.jpg",
  "Kemeja": "shirt-white.jpg"
}

// Foto produk DS diutamakan dari API (image_url Supabase Storage HTTPS).
// Mapping lokal ini hanya cadangan tampilan saat backend offline.
export const PRODUCT_IMAGES = {
  "celana-canvas-carpenter": "pants-carpenter.jpg",
  "celana-twill-chinos": "chinos.jpg",
  "celana-twill-boardshort": "chinos.jpg",
  "celana-twill-boardshort-kargo": "pants-carpenter.jpg",
  "celana-twill-boardshort-bersabuk": "chinos.jpg",
  "jaket-fleece-hoodie": "hoodie.jpg",
  "jaket-fleece-hoodie-ritsleting": "hoodie.jpg",
  "jaket-fleece-klasik": "hoodie.jpg",
  "jaket-fleece-kerah-tinggi": "hoodie.jpg",
  "jaket-parachute-windbreaker": "windbreaker.jpg",
  "kemeja-american-drill-lengan-panjang": "shirt-black.jpg",
  "kemeja-american-drill-pdh": "shirt-white.jpg",
  "kemeja-american-drill-seragam-hotel": "shirt-white.jpg",
  "kemeja-cotton-poplin-lengan-pendek": "shirt-white.jpg",
  "kemeja-drill-lengan-pendek": "shirt-black.jpg",
  "kemeja-linen-summer": "shirt-white.jpg"
}

export function resolveProductImage(product) {
  const remote = product?.image_url
  if (isUsableImageUrl(remote)) return normalizeLocalImageUrl(remote.trim())

  const local = product?.slug ? PRODUCT_IMAGES[product.slug] : null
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

export function getPricingStatusLabel(status) {
  return PRICING_STATUS_LABELS[status] ?? null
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
    "base_price": 75000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1Kn3NPJRtmnn7KXBBsBefISQm8cPtuLXY/view?usp=drive_link",
    "drive_file_id": "1Kn3NPJRtmnn7KXBBsBefISQm8cPtuLXY",
    "recommended_fabrics": [
      "Canvas"
    ],
    "is_featured": false,
    "moq": 12,
    "compatible_fabrics": [
      "canvas"
    ],
    "fabric_prices": {
      "canvas": 75000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL004",
        "component_name": "Celana Carpenter – Canvas",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "pelanggan",
        "material_provider_label": "Bahan dari pelanggan",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 75000,
        "max_unit_price": 75000,
        "unit": "pcs",
        "status_rule": "terkunci",
        "status_label": "Harga acuan terkunci",
        "requires_confirmation": false,
        "notes": "Acuan produksi 16 pcs dengan bahan pelanggan."
      }
    ],
    "pricing_status": "terkunci",
    "service_types": [
      "produksi"
    ]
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
    "base_price": 75000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1qVYlkGokBfqV_NMz5N1YbrS4bqQXl34J/view?usp=drive_link",
    "drive_file_id": "1qVYlkGokBfqV_NMz5N1YbrS4bqQXl34J",
    "recommended_fabrics": [
      "Dryfit"
    ],
    "is_featured": false,
    "moq": 12,
    "compatible_fabrics": [
      "dryfit"
    ],
    "fabric_prices": {
      "dryfit": 75000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL005",
        "component_name": "Celana Pendek Bergaris – Dryfit",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "pelanggan",
        "material_provider_label": "Bahan dari pelanggan",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 75000,
        "max_unit_price": 75000,
        "unit": "pcs",
        "status_rule": "terkunci",
        "status_label": "Harga acuan terkunci",
        "requires_confirmation": false,
        "notes": "Acuan produksi 20 pcs dengan bahan pelanggan."
      }
    ],
    "pricing_status": "terkunci",
    "service_types": [
      "produksi"
    ]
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
    "base_price": 104000,
    "min_order": 1,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1nDcF_4FL0PKDCuj6O-JDRZCgcZUcatJI/view?usp=drive_link",
    "drive_file_id": "1nDcF_4FL0PKDCuj6O-JDRZCgcZUcatJI",
    "recommended_fabrics": [
      "Twill"
    ],
    "is_featured": true,
    "moq": 1,
    "compatible_fabrics": [
      "twill"
    ],
    "fabric_prices": {
      "twill": 104000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL006",
        "component_name": "Celana Boardshort Bersabuk – Twill",
        "service_type": "stok",
        "service_type_label": "Pembelian stok",
        "material_provider": "konveksi",
        "material_provider_label": "Bahan dari konveksi",
        "min_quantity": 1,
        "max_quantity": 99999,
        "min_unit_price": 104000,
        "max_unit_price": 104000,
        "unit": "pcs",
        "status_rule": "terkunci",
        "status_label": "Harga acuan terkunci",
        "requires_confirmation": false,
        "notes": "Harga produk jadi saat stok tersedia."
      }
    ],
    "pricing_status": "terkunci",
    "service_types": [
      "stok"
    ]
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
    "base_price": 125000,
    "min_order": 1,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/119HBcW_E0clIefE3_w0jYkXRCEzAwc1P/view?usp=drive_link",
    "drive_file_id": "119HBcW_E0clIefE3_w0jYkXRCEzAwc1P",
    "recommended_fabrics": [
      "Denim"
    ],
    "is_featured": false,
    "moq": 1,
    "compatible_fabrics": [
      "denim"
    ],
    "fabric_prices": {
      "denim": 125000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL007",
        "component_name": "Celana Jeans Wash – Denim",
        "service_type": "stok",
        "service_type_label": "Pembelian stok",
        "material_provider": "konveksi",
        "material_provider_label": "Bahan dari konveksi",
        "min_quantity": 1,
        "max_quantity": 99999,
        "min_unit_price": 125000,
        "max_unit_price": 125000,
        "unit": "pcs",
        "status_rule": "terkunci",
        "status_label": "Harga acuan terkunci",
        "requires_confirmation": false,
        "notes": "Harga produk jadi saat stok tersedia."
      }
    ],
    "pricing_status": "terkunci",
    "service_types": [
      "stok"
    ]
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
    "base_price": 75000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1WgRACNo6ErHK31i-g36cwHYk4AF-E2QL/view?usp=drive_link",
    "drive_file_id": "1WgRACNo6ErHK31i-g36cwHYk4AF-E2QL",
    "recommended_fabrics": [
      "Corduroy"
    ],
    "is_featured": false,
    "moq": 12,
    "compatible_fabrics": [
      "corduroy"
    ],
    "fabric_prices": {
      "corduroy": 75000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL008",
        "component_name": "Celana Jorts – Corduroy",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "pelanggan",
        "material_provider_label": "Bahan dari pelanggan",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 75000,
        "max_unit_price": 75000,
        "unit": "pcs",
        "status_rule": "terkunci",
        "status_label": "Harga acuan terkunci",
        "requires_confirmation": false,
        "notes": "Acuan produksi 22 pcs dengan bahan pelanggan."
      }
    ],
    "pricing_status": "terkunci",
    "service_types": [
      "produksi"
    ]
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
    "base_price": 100000,
    "min_order": 1,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1-zzSYGrEvdUgHdXfxRQh9onWq-m8pGxb/view?usp=drive_link",
    "drive_file_id": "1-zzSYGrEvdUgHdXfxRQh9onWq-m8pGxb",
    "recommended_fabrics": [
      "Fleece"
    ],
    "is_featured": false,
    "moq": 1,
    "compatible_fabrics": [
      "fleece"
    ],
    "fabric_prices": {
      "fleece": 100000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL009",
        "component_name": "Celana Jorts – Fleece",
        "service_type": "stok",
        "service_type_label": "Pembelian stok",
        "material_provider": "konveksi",
        "material_provider_label": "Bahan dari konveksi",
        "min_quantity": 1,
        "max_quantity": 99999,
        "min_unit_price": 100000,
        "max_unit_price": 100000,
        "unit": "pcs",
        "status_rule": "perlu_konfirmasi",
        "status_label": "Perlu konfirmasi",
        "requires_confirmation": true,
        "notes": "Acuan stok 9 pcs. Konfirmasi bahan karena nota menyebut Twill dan katalog mencantumkan Fleece."
      }
    ],
    "pricing_status": "perlu_konfirmasi",
    "service_types": [
      "stok"
    ]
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
    "base_price": 139000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1JtAPks1Cn67_-zpZCnYFTRpvh586W4P2/view?usp=drive_link",
    "drive_file_id": "1JtAPks1Cn67_-zpZCnYFTRpvh586W4P2",
    "recommended_fabrics": [
      "Twill"
    ],
    "is_featured": true,
    "moq": 12,
    "compatible_fabrics": [
      "twill"
    ],
    "fabric_prices": {
      "twill": 139000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL010",
        "component_name": "Celana Boardshort Kargo – Twill",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "konveksi",
        "material_provider_label": "Bahan dari konveksi",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 139000,
        "max_unit_price": 139000,
        "unit": "pcs",
        "status_rule": "perlu_konfirmasi",
        "status_label": "Perlu konfirmasi",
        "requires_confirmation": true,
        "notes": "Acuan produksi 303 pcs. Konfirmasi bahan karena nota menyebut Terry dan katalog mencantumkan Twill."
      }
    ],
    "pricing_status": "perlu_konfirmasi",
    "service_types": [
      "produksi"
    ]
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
    "base_price": 130000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1JMbXC2q_tQNdQq0Rwo0SqAjGiHKxrrN3/view?usp=drive_link",
    "drive_file_id": "1JMbXC2q_tQNdQq0Rwo0SqAjGiHKxrrN3",
    "recommended_fabrics": [
      "Parachute"
    ],
    "is_featured": false,
    "moq": 12,
    "compatible_fabrics": [
      "parachute"
    ],
    "fabric_prices": {
      "parachute": 130000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL023",
        "component_name": "Jaket Windbreaker – Parachute",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "tidak_tercatat",
        "material_provider_label": "Penyedia bahan belum tercatat",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 130000,
        "max_unit_price": 130000,
        "unit": "pcs",
        "status_rule": "estimasi_simulasi",
        "status_label": "Estimasi simulasi",
        "requires_confirmation": true,
        "notes": "Gunakan Rp130.000/pcs untuk simulasi, sesuai nota 30 pcs. Nota 35 pcs mencatat Rp120.000/pcs. Harga akhir dikonfirmasi owner."
      }
    ],
    "pricing_status": "estimasi_simulasi",
    "service_types": [
      "produksi"
    ]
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
    "base_price": 95000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1tsbbOztIdhNqlAguOz1z1YJQEWRutEJp/view?usp=drive_link",
    "drive_file_id": "1tsbbOztIdhNqlAguOz1z1YJQEWRutEJp",
    "recommended_fabrics": [
      "Canvas"
    ],
    "is_featured": false,
    "moq": 12,
    "compatible_fabrics": [
      "canvas"
    ],
    "fabric_prices": {
      "canvas": 95000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL011",
        "component_name": "Celana Boardshort Kargo – Canvas",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "pelanggan",
        "material_provider_label": "Bahan dari pelanggan",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 95000,
        "max_unit_price": 95000,
        "unit": "pcs",
        "status_rule": "terkunci",
        "status_label": "Harga acuan terkunci",
        "requires_confirmation": false,
        "notes": "Acuan produksi 150 pcs dengan bahan pelanggan."
      }
    ],
    "pricing_status": "terkunci",
    "service_types": [
      "produksi"
    ]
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
    "base_price": 50000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1OKkU0JLmx0LlV9NAQ9E8-mbIBdxABHRP/view?usp=drive_link",
    "drive_file_id": "1OKkU0JLmx0LlV9NAQ9E8-mbIBdxABHRP",
    "recommended_fabrics": [
      "Microfiber"
    ],
    "is_featured": false,
    "moq": 12,
    "compatible_fabrics": [
      "microfiber"
    ],
    "fabric_prices": {
      "microfiber": 50000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL012",
        "component_name": "Celana Boardshort – Microfiber (Produksi)",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "pelanggan",
        "material_provider_label": "Bahan dari pelanggan",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 95000,
        "max_unit_price": 95000,
        "unit": "pcs",
        "status_rule": "terkunci",
        "status_label": "Harga acuan terkunci",
        "requires_confirmation": false,
        "notes": "Acuan dua pesanan produksi, masing-masing 32 pcs dan 50 pcs, dengan bahan pelanggan."
      },
      {
        "rule_code": "RL013",
        "component_name": "Celana Boardshort – Microfiber (Ongkos Proses)",
        "service_type": "ongkos_proses",
        "service_type_label": "Ongkos proses",
        "material_provider": "pelanggan",
        "material_provider_label": "Bahan dari pelanggan",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 50000,
        "max_unit_price": 50000,
        "unit": "pcs",
        "status_rule": "terkunci",
        "status_label": "Harga acuan terkunci",
        "requires_confirmation": false,
        "notes": "Ongkos jahit atau proses parsial. Acuan historis 6 pcs."
      }
    ],
    "pricing_status": "terkunci",
    "service_types": [
      "produksi",
      "ongkos_proses"
    ]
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
    "base_price": 90000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1AxGyp09Wa-TKXInrqua1_FOX7NtVSUbC/view?usp=drive_link",
    "drive_file_id": "1AxGyp09Wa-TKXInrqua1_FOX7NtVSUbC",
    "recommended_fabrics": [
      "Denim Spandex"
    ],
    "is_featured": false,
    "moq": 12,
    "compatible_fabrics": [
      "denim-spandex"
    ],
    "fabric_prices": {
      "denim-spandex": 90000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL014",
        "component_name": "Celana Cutbray Tali Samping – Denim Spandex",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "pelanggan",
        "material_provider_label": "Bahan dari pelanggan",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 90000,
        "max_unit_price": 90000,
        "unit": "pcs",
        "status_rule": "terkunci",
        "status_label": "Harga acuan terkunci",
        "requires_confirmation": false,
        "notes": "Acuan produksi dengan bahan pelanggan."
      }
    ],
    "pricing_status": "terkunci",
    "service_types": [
      "produksi"
    ]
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
    "base_price": 90000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1u_mRKNwwrzw0EDuEpCDA0qnJLs3GO2Ch/view?usp=drive_link",
    "drive_file_id": "1u_mRKNwwrzw0EDuEpCDA0qnJLs3GO2Ch",
    "recommended_fabrics": [
      "Stretch Denim"
    ],
    "is_featured": false,
    "moq": 12,
    "compatible_fabrics": [
      "stretch-denim"
    ],
    "fabric_prices": {
      "stretch-denim": 90000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL015",
        "component_name": "Celana Cutbray Bersabuk – Stretch Denim",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "pelanggan",
        "material_provider_label": "Bahan dari pelanggan",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 90000,
        "max_unit_price": 90000,
        "unit": "pcs",
        "status_rule": "terkunci",
        "status_label": "Harga acuan terkunci",
        "requires_confirmation": false,
        "notes": "Acuan produksi 13 pcs dengan bahan pelanggan."
      }
    ],
    "pricing_status": "terkunci",
    "service_types": [
      "produksi"
    ]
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
    "base_price": 90000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1Cmz6epHhxtEo8ok3SnTaoW1_4qhvf5Ug/view?usp=drive_link",
    "drive_file_id": "1Cmz6epHhxtEo8ok3SnTaoW1_4qhvf5Ug",
    "recommended_fabrics": [
      "Stretch Denim"
    ],
    "is_featured": false,
    "moq": 12,
    "compatible_fabrics": [
      "stretch-denim"
    ],
    "fabric_prices": {
      "stretch-denim": 90000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL016",
        "component_name": "Celana Cutbray Tali Depan – Stretch Denim",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "pelanggan",
        "material_provider_label": "Bahan dari pelanggan",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 90000,
        "max_unit_price": 90000,
        "unit": "pcs",
        "status_rule": "terkunci",
        "status_label": "Harga acuan terkunci",
        "requires_confirmation": false,
        "notes": "Acuan produksi 13 pcs dengan bahan pelanggan."
      }
    ],
    "pricing_status": "terkunci",
    "service_types": [
      "produksi"
    ]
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
    "base_price": 75000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/191f8L1hnfV-4lzg3CZKroWLLZbufzsDE/view?usp=drive_link",
    "drive_file_id": "191f8L1hnfV-4lzg3CZKroWLLZbufzsDE",
    "recommended_fabrics": [
      "Denim"
    ],
    "is_featured": false,
    "moq": 12,
    "compatible_fabrics": [
      "denim"
    ],
    "fabric_prices": {
      "denim": 75000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL017",
        "component_name": "Celana Jeans Benang Putih – Denim",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "pelanggan",
        "material_provider_label": "Bahan dari pelanggan",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 75000,
        "max_unit_price": 75000,
        "unit": "pcs",
        "status_rule": "terkunci",
        "status_label": "Harga acuan terkunci",
        "requires_confirmation": false,
        "notes": "Acuan produksi 21 pcs dengan bahan pelanggan."
      }
    ],
    "pricing_status": "terkunci",
    "service_types": [
      "produksi"
    ]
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
    "base_price": 95000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1HRIUdh9UVpeqNQm3S-hqk665euaeUzcl/view?usp=drive_link",
    "drive_file_id": "1HRIUdh9UVpeqNQm3S-hqk665euaeUzcl",
    "recommended_fabrics": [
      "Twill"
    ],
    "is_featured": true,
    "moq": 12,
    "compatible_fabrics": [
      "twill"
    ],
    "fabric_prices": {
      "twill": 95000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL018",
        "component_name": "Celana Boardshort – Twill",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "pelanggan",
        "material_provider_label": "Bahan dari pelanggan",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 95000,
        "max_unit_price": 95000,
        "unit": "pcs",
        "status_rule": "terkunci",
        "status_label": "Harga acuan terkunci",
        "requires_confirmation": false,
        "notes": "Acuan produksi 33 pcs dengan bahan pelanggan."
      }
    ],
    "pricing_status": "terkunci",
    "service_types": [
      "produksi"
    ]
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
    "base_price": 85000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1WP4clGe1HVR5ax9cnh2KuMRVh4Ksvv1G/view?usp=drive_link",
    "drive_file_id": "1WP4clGe1HVR5ax9cnh2KuMRVh4Ksvv1G",
    "recommended_fabrics": [
      "Cotton Poplin"
    ],
    "is_featured": false,
    "moq": 12,
    "compatible_fabrics": [
      "cotton-poplin"
    ],
    "fabric_prices": {
      "cotton-poplin": 85000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL030",
        "component_name": "Kemeja Lengan Pendek – Cotton Poplin (Bahan Konveksi)",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "konveksi",
        "material_provider_label": "Bahan dari konveksi",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 100000,
        "max_unit_price": 110000,
        "unit": "pcs",
        "status_rule": "terkunci",
        "status_label": "Harga acuan terkunci",
        "requires_confirmation": false,
        "notes": "Tarif simulasi termasuk bahan dari konveksi."
      },
      {
        "rule_code": "RL031",
        "component_name": "Kemeja Lengan Pendek – Cotton Poplin (Bahan Pelanggan)",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "pelanggan",
        "material_provider_label": "Bahan dari pelanggan",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 85000,
        "max_unit_price": 85000,
        "unit": "pcs",
        "status_rule": "terkunci",
        "status_label": "Harga acuan terkunci",
        "requires_confirmation": false,
        "notes": "Ongkos produksi saat kain disediakan pelanggan. Acuan 34 pcs."
      }
    ],
    "pricing_status": "terkunci",
    "service_types": [
      "produksi"
    ]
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
    "base_price": 100000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1kPfHhZoxaKaC94ynbCizcDIN0l3kckAD/view?usp=drive_link",
    "drive_file_id": "1kPfHhZoxaKaC94ynbCizcDIN0l3kckAD",
    "recommended_fabrics": [
      "Terry"
    ],
    "is_featured": false,
    "moq": 12,
    "compatible_fabrics": [
      "terry"
    ],
    "fabric_prices": {
      "terry": 100000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL019",
        "component_name": "Celana Klasik – Terry",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "konveksi",
        "material_provider_label": "Bahan dari konveksi",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 100000,
        "max_unit_price": 100000,
        "unit": "pcs",
        "status_rule": "terkunci",
        "status_label": "Harga acuan terkunci",
        "requires_confirmation": false,
        "notes": "Acuan produksi 10 pcs. Penyedia bahan konveksi merupakan asumsi."
      }
    ],
    "pricing_status": "terkunci",
    "service_types": [
      "produksi"
    ]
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
    "base_price": 130000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/14cqAILVJ27Yow-GFTzlKux40QGqxFwt1/view?usp=drive_link",
    "drive_file_id": "14cqAILVJ27Yow-GFTzlKux40QGqxFwt1",
    "recommended_fabrics": [
      "Denim"
    ],
    "is_featured": false,
    "moq": 12,
    "compatible_fabrics": [
      "denim"
    ],
    "fabric_prices": {
      "denim": 130000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL025",
        "component_name": "Jaket Berkerah – Denim",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "konveksi",
        "material_provider_label": "Bahan dari konveksi",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 130000,
        "max_unit_price": 130000,
        "unit": "pcs",
        "status_rule": "terkunci",
        "status_label": "Harga acuan terkunci",
        "requires_confirmation": false,
        "notes": "Acuan produksi 21 pcs dengan bahan konveksi."
      }
    ],
    "pricing_status": "terkunci",
    "service_types": [
      "produksi"
    ]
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
    "base_price": 75000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1P_EQra30-5bJQrPzuELkXU1yIcpFm0To/view?usp=drive_link",
    "drive_file_id": "1P_EQra30-5bJQrPzuELkXU1yIcpFm0To",
    "recommended_fabrics": [
      "Dryfit"
    ],
    "is_featured": false,
    "moq": 12,
    "compatible_fabrics": [
      "dryfit"
    ],
    "fabric_prices": {
      "dryfit": 75000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL020",
        "component_name": "Celana Pendek Lapis Jaring – Dryfit",
        "service_type": "ongkos_proses",
        "service_type_label": "Ongkos proses",
        "material_provider": "pelanggan",
        "material_provider_label": "Bahan dari pelanggan",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 75000,
        "max_unit_price": 75000,
        "unit": "pcs",
        "status_rule": "terkunci",
        "status_label": "Harga acuan terkunci",
        "requires_confirmation": false,
        "notes": "Acuan ongkos proses 48 pcs dengan bahan pelanggan."
      }
    ],
    "pricing_status": "terkunci",
    "service_types": [
      "ongkos_proses"
    ]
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
    "base_price": 90000,
    "min_order": 1,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1_3Dpw929Z0ge2cYs1ypmtPtr8umE664B/view?usp=drive_link",
    "drive_file_id": "1_3Dpw929Z0ge2cYs1ypmtPtr8umE664B",
    "recommended_fabrics": [
      "Nylon"
    ],
    "is_featured": false,
    "moq": 1,
    "compatible_fabrics": [
      "nylon"
    ],
    "fabric_prices": {
      "nylon": 90000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL021",
        "component_name": "Celana Boardshort Kargo – Nylon",
        "service_type": "stok",
        "service_type_label": "Pembelian stok",
        "material_provider": "konveksi",
        "material_provider_label": "Bahan dari konveksi",
        "min_quantity": 1,
        "max_quantity": 99999,
        "min_unit_price": 90000,
        "max_unit_price": 90000,
        "unit": "pcs",
        "status_rule": "perlu_konfirmasi",
        "status_label": "Perlu konfirmasi",
        "requires_confirmation": true,
        "notes": "Acuan stok 10 pcs. Konfirmasi bahan karena nota menyebut Terry dan katalog mencantumkan Nylon."
      }
    ],
    "pricing_status": "perlu_konfirmasi",
    "service_types": [
      "stok"
    ]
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
    "base_price": 100000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1XfZ_dDLXC758skckPZ8-pw-H9EB1qeCC/view?usp=drive_link",
    "drive_file_id": "1XfZ_dDLXC758skckPZ8-pw-H9EB1qeCC",
    "recommended_fabrics": [
      "Drill"
    ],
    "is_featured": false,
    "moq": 12,
    "compatible_fabrics": [
      "drill"
    ],
    "fabric_prices": {
      "drill": 100000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL032",
        "component_name": "Kemeja Lengan Pendek – Drill (Bahan Konveksi)",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "konveksi",
        "material_provider_label": "Bahan dari konveksi",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 100000,
        "max_unit_price": 110000,
        "unit": "pcs",
        "status_rule": "terkunci",
        "status_label": "Harga acuan terkunci",
        "requires_confirmation": false,
        "notes": "Tarif simulasi dengan bahan Drill dari konveksi."
      },
      {
        "rule_code": "RL033",
        "component_name": "Kemeja Lengan Pendek – Drill (Bahan Pelanggan)",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "pelanggan",
        "material_provider_label": "Bahan dari pelanggan",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 135000,
        "max_unit_price": 135000,
        "unit": "pcs",
        "status_rule": "perlu_konfirmasi",
        "status_label": "Perlu konfirmasi",
        "requires_confirmation": true,
        "notes": "Nota 20 pcs mencatat Rp135.000/pcs. Konfirmasi apakah harga tersebut sudah termasuk bahan."
      }
    ],
    "pricing_status": "terkunci",
    "service_types": [
      "produksi"
    ]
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
    "base_price": 164000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1qIOaGdicv5mk2gytOd5Gkh21uacRuyeK/view?usp=drive_link",
    "drive_file_id": "1qIOaGdicv5mk2gytOd5Gkh21uacRuyeK",
    "recommended_fabrics": [
      "Fleece"
    ],
    "is_featured": true,
    "moq": 12,
    "compatible_fabrics": [
      "fleece"
    ],
    "fabric_prices": {
      "fleece": 164000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL026",
        "component_name": "Jaket Klasik – Fleece",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "konveksi",
        "material_provider_label": "Bahan dari konveksi",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 164000,
        "max_unit_price": 164000,
        "unit": "pcs",
        "status_rule": "terkunci",
        "status_label": "Harga acuan terkunci",
        "requires_confirmation": false,
        "notes": "Acuan produksi 120 pcs dalam satu pesanan."
      }
    ],
    "pricing_status": "terkunci",
    "service_types": [
      "produksi"
    ]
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
    "base_price": 173000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1hQoof442xW8a0bRnnmrymdCZpTdSU8c1/view?usp=drive_link",
    "drive_file_id": "1hQoof442xW8a0bRnnmrymdCZpTdSU8c1",
    "recommended_fabrics": [
      "Fleece"
    ],
    "is_featured": false,
    "moq": 12,
    "compatible_fabrics": [
      "fleece"
    ],
    "fabric_prices": {
      "fleece": 173000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL027",
        "component_name": "Jaket Hoodie Ritsleting – Fleece",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "konveksi",
        "material_provider_label": "Bahan dari konveksi",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 173000,
        "max_unit_price": 173000,
        "unit": "pcs",
        "status_rule": "terkunci",
        "status_label": "Harga acuan terkunci",
        "requires_confirmation": false,
        "notes": "Acuan produksi 80 pcs dengan bahan konveksi."
      }
    ],
    "pricing_status": "terkunci",
    "service_types": [
      "produksi"
    ]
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
    "base_price": 173000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1SM_OqkCrZVrrEXLeCFOruqDCURxRkSB1/view?usp=drive_link",
    "drive_file_id": "1SM_OqkCrZVrrEXLeCFOruqDCURxRkSB1",
    "recommended_fabrics": [
      "Fleece"
    ],
    "is_featured": false,
    "moq": 12,
    "compatible_fabrics": [
      "fleece"
    ],
    "fabric_prices": {
      "fleece": 173000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL028",
        "component_name": "Jaket Kerah Tinggi – Fleece",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "konveksi",
        "material_provider_label": "Bahan dari konveksi",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 173000,
        "max_unit_price": 173000,
        "unit": "pcs",
        "status_rule": "terkunci",
        "status_label": "Harga acuan terkunci",
        "requires_confirmation": false,
        "notes": "Acuan produksi 80 pcs dengan bahan konveksi."
      }
    ],
    "pricing_status": "terkunci",
    "service_types": [
      "produksi"
    ]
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
    "base_price": 130000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1QUEhYFuL3u4edkvYI-3hTzv_QThIe0B7/view?usp=drive_link",
    "drive_file_id": "1QUEhYFuL3u4edkvYI-3hTzv_QThIe0B7",
    "recommended_fabrics": [
      "American drill"
    ],
    "is_featured": false,
    "moq": 12,
    "compatible_fabrics": [
      "american-drill"
    ],
    "fabric_prices": {
      "american-drill": 130000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL034",
        "component_name": "Kemeja Lengan Panjang – American Drill",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "konveksi",
        "material_provider_label": "Bahan dari konveksi",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 130000,
        "max_unit_price": 135000,
        "unit": "pcs",
        "status_rule": "terkunci",
        "status_label": "Harga acuan terkunci",
        "requires_confirmation": false,
        "notes": "Tarif simulasi kemeja lengan panjang dengan bahan konveksi."
      }
    ],
    "pricing_status": "terkunci",
    "service_types": [
      "produksi"
    ]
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
    "base_price": 150000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1NyuS_4GQJM7EauFoKjnoRZwcjSLdBQpc/view?usp=drive_link",
    "drive_file_id": "1NyuS_4GQJM7EauFoKjnoRZwcjSLdBQpc",
    "recommended_fabrics": [
      "Linen"
    ],
    "is_featured": false,
    "moq": 12,
    "compatible_fabrics": [
      "linen"
    ],
    "fabric_prices": {
      "linen": 150000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL035",
        "component_name": "Kemeja Summer – Linen",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "konveksi",
        "material_provider_label": "Bahan dari konveksi",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 150000,
        "max_unit_price": 175000,
        "unit": "pcs",
        "status_rule": "estimasi_pasar",
        "status_label": "Estimasi pasar",
        "requires_confirmation": true,
        "notes": "Acuan eceran kemeja linen pendek Houseofcuff Rp150.000 dan Yobebee Rp150.000–175.000. Dipakai sebagai proksi untuk pesanan custom; komposisi linen dapat berbeda."
      }
    ],
    "pricing_status": "estimasi_pasar",
    "service_types": [
      "produksi"
    ]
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
    "base_price": 100000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/16cx1mkGJgYnHL2W7oQVYh9cyDcaL9si4/view?usp=drive_link",
    "drive_file_id": "16cx1mkGJgYnHL2W7oQVYh9cyDcaL9si4",
    "recommended_fabrics": [
      "American drill"
    ],
    "is_featured": true,
    "moq": 12,
    "compatible_fabrics": [
      "american-drill"
    ],
    "fabric_prices": {
      "american-drill": 100000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL036",
        "component_name": "Kemeja PDH – American Drill",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "konveksi",
        "material_provider_label": "Bahan dari konveksi",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 100000,
        "max_unit_price": 110000,
        "unit": "pcs",
        "status_rule": "estimasi_pasar",
        "status_label": "Estimasi pasar",
        "requires_confirmation": true,
        "notes": "Paket American Drill minimum 12 pcs: Sarjana Rp115.000 dan Starline Rp125.000, termasuk bordir. Untuk simulasi polos dikurangi asumsi Rp15.000/pcs sesuai jasa bordir KenKonveksi."
      }
    ],
    "pricing_status": "estimasi_pasar",
    "service_types": [
      "produksi"
    ]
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
    "base_price": 130000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1edKwNQudSSuPClOMFYrYCKBf0X2jkacm/view?usp=drive_link",
    "drive_file_id": "1edKwNQudSSuPClOMFYrYCKBf0X2jkacm",
    "recommended_fabrics": [
      "Fleece"
    ],
    "is_featured": false,
    "moq": 12,
    "compatible_fabrics": [
      "fleece"
    ],
    "fabric_prices": {
      "fleece": 130000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL029",
        "component_name": "Jaket Hoodie – Fleece",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "konveksi",
        "material_provider_label": "Bahan dari konveksi",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 130000,
        "max_unit_price": 130000,
        "unit": "pcs",
        "status_rule": "terkunci",
        "status_label": "Harga acuan terkunci",
        "requires_confirmation": false,
        "notes": "Acuan produksi 31 pcs pada item nota PS004-01."
      }
    ],
    "pricing_status": "terkunci",
    "service_types": [
      "produksi"
    ]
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
    "base_price": 135000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/1rLHIX8VZcfItaMRI-q6YK4EQJwQP4pf_/view?usp=drive_link",
    "drive_file_id": "1rLHIX8VZcfItaMRI-q6YK4EQJwQP4pf_",
    "recommended_fabrics": [
      "American drill"
    ],
    "is_featured": true,
    "moq": 12,
    "compatible_fabrics": [
      "american-drill"
    ],
    "fabric_prices": {
      "american-drill": 135000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL037",
        "component_name": "Kemeja Seragam Hotel – American Drill",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "konveksi",
        "material_provider_label": "Bahan dari konveksi",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 135000,
        "max_unit_price": 150000,
        "unit": "pcs",
        "status_rule": "estimasi_pasar",
        "status_label": "Estimasi pasar",
        "requires_confirmation": true,
        "notes": "Penawaran Hans Collection untuk Amaroossa Hotels: atasan American Drill Rp135.000 lengan pendek dan Rp150.000 lengan panjang. Asumsi simulasi: bordir pesanan dihitung terpisah."
      }
    ],
    "pricing_status": "estimasi_pasar",
    "service_types": [
      "produksi"
    ]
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
    "base_price": 75000,
    "min_order": 12,
    "image_url": "",
    "drive_url": "https://drive.google.com/file/d/14cw0ELwqw0wfuQQblz-PySdvktvKZu-I/view?usp=drive_link",
    "drive_file_id": "14cw0ELwqw0wfuQQblz-PySdvktvKZu-I",
    "recommended_fabrics": [
      "Twill"
    ],
    "is_featured": false,
    "moq": 12,
    "compatible_fabrics": [
      "twill"
    ],
    "fabric_prices": {
      "twill": 75000
    },
    "default_print_method": "polos",
    "supports_long_sleeve": false,
    "long_sleeve_surcharge": 0,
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
    "pricing_options": [
      {
        "rule_code": "RL022",
        "component_name": "Celana Chinos – Twill (Bahan Pelanggan)",
        "service_type": "produksi",
        "service_type_label": "Produksi custom",
        "material_provider": "pelanggan",
        "material_provider_label": "Bahan dari pelanggan",
        "min_quantity": 12,
        "max_quantity": 99999,
        "min_unit_price": 75000,
        "max_unit_price": 95000,
        "unit": "pcs",
        "status_rule": "estimasi_faq",
        "status_label": "Estimasi FAQ",
        "requires_confirmation": true,
        "notes": "Kisaran umum dari FAQ untuk produksi celana dengan kain pelanggan."
      }
    ],
    "pricing_status": "estimasi_faq",
    "service_types": [
      "produksi"
    ]
  }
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
    "id": 1,
    "code": "american-drill",
    "name": "American drill",
    "category_suitability": [
      "kemeja"
    ],
    "thickness": "",
    "characteristics": "Bahan American drill untuk produk Kemeja.",
    "price_modifier": 0,
    "gsm": "",
    "best_for": "Lengan Panjang, PDH, Seragam Hotel",
    "product_codes": [
      "PR027",
      "PR029",
      "PR031"
    ]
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
    "price_modifier": 0,
    "gsm": "",
    "best_for": "Boardshort Kargo, Carpenter",
    "product_codes": [
      "PR010",
      "PR001"
    ]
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
    "price_modifier": 0,
    "gsm": "",
    "best_for": "Jorts",
    "product_codes": [
      "PR005"
    ]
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
    "price_modifier": 0,
    "gsm": "",
    "best_for": "Lengan Pendek",
    "product_codes": [
      "PR017"
    ]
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
    "price_modifier": 0,
    "gsm": "",
    "best_for": "Jeans Benang Putih, Jeans Wash, Berkerah",
    "product_codes": [
      "PR015",
      "PR004",
      "PR019"
    ]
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
    "price_modifier": 0,
    "gsm": "",
    "best_for": "Cutbray Tali Samping",
    "product_codes": [
      "PR012"
    ]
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
    "price_modifier": 0,
    "gsm": "",
    "best_for": "Lengan Pendek",
    "product_codes": [
      "PR023"
    ]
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
    "price_modifier": 0,
    "gsm": "",
    "best_for": "Pendek Bergaris, Pendek Lapis Jaring",
    "product_codes": [
      "PR002",
      "PR020"
    ]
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
    "price_modifier": 0,
    "gsm": "",
    "best_for": "Jorts, Hoodie, Hoodie Ritsleting, Kerah Tinggi, Klasik",
    "product_codes": [
      "PR006",
      "PR030",
      "PR025",
      "PR026",
      "PR024"
    ]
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
    "price_modifier": 0,
    "gsm": "",
    "best_for": "Summer",
    "product_codes": [
      "PR028"
    ]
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
    "price_modifier": 0,
    "gsm": "",
    "best_for": "Boardshort",
    "product_codes": [
      "PR011"
    ]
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
    "price_modifier": 0,
    "gsm": "",
    "best_for": "Boardshort Kargo",
    "product_codes": [
      "PR022"
    ]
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
    "price_modifier": 0,
    "gsm": "",
    "best_for": "Windbreaker",
    "product_codes": [
      "PR009"
    ]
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
    "price_modifier": 0,
    "gsm": "",
    "best_for": "Cutbray Bersabuk, Cutbray Tali Depan",
    "product_codes": [
      "PR013",
      "PR014"
    ]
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
    "price_modifier": 0,
    "gsm": "",
    "best_for": "Klasik",
    "product_codes": [
      "PR018"
    ]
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
    "price_modifier": 0,
    "gsm": "",
    "best_for": "Boardshort, Boardshort Bersabuk, Boardshort Kargo, Chinos",
    "product_codes": [
      "PR016",
      "PR003",
      "PR007",
      "PR033"
    ]
  }
]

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
}

export const FALLBACK_DISCOUNT_TIERS = [
  {
    "minQty": 1,
    "maxQty": null,
    "discountPercent": 0,
    "estimatedDays": "14-21 hari kerja",
    "label": "Tarif dataset DS (tanpa diskon volume)"
  }
]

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
