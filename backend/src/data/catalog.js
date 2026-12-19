/**
 * SUMBER DATA KATALOG KANONIK (SINGLE SOURCE OF TRUTH)
 * =====================================================
 * Semua konsumen katalog wajib membaca dari modul ini:
 * - `catalogRepository` (API /products, /fabrics, /orders/estimate)
 * - `pricingService` (kalkulasi harga endpoint & AI tool)
 * - `services/konveksi/catalog` (AI tools, WhatsApp, katalog overview)
 * - `scripts/initDatabase` (seed PostgreSQL)
 *
 * Jangan menambahkan daftar produk/kain/harga di file lain. Modul ini adalah
 * sumber seed dan fallback kanonik; katalog live dibaca dari tabel Supabase.
 * Perubahan data live dilakukan lewat migration/seed, bukan auto-DDL.
 */

const PRINT_METHODS = {
  polos: {
    id: 'polos',
    name: 'Polos (Tanpa Sablon/Bordir)',
    pricePerUnit: 0,
    minRecommendedQty: 12,
    description: 'Produk polos siap pakai atau untuk kebutuhan basic.'
  },
  'sablon-rubber': {
    id: 'sablon-rubber',
    name: 'Sablon Rubber (1 Sisi)',
    pricePerUnit: 10000,
    minRecommendedQty: 12,
    description: 'Tinta elastis menutup serat kain dengan baik, ekonomis & awet.'
  },
  'sablon-dtf': {
    id: 'sablon-dtf',
    name: 'Sablon DTF Full Color (1 Sisi)',
    pricePerUnit: 12000,
    minRecommendedQty: 12,
    description: 'Direct Transfer Film, cocok untuk logo full color, gradasi, dan foto.'
  },
  'sablon-plastisol': {
    id: 'sablon-plastisol',
    name: 'Sablon Plastisol (1 Sisi)',
    pricePerUnit: 15000,
    minRecommendedQty: 24,
    description:
      'Tinta berbasis minyak standar distro, warna pekat, detail tajam, tahan lama.'
  },
  'sablon-discharge': {
    id: 'sablon-discharge',
    name: 'Sablon Discharge (1 Sisi)',
    pricePerUnit: 18000,
    minRecommendedQty: 24,
    description:
      'Tinta cabut warna yang meresap ke serat katun, hasil lembut tanpa terasa tebal.'
  },
  'bordir-standar': {
    id: 'bordir-standar',
    name: 'Bordir Komputer Standar (1–2 Titik)',
    pricePerUnit: 15000,
    minRecommendedQty: 12,
    description:
      'Bordir mesin komputer presisi untuk logo dada & tulisan punggung/lengan.'
  },
  'bordir-timbul': {
    id: 'bordir-timbul',
    name: 'Bordir Komputer 3D / Timbul',
    pricePerUnit: 22000,
    minRecommendedQty: 12,
    description:
      'Bordir berdimensi tebal dengan busa/emblem untuk tampilan eksklusif.'
  },
  'full-sublim': {
    id: 'full-sublim',
    name: 'Printing Sublimasi Full Body',
    pricePerUnit: 20000,
    minRecommendedQty: 12,
    description:
      'Cetak full motif menyatu ke serat kain polyester/dryfit tanpa luntur.'
  }
};

const FABRICS = [
  {
    id: 1,
    code: 'combed-30s',
    name: 'Cotton Combed 30s',
    gsm: '140–150 gsm',
    thickness: 'Ringan (140–150 gsm)',
    category_suitability: ['kaos'],
    characteristics:
      '100% serat kapas murni, halus, ringan, adem, dan menyerap keringat dengan baik.',
    bestFor:
      'Kaos event, kaos distro, merchandise, dan pemakaian harian tropis.',
    price_modifier: 0
  },
  {
    id: 2,
    code: 'combed-24s',
    name: 'Cotton Combed 24s',
    gsm: '170–185 gsm',
    thickness: 'Sedang (170–185 gsm)',
    category_suitability: ['kaos', 'polo'],
    characteristics:
      'Ketebalan sedang (bestseller), tidak menerawang, tetap adem, dan jatuh rapi di badan.',
    bestFor:
      'Kaos komunitas, seragam kasual perusahaan, kaos brand premium.',
    price_modifier: 0
  },
  {
    id: 3,
    code: 'combed-20s',
    name: 'Cotton Combed 20s',
    gsm: '190–210 gsm',
    thickness: 'Tebal (190–210 gsm)',
    category_suitability: ['kaos'],
    characteristics:
      'Paling tebal di lini combed, struktur kokoh, awet dicuci berulang kali.',
    bestFor: 'Kaos oversize, kaos kerja lapangan ringan, streetwear.',
    price_modifier: 0
  },
  {
    id: 4,
    code: 'cotton-bamboo',
    name: 'Cotton Bamboo 30s',
    gsm: '150–160 gsm',
    thickness: 'Ringan (150–160 gsm)',
    category_suitability: ['kaos'],
    characteristics:
      'Campuran katun & serat bambu, super lembut, antibakteri alami, anti-bau, ekstra sejuk.',
    bestFor:
      'Kaos eksklusif, executive gift, brand fashion sensitif kulit.',
    price_modifier: 0
  },
  {
    id: 5,
    code: 'lacoste-cvc',
    name: 'Lacoste CVC Pique',
    gsm: '200–220 gsm',
    thickness: 'Sedang–Tebal (200–220 gsm)',
    category_suitability: ['polo'],
    characteristics:
      'Rajutan berpori segi enam khas polo, rapi, tidak mudah melar atau menyusut.',
    bestFor:
      'Polo shirt seragam kantor, panitia event, komunitas otomotif.',
    price_modifier: 0
  },
  {
    id: 6,
    code: 'lacoste-cotton',
    name: 'Lacoste Cotton 100%',
    gsm: '210–230 gsm',
    thickness: 'Tebal (210–230 gsm)',
    category_suitability: ['polo'],
    characteristics:
      'Lebih lembut dan lebih dingin dibanding CVC karena 100% katun.',
    bestFor:
      'Polo shirt premium, seragam hospitality & golf/corporate gift.',
    price_modifier: 0
  },
  {
    id: 7,
    code: 'american-drill',
    name: 'American Drill 1919',
    gsm: '220–240 gsm',
    thickness: 'Tebal (220–240 gsm)',
    category_suitability: ['kemeja', 'seragam', 'totebag'],
    characteristics:
      'Tenunan twill diagonal kuat, tidak mudah kusut, tekstur tegas & profesional.',
    bestFor:
      'Kemeja PDH, seragam kerja, almamater ekonomis, dan totebag tebal.',
    price_modifier: 0
  },
  {
    id: 8,
    code: 'nagata-drill',
    name: 'Nagata / Japan Drill',
    gsm: '230–250 gsm',
    thickness: 'Tebal (230–250 gsm)',
    category_suitability: ['kemeja', 'seragam'],
    characteristics:
      'Kadar katun tinggi, lebih adem dan halus dibanding American Drill, warna awet.',
    bestFor:
      'Kemeja PDH/PDL premium, seragam organisasi, jas almamater.',
    price_modifier: 0
  },
  {
    id: 9,
    code: 'ripstop',
    name: 'Ripstop Kotak-Kotak',
    gsm: '200–220 gsm',
    thickness: 'Sedang–Tebal (200–220 gsm)',
    category_suitability: ['kemeja', 'seragam'],
    characteristics:
      'Pola kotak penguat benang anti-sobek, ringan, cepat kering, tangguh di lapangan.',
    bestFor:
      'Kemeja PDL outdoor, seragam teknik/tambang, wearpack ringan.',
    price_modifier: 0
  },
  {
    id: 10,
    code: 'cotton-fleece',
    name: 'Cotton Fleece',
    gsm: '280–330 gsm',
    thickness: 'Sangat Tebal (280–330 gsm)',
    category_suitability: ['jaket'],
    characteristics:
      'Luar halus rata, dalam berbulu lembut & hangat, empuk serta nyaman.',
    bestFor:
      'Hoodie pullover, zipper hoodie, crewneck, dan jaket varsity.',
    price_modifier: 0
  },
  {
    id: 11,
    code: 'baby-terry',
    name: 'Baby Terry',
    gsm: '240–260 gsm',
    thickness: 'Tebal (240–260 gsm)',
    category_suitability: ['jaket'],
    characteristics:
      'Bagian dalam berloop (tidak berbulu tebal), lebih ringan dan tidak gerah.',
    bestFor:
      'Sweater/hoodie harian untuk cuaca hangat & seragam santai.',
    price_modifier: 0
  },
  {
    id: 12,
    code: 'taslan-balon',
    name: 'Taslan / Parasut Micro',
    gsm: '140–170 gsm',
    thickness: 'Ringan (140–170 gsm)',
    category_suitability: ['jaket'],
    characteristics:
      'Tahan angin (windproof) dan tahan percikan air (water-repellent), ringan.',
    bestFor:
      'Jaket coach, bomber, jaket motor/touring, dan jaket outdoor.',
    price_modifier: 0
  },
  {
    id: 13,
    code: 'dryfit-milano',
    name: 'Dryfit Milano / Benzema',
    gsm: '150–170 gsm',
    thickness: 'Ringan (150–170 gsm)',
    category_suitability: ['seragam'],
    characteristics:
      'Berpori zig-zag/heksagonal, sangat ringan, quick-dry, menyerap dan melepas keringat cepat.',
    bestFor:
      'Jersey futsal, sepak bola, lari, sepeda, dan esports full print.',
    price_modifier: 0
  },
  {
    id: 14,
    code: 'canvas-marsoto',
    name: 'Canvas Marsoto / Twill',
    gsm: '260–300 gsm',
    thickness: 'Sangat Tebal (260–300 gsm)',
    category_suitability: ['jaket', 'seragam', 'totebag'],
    characteristics:
      'Serat kanvas tebal, kokoh, dan bertekstur natural yang kuat menahan beban.',
    bestFor:
      'Totebag seminar/brand, goodiebag, apron, dan jaket canvas.',
    price_modifier: 0
  }
];

const FABRIC_BY_CODE = new Map(FABRICS.map((fabric) => [fabric.code, fabric]));

function fabricName(code) {
  return FABRIC_BY_CODE.get(code)?.name ?? code;
}

function minFabricPrice(fabricPrices) {
  const prices = Object.values(fabricPrices || {}).filter(
    (price) => typeof price === 'number' && price > 0
  );
  return prices.length > 0 ? Math.min(...prices) : 0;
}

const PRODUCTS = [
  {
    id: 1,
    slug: 'kaos-oblong',
    name: 'Kaos Oblong / T-Shirt',
    category: 'kaos',
    description:
      'Kaos standar distro dengan jahitan rantai pundak dan opsi sablon DTF/plastisol tahan cuci.',
    image_url: 'https://placehold.co/600x400?text=Kaos+Oblong+Ken+Konveksi',
    is_featured: true,
    aliases: ['kaos-distro-combed-24s', 'kaos'],
    compatibleFabrics: ['combed-30s', 'combed-24s', 'combed-20s', 'cotton-bamboo'],
    fabricPrices: {
      'combed-30s': 50000,
      'combed-24s': 55000,
      'combed-20s': 62000,
      'cotton-bamboo': 68000
    },
    defaultPrintMethod: 'sablon-dtf',
    supportsLongSleeve: true,
    longSleeveSurcharge: 10000,
    supportsZipper: false,
    estimatedDaysMin: 7,
    estimatedDaysMax: 10,
    highlights: [
      'Jahitan rantai pundak & overdeck 3 jarum rapi standar distro',
      'Pilihan kerah O-neck / V-neck dan rib leher anti-melar',
      'Cocok untuk kaos event, komunitas, merchandise, hingga brand clothing'
    ]
  },
  {
    id: 2,
    slug: 'polo-shirt',
    name: 'Polo Shirt / Kaos Kerah',
    category: 'polo',
    description:
      'Polo shirt dengan kerah & manset rajut custom list warna, cocok untuk seragam kantor dan komunitas.',
    image_url: 'https://placehold.co/600x400?text=Polo+Shirt+Ken+Konveksi',
    is_featured: true,
    aliases: ['polo', 'kaos-berkerah'],
    compatibleFabrics: ['lacoste-cvc', 'lacoste-cotton', 'combed-24s'],
    fabricPrices: {
      'lacoste-cvc': 75000,
      'lacoste-cotton': 88000,
      'combed-24s': 70000
    },
    defaultPrintMethod: 'bordir-standar',
    supportsLongSleeve: true,
    longSleeveSurcharge: 10000,
    supportsZipper: false,
    estimatedDaysMin: 10,
    estimatedDaysMax: 14,
    highlights: [
      'Kerah & manset rajut custom list warna',
      'Plaket 2–3 kancing rapi dengan penguat obras 4 benang',
      'Ideal untuk seragam kantor kasual, panitia, dan komunitas'
    ]
  },
  {
    id: 3,
    slug: 'kemeja-pdh',
    name: 'Kemeja PDH / Seragam Kantor',
    category: 'kemeja',
    description:
      'Kemeja formal/semi-formal dengan kerah keras, saku tempel/bobok, dan opsi bordir komputer.',
    image_url: 'https://placehold.co/600x400?text=Kemeja+PDH+Ken+Konveksi',
    is_featured: true,
    aliases: ['kemeja-pdh-seragam'],
    compatibleFabrics: ['american-drill', 'nagata-drill'],
    fabricPrices: {
      'american-drill': 115000,
      'nagata-drill': 135000
    },
    defaultPrintMethod: 'bordir-standar',
    supportsLongSleeve: true,
    longSleeveSurcharge: 12000,
    supportsZipper: false,
    estimatedDaysMin: 12,
    estimatedDaysMax: 16,
    highlights: [
      'Pola formal/semi-formal dengan kerah keras & saku tempel/bobok',
      'Jahitan double stick presisi dan kancing eksklusif',
      'Bisa tambah skoder bahu, lubang pulpen, dan variasi lis warna'
    ]
  },
  {
    id: 4,
    slug: 'kemeja-pdl',
    name: 'Kemeja PDL / Lapangan',
    category: 'kemeja',
    description:
      'Kemeja kerja lapangan dengan jahitan rantai kuat, saku bobok/tempel, dan opsi bordir komputer.',
    image_url: 'https://placehold.co/600x400?text=Kemeja+PDL+Ken+Konveksi',
    is_featured: true,
    aliases: ['kemeja-pdl-instansi-drill', 'kemeja-pdl-lapangan'],
    compatibleFabrics: ['ripstop', 'nagata-drill', 'american-drill'],
    fabricPrices: {
      ripstop: 135000,
      'nagata-drill': 145000,
      'american-drill': 125000
    },
    defaultPrintMethod: 'bordir-standar',
    supportsLongSleeve: true,
    longSleeveSurcharge: 12000,
    supportsZipper: false,
    estimatedDaysMin: 14,
    estimatedDaysMax: 18,
    highlights: [
      'Dua saku dada bertutup + skoder bahu & tali penggulung lengan',
      'Ventilasi punggung (air flow) opsional untuk kerja lapangan',
      'Tahan gesekan & sobek untuk kegiatan outdoor, teknik, dan organisasi'
    ]
  },
  {
    id: 5,
    slug: 'hoodie',
    name: 'Hoodie / Sweater Pullover',
    category: 'jaket',
    description:
      'Hoodie/sweater dengan furing lembut, saku kangguru, dan opsi pullover, crewneck, atau zipper.',
    image_url: 'https://placehold.co/600x400?text=Hoodie+Ken+Konveksi',
    is_featured: false,
    aliases: ['jaket-hoodie', 'hoodie-sweater', 'outerwear'],
    compatibleFabrics: ['cotton-fleece', 'baby-terry'],
    fabricPrices: {
      'cotton-fleece': 145000,
      'baby-terry': 130000
    },
    defaultPrintMethod: 'sablon-plastisol',
    supportsLongSleeve: false,
    longSleeveSurcharge: 0,
    supportsZipper: true,
    estimatedDaysMin: 14,
    estimatedDaysMax: 18,
    highlights: [
      'Tali hoodie cotton dengan stopper/eyelets metal rapi',
      'Saku kangguru depan dengan penguat jahitan bartack',
      'Opsi model Pullover, Crewneck, atau Zipper Hoodie'
    ]
  },
  {
    id: 6,
    slug: 'jaket-varsity',
    name: 'Jaket Varsity / Coach / Bomber',
    category: 'jaket',
    description:
      'Jaket semi-waterproof dengan furing dalam yang nyaman untuk acara outdoor maupun seragam angkatan.',
    image_url: 'https://placehold.co/600x400?text=Jaket+Varsity+Ken+Konveksi',
    is_featured: true,
    aliases: [
      'jaket-bomber-komunitas-taslan',
      'jaket-bomber',
      'jaket-coach',
      'outerwear'
    ],
    compatibleFabrics: ['cotton-fleece', 'taslan-balon', 'canvas-marsoto'],
    fabricPrices: {
      'cotton-fleece': 175000,
      'taslan-balon': 170000,
      'canvas-marsoto': 185000
    },
    defaultPrintMethod: 'bordir-timbul',
    supportsLongSleeve: false,
    longSleeveSurcharge: 0,
    supportsZipper: true,
    estimatedDaysMin: 14,
    estimatedDaysMax: 21,
    highlights: [
      'Furing dalam adem (quilting / jaring / satin puring)',
      'Kancing snap metal atau resleting YKK berkualitas',
      'Cocok untuk jaket angkatan, komunitas motor, dan brand outerwear'
    ]
  },
  {
    id: 7,
    slug: 'jersey-printing',
    name: 'Jersey Olahraga / Esports',
    category: 'seragam',
    description:
      'Jersey full printing dengan bahan dryfit ringan, quick-dry, dan gratis nama/nomor punggung.',
    image_url: 'https://placehold.co/600x400?text=Jersey+Ken+Konveksi',
    is_featured: false,
    aliases: ['jersey-olahraga', 'jersey-esports', 'sportswear'],
    compatibleFabrics: ['dryfit-milano'],
    fabricPrices: {
      'dryfit-milano': 85000
    },
    defaultPrintMethod: 'full-sublim',
    supportsLongSleeve: true,
    longSleeveSurcharge: 10000,
    supportsZipper: false,
    estimatedDaysMin: 10,
    estimatedDaysMax: 14,
    highlights: [
      'Gratis custom nama & nomor punggung per pemain',
      'Pilihan kerah V-neck sport, kerah sanghai, atau kerah polo sport',
      'Tinta sublimasi OEKO-TEX cerah, anti-luntur, dan ringan dipakai bertanding'
    ]
  },
  {
    id: 8,
    slug: 'almamater-wearpack',
    name: 'Jas Almamater / Wearpack Safety',
    category: 'seragam',
    description:
      'Jas almamater berfuring penuh atau wearpack safety dengan opsi pita reflektif.',
    image_url: 'https://placehold.co/600x400?text=Almamater+Wearpack+Ken+Konveksi',
    is_featured: false,
    aliases: ['jas-almamater', 'wearpack', 'seragam-khusus'],
    compatibleFabrics: [
      'american-drill',
      'nagata-drill',
      'ripstop',
      'canvas-marsoto'
    ],
    fabricPrices: {
      'american-drill': 155000,
      'nagata-drill': 175000,
      ripstop: 170000,
      'canvas-marsoto': 185000
    },
    defaultPrintMethod: 'bordir-standar',
    supportsLongSleeve: false,
    longSleeveSurcharge: 0,
    supportsZipper: true,
    estimatedDaysMin: 14,
    estimatedDaysMax: 21,
    highlights: [
      'Jas almamater berfuring penuh + bantalan bahu rapi',
      'Wearpack safety mendukung pita scotlight reflektif 3M / lokal',
      'Jahitan rantai kuat untuk kebutuhan industri, bengkel, dan kampus'
    ]
  },
  {
    id: 9,
    slug: 'totebag',
    name: 'Totebag / Goodiebag Custom',
    category: 'totebag',
    description:
      'Totebag kanvas custom ukuran standar 30x40 cm atau sesuai kebutuhan seminar/brand.',
    image_url: 'https://placehold.co/600x400?text=Totebag+Ken+Konveksi',
    is_featured: false,
    aliases: ['totebag-goodiebag', 'goodiebag', 'tas-aksesoris'],
    compatibleFabrics: ['canvas-marsoto', 'american-drill'],
    fabricPrices: {
      'canvas-marsoto': 32000,
      'american-drill': 28000
    },
    defaultPrintMethod: 'sablon-dtf',
    supportsLongSleeve: false,
    longSleeveSurcharge: 0,
    supportsZipper: true,
    estimatedDaysMin: 7,
    estimatedDaysMax: 10,
    highlights: [
      'Ukuran standar 30x40 cm atau custom sesuai kebutuhan seminar/brand',
      'Tali webbing/kanvas dengan jahitan silang (X-box) kuat menahan beban',
      'Opsi tambahan resleting, kancing magnet, dan saku dalam'
    ]
  }
].map((product) => ({
  ...product,
  base_price: minFabricPrice(product.fabricPrices),
  min_order: product.min_order ?? product.moq ?? 12,
  recommended_fabrics: product.compatibleFabrics.map(fabricName)
}));

const PRODUCT_BY_SLUG = new Map();
const PRODUCT_BY_ID = new Map();

for (const product of PRODUCTS) {
  PRODUCT_BY_SLUG.set(product.slug, product);
  PRODUCT_BY_ID.set(String(product.id), product);
  for (const alias of product.aliases || []) {
    PRODUCT_BY_SLUG.set(alias, product);
  }
}

const DISCOUNT_TIERS = [
  {
    minQty: 1,
    maxQty: 11,
    discountPercent: 0,
    estimatedDays: '7-10 hari kerja',
    label: 'Di bawah MOQ (< 12 pcs)'
  },
  {
    minQty: 12,
    maxQty: 23,
    discountPercent: 0,
    estimatedDays: '7-10 hari kerja',
    label: 'Standar (12–23 pcs)'
  },
  {
    minQty: 24,
    maxQty: 49,
    discountPercent: 5,
    estimatedDays: '10-14 hari kerja',
    label: 'Grosir Tier 1 (24–49 pcs, Diskon 5%)'
  },
  {
    minQty: 50,
    maxQty: 99,
    discountPercent: 10,
    estimatedDays: '10-14 hari kerja',
    label: 'Grosir Tier 2 (50–99 pcs, Diskon 10%)'
  },
  {
    minQty: 100,
    maxQty: 249,
    discountPercent: 15,
    estimatedDays: '14-21 hari kerja',
    label: 'Korporat (100–249 pcs, Diskon 15%)'
  },
  {
    minQty: 250,
    maxQty: null,
    discountPercent: 20,
    estimatedDays: '14-21 hari kerja',
    label: 'Partai Besar (250+ pcs, Diskon 20%)'
  }
];

const PRICING_TIERS = DISCOUNT_TIERS.map((tier) => ({
  min_qty: tier.minQty,
  max_qty: tier.maxQty ?? 100000,
  discount_percentage: tier.discountPercent,
  estimated_days: tier.estimatedDays
}));

const JUMBO_SURCHARGES = {
  XXL: 10000,
  '3XL': 15000,
  '4XL': 20000
};

const EXTRA_DESIGN_POINT_PRICE = 7500;
const ZIPPER_SURCHARGE = 15000;
const EXTRA_POCKET_OR_REFLECTOR_SURCHARGE = 10000;

// Bentuk yang dipakai AI tools: key = slug/code, id = slug/code.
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

function getProductById(value) {
  const key = normalizeKey(value);
  return PRODUCT_BY_ID.get(key) || PRODUCT_BY_SLUG.get(key) || null;
}

function getProductBySlug(slug) {
  return PRODUCT_BY_SLUG.get(normalizeKey(slug)) || null;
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

function getDiscountTier(quantity) {
  const qty = Number(quantity) || 0;
  for (let index = DISCOUNT_TIERS.length - 1; index >= 0; index -= 1) {
    if (qty >= DISCOUNT_TIERS[index].minQty) {
      return DISCOUNT_TIERS[index];
    }
  }
  return DISCOUNT_TIERS[0];
}

/**
 * Pencocokan kategori bersifat case-insensitive dan menerima:
 * - kategori kanonik (`kaos`, `polo`, `kemeja`, `jaket`, `seragam`, `totebag`)
 * - slug produk (`kemeja-pdl`)
 * - alias lama (`kemeja-pdl-instansi-drill`)
 */
function productMatchesCategory(product, category) {
  const needle = normalizeKey(category);
  if (!needle) return true;

  const candidates = [
    product.category,
    product.slug,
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
    slug: product.slug,
    name: product.name,
    category: product.category,
    description: product.description,
    base_price: product.base_price,
    min_order: product.min_order,
    image_url: product.image_url,
    recommended_fabrics: product.recommended_fabrics,
    is_featured: product.is_featured,
    moq: product.min_order,
    compatible_fabrics: product.compatibleFabrics,
    fabric_prices: product.fabricPrices,
    default_print_method: product.defaultPrintMethod,
    supports_long_sleeve: product.supportsLongSleeve,
    supports_zipper: product.supportsZipper,
    estimated_days_min: product.estimatedDaysMin,
    estimated_days_max: product.estimatedDaysMax,
    highlights: product.highlights,
    aliases: product.aliases || []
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
    best_for: fabric.bestFor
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
  normalizeKey,
  getProductById,
  getProductBySlug,
  getFabricByCode,
  getFabricById,
  getDiscountTier,
  productMatchesCategory,
  filterProductsByCategory,
  toApiProduct,
  toApiFabric
};
