#!/usr/bin/env node
/**
 * Generator katalog backend dari dataset DS (CSV sumber tunggal).
 *
 * Pemakaian:
 *   node backend/scripts/generateCatalogFromDs.js
 *
 * Input (read-only):
 *   ai-ml/data/katalog.csv
 *   ai-ml/data/bahan.csv
 *   ai-ml/data/aturan_harga_tunggal.csv
 *   ai-ml/data/faq.csv
 *
 * Output:
 *   backend/src/data/dsCatalogData.js
 *
 * Script tidak mengubah CSV sumber, tidak menghubungi database, dan tidak
 * membutuhkan dependency tambahan. Output deterministik (aman dijalankan
 * berulang) sehingga bisa dipakai untuk memverifikasi idempotensi.
 */

const fs = require('node:fs');
const path = require('node:path');

const BACKEND_DIR = path.join(__dirname, '..');
const REPO_DIR = path.join(BACKEND_DIR, '..');
const DATA_DIR = path.join(REPO_DIR, 'ai-ml', 'data');
const OUTPUT_FILE = path.join(BACKEND_DIR, 'src', 'data', 'dsCatalogData.js');

const REQUIRED_COUNTS = {
  katalog: 30,
  bahan: 16,
  aturan: 36,
  faq: 8
};

// Pemetaan eksplisit 1:1 antara kode produk DS dan nama file foto lokal.
// Folder foto berada di luar repo dan bersifat read-only untuk script ini.
const PHOTO_FILE_BY_PRODUCT_CODE = {
  PR001: 'celana carpenter(canvas).jpg',
  PR002: 'celana pendek garis.jpg',
  PR003: 'Celana Bordir (Twill).jpg',
  PR004: 'celana pendek jeans wash (denim).jpg',
  PR005: 'Celana Jorts (Corduroy).jpg',
  PR006: 'celana jorts (fleece).jpg',
  PR007: 'celana cargo boardshort pendek (twill).jpg',
  PR009: 'jaket windbreaker(parasut).jpg',
  PR010: 'Celana Boardshort Cargo (Canvas).jpg',
  PR011: 'Celana Boardshort Summer (Microfiber).jpg',
  PR012: 'Celana Cutbray tali samping(Denim Spandex).jpg',
  PR013: 'Celana Denim Cutbray Washed (Stretch Denim).jpg',
  PR014: 'Celana Cutbray Tali Depan.jpg',
  PR015: 'Celana Jeans Benang Putih (Denim).jpg',
  PR016: 'Celana Boardshort Tali (Twill).jpg',
  PR017: 'Kemeja Lengan Pendek (Cottoon Poplin).jpg',
  PR018: 'celana boardshort klasik wanita (terry).jpg',
  PR019: 'jaket jeans berkerah (denim).jpg',
  PR020: 'celana pendek kantong jaring.jpg',
  PR022: 'celana boardshort kargo (nilon).jpg',
  PR023: 'kemeja lengan pendek (drill).jpg',
  PR024: 'Jacket Klasik (Fleece).jpg',
  PR025: 'Hoodie Ritsleting (Fleece).jpg',
  PR026: 'Jacket Kerah Tinggi (Fleece).jpg',
  PR027: 'kemeja lengan pendek (american drill).jpg',
  PR028: 'Kemeja Summer (Linen).jpg',
  PR029: 'kemeja formal_ pdh (american drill).jpg',
  PR030: 'jaket hoodie fleece.jpg',
  PR031: 'kemeja bordir _ seragam hotel (american drill).jpg',
  PR033: 'celana panjang chinos (twill).jpg'
};

function slugify(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

/**
 * Parser CSV kecil yang mendukung field berkutip, koma di dalam kutip, dan
 * escaped quote (""). Cukup untuk 4 CSV dataset DS.
 */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  const source = text.replace(/^\uFEFF/, '');

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];

    if (inQuotes) {
      if (char === '"') {
        if (source[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (char !== '\r') {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  if (rows.length === 0) return [];

  const header = rows[0].map((name) => name.trim());
  return rows
    .slice(1)
    .filter((values) => values.some((value) => String(value).trim() !== ''))
    .map((values) => {
      const entry = {};
      header.forEach((name, index) => {
        entry[name] = (values[index] ?? '').trim();
      });
      return entry;
    });
}

function readCsv(fileName) {
  const filePath = path.join(DATA_DIR, fileName);
  if (!fs.existsSync(filePath)) {
    throw new Error(`CSV sumber tidak ditemukan: ${filePath}`);
  }
  return parseCsv(fs.readFileSync(filePath, 'utf8'));
}

function extractDriveFileId(url) {
  const match = String(url ?? '').match(/\/d\/([^/]+)/);
  return match ? match[1] : '';
}

function toInteger(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : fallback;
}

function uniqueSorted(values) {
  return [...new Set(values)];
}

function buildCatalog() {
  const catalogRows = readCsv('katalog.csv');
  const materialRows = readCsv('bahan.csv');
  const pricingRows = readCsv('aturan_harga_tunggal.csv');
  const faqRows = readCsv('faq.csv');

  if (catalogRows.length !== REQUIRED_COUNTS.katalog) {
    throw new Error(
      `katalog.csv harus berisi ${REQUIRED_COUNTS.katalog} produk, ditemukan ${catalogRows.length}.`
    );
  }
  if (materialRows.length !== REQUIRED_COUNTS.bahan) {
    throw new Error(
      `bahan.csv harus berisi ${REQUIRED_COUNTS.bahan} bahan, ditemukan ${materialRows.length}.`
    );
  }
  if (pricingRows.length !== REQUIRED_COUNTS.aturan) {
    throw new Error(
      `aturan_harga_tunggal.csv harus berisi ${REQUIRED_COUNTS.aturan} aturan, ditemukan ${pricingRows.length}.`
    );
  }
  if (faqRows.length !== REQUIRED_COUNTS.faq) {
    throw new Error(
      `faq.csv harus berisi ${REQUIRED_COUNTS.faq} FAQ, ditemukan ${faqRows.length}.`
    );
  }

  const productCodes = catalogRows.map((row) => row.id_produk);
  if (new Set(productCodes).size !== productCodes.length) {
    throw new Error('id_produk pada katalog.csv tidak unik.');
  }

  const missingPhotos = productCodes.filter(
    (code) => !PHOTO_FILE_BY_PRODUCT_CODE[code]
  );
  const extraPhotos = Object.keys(PHOTO_FILE_BY_PRODUCT_CODE).filter(
    (code) => !productCodes.includes(code)
  );
  if (missingPhotos.length > 0 || extraPhotos.length > 0) {
    throw new Error(
      `Pemetaan foto tidak lengkap. Tanpa foto: ${missingPhotos.join(', ') || '-'}. ` +
        `Kode di luar katalog: ${extraPhotos.join(', ') || '-'}.`
    );
  }

  const photoFiles = Object.values(PHOTO_FILE_BY_PRODUCT_CODE);
  if (new Set(photoFiles.map((name) => name.toLowerCase())).size !== photoFiles.length) {
    throw new Error('Ada nama file foto yang dipakai lebih dari satu kali.');
  }

  const categoryOrder = ['Celana', 'Jaket', 'Kemeja'];
  const categoryNames = uniqueSorted(catalogRows.map((row) => row.kategori));
  const unknownCategories = categoryNames.filter(
    (name) => !categoryOrder.includes(name)
  );
  if (unknownCategories.length > 0) {
    throw new Error(`Kategori baru di luar skema DS: ${unknownCategories.join(', ')}.`);
  }

  const categories = categoryOrder.map((name, index) => ({
    slug: slugify(name),
    name,
    description: `Katalog produk ${name.toLowerCase()} Ken Konveksi.`,
    sort_order: index + 1
  }));

  const materials = materialRows
    .map((row) => {
      const code = slugify(row.bahan);
      const linkedProducts = catalogRows.filter((product) => product.bahan === row.bahan);
      const productCodesForMaterial = linkedProducts.map((product) => product.id_produk);

      if (toInteger(row.jumlah_produk, 0) !== productCodesForMaterial.length) {
        throw new Error(
          `jumlah_produk untuk bahan "${row.bahan}" tidak konsisten dengan katalog.csv.`
        );
      }
      const declared = String(row.id_produk || '')
        .split('|')
        .map((value) => value.trim())
        .filter(Boolean);
      if (declared.join('|') !== productCodesForMaterial.join('|')) {
        throw new Error(
          `Daftar id_produk untuk bahan "${row.bahan}" tidak konsisten.`
        );
      }

      return {
        code,
        name: row.bahan,
        category_suitability: uniqueSorted(
          linkedProducts.map((product) => slugify(product.kategori))
        ),
        product_codes: productCodesForMaterial,
        gsm: '',
        thickness: '',
        characteristics: `Bahan ${row.bahan} untuk produk ${uniqueSorted(
          linkedProducts.map((product) => product.kategori)
        ).join(', ')}.`,
        best_for: uniqueSorted(linkedProducts.map((product) => product.model)).join(', ')
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name, 'id'));

  if (new Set(materials.map((material) => material.code)).size !== materials.length) {
    throw new Error('Kode bahan hasil normalisasi tidak unik.');
  }

  const materialCodeByName = new Map(
    materials.map((material) => [material.name, material.code])
  );

  const pricingRules = pricingRows.map((row) => {
    const productCode = row.id_produk === 'GLOBAL' ? null : row.id_produk;
    return {
      rule_code: row.id_aturan,
      product_code: productCode,
      component_name: row.nama_komponen,
      service_type: row.jenis_layanan,
      material_provider: row.penyedia_bahan,
      min_quantity: toInteger(row.min_pcs, 1),
      max_quantity: toInteger(row.max_pcs, 99999),
      min_unit_price: toInteger(row.tarif_min_rp, 0),
      max_unit_price: toInteger(row.tarif_maks_rp, 0),
      unit: row.satuan,
      status_rule: row.status_aturan,
      notes: row.keterangan
    };
  });

  const globalPricingRules = pricingRules.filter((rule) => !rule.product_code);
  const productPricingRules = pricingRules.filter((rule) => rule.product_code);

  const rulesByProduct = new Map();
  for (const rule of productPricingRules) {
    if (!rulesByProduct.has(rule.product_code)) {
      rulesByProduct.set(rule.product_code, []);
    }
    rulesByProduct.get(rule.product_code).push(rule);
  }

  const productsWithRules = productCodes.filter(
    (code) => !rulesByProduct.has(code)
  );
  if (productsWithRules.length > 0) {
    throw new Error(
      `Produk tanpa aturan harga: ${productsWithRules.join(', ')}.`
    );
  }

  const usedSlugs = new Set();
  const products = [...catalogRows]
    .sort((left, right) => left.id_produk.localeCompare(right.id_produk))
    .map((row) => {
      const materialCode = materialCodeByName.get(row.bahan);
      if (!materialCode) {
        throw new Error(`Bahan "${row.bahan}" pada ${row.id_produk} tidak ada di bahan.csv.`);
      }

      const baseSlug = slugify(`${row.kategori} ${row.bahan} ${row.model}`);
      let slug = baseSlug;
      let suffix = 2;
      while (usedSlugs.has(slug)) {
        slug = `${baseSlug}-${suffix}`;
        suffix += 1;
      }
      usedSlugs.add(slug);

      const rules = rulesByProduct.get(row.id_produk);
      const serviceTypes = uniqueSorted(rules.map((rule) => rule.service_type));

      return {
        product_code: row.id_produk,
        category: slugify(row.kategori),
        category_name: row.kategori,
        material: row.bahan,
        material_code: materialCode,
        model: row.model,
        slug,
        name: `${row.model} \u2013 ${row.bahan}`,
        drive_url: row.foto_produk,
        drive_file_id: extractDriveFileId(row.foto_produk),
        photo_file: PHOTO_FILE_BY_PRODUCT_CODE[row.id_produk],
        image_url: '',
        pricing_rule_codes: rules.map((rule) => rule.rule_code),
        service_types: serviceTypes,
        description: `${row.model} berbahan ${row.bahan} untuk kategori ${row.kategori}.`,
        highlights: [
          `Model ${row.model}`,
          `Bahan ${row.bahan}`,
          `Layanan: ${serviceTypes.join(', ')}`
        ]
      };
    });

  const faqs = faqRows.map((row) => ({
    topic: row.topik,
    question: row.pertanyaan,
    answer: row.jawaban
  }));

  return {
    source: {
      dataset: 'DS Ken Konveksi',
      files: [
        'ai-ml/data/katalog.csv',
        'ai-ml/data/bahan.csv',
        'ai-ml/data/aturan_harga_tunggal.csv',
        'ai-ml/data/faq.csv'
      ],
      counts: {
        categories: categories.length,
        products: products.length,
        materials: materials.length,
        pricing_rules: pricingRules.length,
        global_pricing_rules: globalPricingRules.length,
        faqs: faqs.length
      }
    },
    categories,
    materials,
    products,
    pricing_rules: pricingRules,
    faqs
  };
}

function serialize(data) {
  const header = [
    '/**',
    ' * FILE HASIL GENERATOR — JANGAN DIEDIT MANUAL.',
    ' * Sumber: ai-ml/data/*.csv (katalog, bahan, aturan_harga_tunggal, faq).',
    ' * Regenerasi: node backend/scripts/generateCatalogFromDs.js',
    ' */',
    ''
  ].join('\n');

  return `${header}module.exports = ${JSON.stringify(data, null, 2)};\n`;
}

function main() {
  const data = buildCatalog();
  const output = serialize(data);

  if (fs.existsSync(OUTPUT_FILE)) {
    const previous = fs.readFileSync(OUTPUT_FILE, 'utf8');
    if (previous === output) {
      console.log('Tidak ada perubahan. dsCatalogData.js sudah sinkron dengan CSV DS.');
      console.log(JSON.stringify(data.source.counts, null, 2));
      return;
    }
  }

  fs.writeFileSync(OUTPUT_FILE, output, 'utf8');
  console.log(`Berhasil menulis ${path.relative(REPO_DIR, OUTPUT_FILE)}.`);
  console.log(JSON.stringify(data.source.counts, null, 2));
}

try {
  main();
} catch (error) {
  console.error(`[GENERATE CATALOG GAGAL] ${error.message}`);
  process.exitCode = 1;
}
