#!/usr/bin/env node
/**
 * Seed katalog PostgreSQL dari dataset DS (sumber tunggal `src/data/catalog.js`
 * yang digenerate dari `ai-ml/data/*.csv`).
 *
 * Pemakaian:
 *   npm run db:init
 *
 * Prasyarat: migration Supabase sudah diterapkan (`npm run db:migrate`).
 * Script tidak membuat schema/auto-DDL dan tidak mengunggah foto produk.
 * Foto produk diunggah terpisah lewat `scripts/uploadCatalogImages.js`.
 *
 * Aman dijalankan berulang (idempotent):
 * - kategori/bahan/produk DS di-upsert berdasarkan slug/code/product_code;
 * - produk template lama dinonaktifkan (soft-delete, bukan dihapus);
 * - aturan harga DS di-upsert berdasarkan `rule_code` (RLxxx);
 * - gambar `placehold.co` dibersihkan dari `product_images`.
 */

const path = require('node:path');

require('dotenv').config({
  path: path.join(__dirname, '..', '.env'),
  quiet: true
});

const postgres = require('../src/services/database/postgres');
const {
  CATEGORIES,
  FABRICS,
  PRODUCTS,
  PRICING_RULES
} = require('../src/data/catalog');
const { seedAdmin } = require('./seedAdmin');

const REQUIRED_TABLES = [
  'categories',
  'products',
  'product_images',
  'materials',
  'product_materials',
  'pricing_rules',
  'chat_sessions',
  'chat_messages',
  'users',
  'order_notes'
];

const OLD_TEMPLATE_SLUGS = [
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

const DS_SOURCE_NOTE =
  'Diselaraskan dari dataset DS (ai-ml/data/aturan_harga_tunggal.csv)';

function mapSourceType(statusRule) {
  if (statusRule === 'estimasi_pasar') return 'public';
  if (statusRule === 'estimasi_faq' || statusRule === 'estimasi_simulasi') {
    return 'synthetic';
  }
  return 'owner';
}

async function assertRequiredTables(client) {
  const { rows } = await client.query(
    `SELECT t AS table_name,
            to_regclass('public.' || t) IS NOT NULL AS exists
     FROM unnest($1::text[]) AS t`,
    [REQUIRED_TABLES]
  );

  const missing = rows
    .filter((row) => !row.exists)
    .map((row) => `public.${row.table_name}`);

  if (missing.length > 0) {
    throw new Error(
      `Tabel hasil migration belum ada: ${missing.join(', ')}. ` +
        'Jalankan "npm run db:migrate" terlebih dahulu.'
    );
  }
}

async function seedCategories(client) {
  for (const category of CATEGORIES) {
    await client.query(
      `INSERT INTO public.categories (name, slug, description, sort_order, is_active)
       VALUES ($1, $2, $3, $4, true)
       ON CONFLICT (slug) DO UPDATE SET
         name = EXCLUDED.name,
         description = EXCLUDED.description,
         sort_order = EXCLUDED.sort_order,
         is_active = true,
         updated_at = now()`,
      [
        category.name,
        category.slug,
        category.description,
        category.sort_order
      ]
    );
  }

  const activeSlugs = CATEGORIES.map((category) => category.slug);
  await client.query(
    `UPDATE public.categories
        SET is_active = false, updated_at = now()
      WHERE slug <> ALL($1::text[]) AND is_active = true`,
    [activeSlugs]
  );
}

async function seedMaterials(client) {
  for (const fabric of FABRICS) {
    await client.query(
      `INSERT INTO public.materials
         (code, name, description, characteristics, usage_notes,
          category_suitability, thickness, gsm, best_for, is_active)
       VALUES ($1, $2, NULL, $3, NULL, $4::text[], $5, $6, $7, true)
       ON CONFLICT (code) DO UPDATE SET
         name = EXCLUDED.name,
         characteristics = EXCLUDED.characteristics,
         category_suitability = EXCLUDED.category_suitability,
         thickness = EXCLUDED.thickness,
         gsm = EXCLUDED.gsm,
         best_for = EXCLUDED.best_for,
         is_active = true,
         updated_at = now()`,
      [
        fabric.code,
        fabric.name,
        fabric.characteristics,
        fabric.category_suitability ?? [],
        fabric.thickness ?? '',
        fabric.gsm ?? '',
        fabric.bestFor ?? ''
      ]
    );
  }

  const activeCodes = FABRICS.map((fabric) => fabric.code);
  await client.query(
    `UPDATE public.materials
        SET is_active = false, updated_at = now()
      WHERE code <> ALL($1::text[]) AND is_active = true`,
    [activeCodes]
  );
}

async function seedProducts(client) {
  for (const product of PRODUCTS) {
    const result = await client.query(
      `INSERT INTO public.products
         (category_id, name, slug, description, is_active,
          min_order, is_featured, supports_long_sleeve, long_sleeve_surcharge,
          supports_zipper, estimated_days_min, estimated_days_max,
          default_print_method, highlights, aliases,
          product_code, model, drive_file_id)
       SELECT c.id, $1, $2, $3, true,
              $4, $5, $6, $7,
              $8, $9, $10,
              $11, $12::jsonb, $13::text[],
              $14, $15, $16
       FROM public.categories c
       WHERE c.slug = $17
       ON CONFLICT (slug) DO UPDATE SET
         category_id = EXCLUDED.category_id,
         name = EXCLUDED.name,
         description = EXCLUDED.description,
         is_active = true,
         min_order = EXCLUDED.min_order,
         is_featured = EXCLUDED.is_featured,
         supports_long_sleeve = EXCLUDED.supports_long_sleeve,
         long_sleeve_surcharge = EXCLUDED.long_sleeve_surcharge,
         supports_zipper = EXCLUDED.supports_zipper,
         estimated_days_min = EXCLUDED.estimated_days_min,
         estimated_days_max = EXCLUDED.estimated_days_max,
         default_print_method = EXCLUDED.default_print_method,
         highlights = EXCLUDED.highlights,
         aliases = EXCLUDED.aliases,
         product_code = EXCLUDED.product_code,
         model = EXCLUDED.model,
         drive_file_id = EXCLUDED.drive_file_id,
         updated_at = now()`,
      [
        product.name,
        product.slug,
        product.description,
        product.min_order,
        Boolean(product.is_featured),
        Boolean(product.supportsLongSleeve),
        Number(product.longSleeveSurcharge || 0),
        Boolean(product.supportsZipper),
        product.estimatedDaysMin,
        product.estimatedDaysMax,
        product.defaultPrintMethod,
        JSON.stringify(product.highlights ?? []),
        product.aliases ?? [],
        product.product_code,
        product.model,
        product.drive_file_id,
        product.category
      ]
    );

    if (result.rowCount === 0) {
      throw new Error(
        `Kategori "${product.category}" untuk produk "${product.slug}" tidak ditemukan.`
      );
    }
  }

  // Produk template lama tidak dihapus, hanya dinonaktifkan agar keluar dari
  // katalog aktif dan riwayat pesanan tetap aman.
  await client.query(
    `UPDATE public.products
        SET is_active = false, updated_at = now()
      WHERE slug = ANY($1::text[]) AND is_active = true`,
    [OLD_TEMPLATE_SLUGS]
  );

  // Aturan harga milik produk nonaktif juga dinonaktifkan agar tidak
  // mengganggu agregasi pricing_rules live.
  await client.query(
    `UPDATE public.pricing_rules pr
        SET is_active = false, updated_at = now()
       FROM public.products p
      WHERE pr.product_id = p.id
        AND p.is_active = false
        AND pr.is_active = true`
  );
}

async function cleanupPlaceholderImages(client) {
  // DS tidak memakai gambar placeholder; foto produk diunggah ke Supabase
  // Storage lewat scripts/uploadCatalogImages.js.
  await client.query(
    `DELETE FROM public.product_images
      WHERE image_url ILIKE '%placehold.co%'`
  );
}

async function seedProductMaterials(client) {
  for (const product of PRODUCTS) {
    const materialCode = product.compatibleFabrics?.[0];
    if (!materialCode) {
      throw new Error(`Produk "${product.slug}" tidak memiliki bahan.`);
    }

    const { rows } = await client.query(
      'SELECT id FROM public.products WHERE product_code = $1 LIMIT 1',
      [product.product_code]
    );
    if (rows.length === 0) {
      throw new Error(`Produk "${product.product_code}" tidak ditemukan.`);
    }
    const productId = rows[0].id;

    const { rows: materialRows } = await client.query(
      'SELECT id FROM public.materials WHERE code = $1 LIMIT 1',
      [materialCode]
    );
    if (materialRows.length === 0) {
      throw new Error(`Bahan "${materialCode}" tidak ditemukan.`);
    }
    const materialId = materialRows[0].id;

    // Relasi bahan DS bersifat tunggal per produk.
    await client.query(
      `DELETE FROM public.product_materials
        WHERE product_id = $1 AND material_id <> $2`,
      [productId, materialId]
    );
    await client.query(
      'UPDATE public.product_materials SET is_default = false WHERE product_id = $1',
      [productId]
    );
    await client.query(
      `INSERT INTO public.product_materials (product_id, material_id, is_default)
       VALUES ($1, $2, true)
       ON CONFLICT (product_id, material_id) DO UPDATE SET is_default = true`,
      [productId, materialId]
    );
  }
}

async function upsertGlobalPricingRule(client, rule) {
  await client.query(
    `INSERT INTO public.pricing_rules (
       product_id, material_id, min_quantity, max_quantity,
       min_unit_price, max_unit_price, min_additional_fee, max_additional_fee,
       calculation_notes, source_type, source_note,
       owner_approved, owner_approved_at, is_active,
       rule_code, component_name, service_type, material_provider,
       status_rule, unit
     )
     VALUES (
       NULL, NULL, $1, $2,
       $3, $4, 0, 0,
       $5, $6, $7,
       true, now(), true,
       $8, $9, $10, $11,
       $12, $13
     )
     ON CONFLICT (rule_code) WHERE rule_code IS NOT NULL DO UPDATE SET
       product_id = NULL,
       material_id = NULL,
       min_quantity = EXCLUDED.min_quantity,
       max_quantity = EXCLUDED.max_quantity,
       min_unit_price = EXCLUDED.min_unit_price,
       max_unit_price = EXCLUDED.max_unit_price,
       min_additional_fee = EXCLUDED.min_additional_fee,
       max_additional_fee = EXCLUDED.max_additional_fee,
       calculation_notes = EXCLUDED.calculation_notes,
       source_type = EXCLUDED.source_type,
       source_note = EXCLUDED.source_note,
       owner_approved = EXCLUDED.owner_approved,
       owner_approved_at = COALESCE(
         public.pricing_rules.owner_approved_at,
         EXCLUDED.owner_approved_at
       ),
       is_active = true,
       component_name = EXCLUDED.component_name,
       service_type = EXCLUDED.service_type,
       material_provider = EXCLUDED.material_provider,
       status_rule = EXCLUDED.status_rule,
       unit = EXCLUDED.unit,
       updated_at = now()`,
    [
      rule.min_quantity,
      rule.max_quantity,
      rule.min_unit_price,
      rule.max_unit_price,
      rule.notes,
      mapSourceType(rule.status_rule),
      `${DS_SOURCE_NOTE}: ${rule.notes}`,
      rule.rule_code,
      rule.component_name,
      rule.service_type,
      rule.material_provider,
      rule.status_rule,
      rule.unit
    ]
  );
}

async function upsertProductPricingRule(client, rule) {
  const result = await client.query(
    `INSERT INTO public.pricing_rules (
       product_id, material_id, min_quantity, max_quantity,
       min_unit_price, max_unit_price, min_additional_fee, max_additional_fee,
       calculation_notes, source_type, source_note,
       owner_approved, owner_approved_at, is_active,
       rule_code, component_name, service_type, material_provider,
       status_rule, unit
     )
     SELECT
       p.id, pm.material_id, $1, $2,
       $3, $4, 0, 0,
       $5, $6, $7,
       true, now(), true,
       $8, $9, $10, $11,
       $12, $13
     FROM public.products p
     JOIN public.product_materials pm
       ON pm.product_id = p.id AND pm.is_default = true
     WHERE p.product_code = $14
     LIMIT 1
     ON CONFLICT (rule_code) WHERE rule_code IS NOT NULL DO UPDATE SET
       product_id = EXCLUDED.product_id,
       material_id = EXCLUDED.material_id,
       min_quantity = EXCLUDED.min_quantity,
       max_quantity = EXCLUDED.max_quantity,
       min_unit_price = EXCLUDED.min_unit_price,
       max_unit_price = EXCLUDED.max_unit_price,
       min_additional_fee = EXCLUDED.min_additional_fee,
       max_additional_fee = EXCLUDED.max_additional_fee,
       calculation_notes = EXCLUDED.calculation_notes,
       source_type = EXCLUDED.source_type,
       source_note = EXCLUDED.source_note,
       owner_approved = EXCLUDED.owner_approved,
       owner_approved_at = COALESCE(
         public.pricing_rules.owner_approved_at,
         EXCLUDED.owner_approved_at
       ),
       is_active = true,
       component_name = EXCLUDED.component_name,
       service_type = EXCLUDED.service_type,
       material_provider = EXCLUDED.material_provider,
       status_rule = EXCLUDED.status_rule,
       unit = EXCLUDED.unit,
       updated_at = now()`,
    [
      rule.min_quantity,
      rule.max_quantity,
      rule.min_unit_price,
      rule.max_unit_price,
      rule.notes,
      mapSourceType(rule.status_rule),
      `${DS_SOURCE_NOTE}: ${rule.notes}`,
      rule.rule_code,
      rule.component_name,
      rule.service_type,
      rule.material_provider,
      rule.status_rule,
      rule.unit,
      rule.product_code
    ]
  );

  if (result.rowCount === 0) {
    throw new Error(
      `Gagal seed pricing_rules ${rule.rule_code} untuk produk "${rule.product_code}".`
    );
  }
}

async function seedPricingRules(client) {
  // Nonaktifkan aturan lama non-DS/template yang masih aktif agar tidak
  // bentrok dengan aturan DS yang akan di-upsert.
  await client.query(
    `UPDATE public.pricing_rules
        SET is_active = false, updated_at = now()
      WHERE is_active = true
        AND (rule_code IS NULL OR rule_code NOT LIKE 'RL%')`
  );

  for (const rule of PRICING_RULES) {
    if (!rule.product_code) {
      await upsertGlobalPricingRule(client, rule);
    } else {
      await upsertProductPricingRule(client, rule);
    }
  }

  const activeRuleCodes = PRICING_RULES.map((rule) => rule.rule_code);
  await client.query(
    `UPDATE public.pricing_rules
        SET is_active = false, updated_at = now()
      WHERE rule_code LIKE 'RL%'
        AND rule_code <> ALL($1::text[])
        AND is_active = true`,
    [activeRuleCodes]
  );
}

async function syncSequences(client) {
  for (const table of ['products', 'materials', 'categories', 'pricing_rules']) {
    await client.query(
      `SELECT setval(
         pg_get_serial_sequence('public.${table}', 'id'),
         COALESCE((SELECT MAX(id) FROM public.${table}), 1),
         true
       )`
    );
  }
}

async function seedCatalog() {
  const pool = postgres.getPool();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    await assertRequiredTables(client);
    await seedCategories(client);
    await seedMaterials(client);
    await seedProducts(client);
    await cleanupPlaceholderImages(client);
    await seedProductMaterials(client);
    await seedPricingRules(client);
    await syncSequences(client);

    await client.query('COMMIT');
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // Abaikan error rollback agar error asli tetap dilempar.
    }
    throw error;
  } finally {
    client.release();
  }
}

async function main() {
  if (!postgres.isDatabaseConfigured()) {
    throw new Error(
      'DATABASE_URL belum diisi. Tambahkan DATABASE_URL di backend/.env lalu jalankan ulang.'
    );
  }

  console.log(
    'Seeding katalog DS (kategori, bahan, produk, relasi, aturan harga)...'
  );
  await seedCatalog();

  console.log('Seeding admin dashboard awal...');
  await seedAdmin();

  const { rows } = await postgres.query(
    `SELECT
       (SELECT COUNT(*)::int FROM public.categories WHERE is_active = true) AS categories_active,
       (SELECT COUNT(*)::int FROM public.products WHERE is_active = true) AS products_active,
       (SELECT COUNT(*)::int FROM public.products WHERE is_active = false) AS products_inactive,
       (SELECT COUNT(*)::int FROM public.materials WHERE is_active = true) AS materials_active,
       (SELECT COUNT(*)::int FROM public.product_images) AS product_images,
       (SELECT COUNT(*)::int FROM public.product_materials) AS product_materials,
       (SELECT COUNT(*)::int FROM public.pricing_rules WHERE is_active = true) AS pricing_rules_active,
       (SELECT COUNT(*)::int FROM public.pricing_rules WHERE rule_code IS NOT NULL AND is_active = true) AS pricing_rules_ds,
       (SELECT COUNT(*)::int FROM public.users) AS users,
       (SELECT COUNT(*)::int FROM public.order_notes) AS order_notes`
  );

  console.log('Selesai. Jumlah data di database:', rows[0]);
}

main()
  .catch((error) => {
    console.error(`\n[DB INIT GAGAL] ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await postgres.closeDatabase();
  });
