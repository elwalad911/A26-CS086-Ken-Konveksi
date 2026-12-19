#!/usr/bin/env node
/**
 * Seed katalog PostgreSQL dari sumber kanonik (`src/data/catalog.js`).
 *
 * Pemakaian:
 *   npm run db:init
 *
 * Prasyarat: migration Supabase (schema 8 tabel + `public.users`) sudah
 * diterapkan. Script tidak lagi membuat schema/auto-DDL.
 *
 * Aman dijalankan berulang (idempotent): seluruh seed katalog berjalan dalam
 * satu transaksi dan memakai ON CONFLICT sesuai constraint/index live.
 */

const path = require('node:path');

require('dotenv').config({
  path: path.join(__dirname, '..', '.env'),
  quiet: true
});

const postgres = require('../src/services/database/postgres');
const {
  PRODUCTS,
  FABRICS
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

// Seluruh kategori kanonik agar db:init aman dijalankan setelah migrate fresh.
const CATEGORIES = [
  {
    slug: 'kemeja',
    name: 'Kemeja',
    description: 'Produk kemeja PDH/PDL dan seragam kerja custom.',
    sort_order: 1
  },
  {
    slug: 'jaket',
    name: 'Jaket',
    description: 'Produk hoodie, varsity, coach, dan bomber custom.',
    sort_order: 2
  },
  {
    slug: 'seragam',
    name: 'Seragam',
    description: 'Produk jersey olahraga, almamater, dan wearpack custom.',
    sort_order: 3
  },
  {
    slug: 'kaos',
    name: 'Kaos',
    description: 'Produk kaos custom.',
    sort_order: 4
  },
  {
    slug: 'polo',
    name: 'Polo',
    description: 'Produk polo shirt custom.',
    sort_order: 5
  },
  {
    slug: 'totebag',
    name: 'Totebag',
    description: 'Produk totebag custom.',
    sort_order: 6
  }
];

const PRICING_NOTES =
  'Seed harga dasar dari backend/src/data/catalog.js (fabricPrices)';
const PRICING_SOURCE_NOTE =
  'Diselaraskan dari katalog kanonik repo; perlu verifikasi owner';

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
         is_active = EXCLUDED.is_active,
         updated_at = now()`,
      [
        category.name,
        category.slug,
        category.description,
        category.sort_order
      ]
    );
  }
}

async function seedMaterials(client) {
  for (const fabric of FABRICS) {
    await client.query(
      `INSERT INTO public.materials
         (id, code, name, description, characteristics, usage_notes,
          category_suitability, thickness, gsm, best_for, is_active)
       VALUES ($1, $2, $3, NULL, $4, NULL, $5::text[], $6, $7, $8, true)
       ON CONFLICT (code) DO UPDATE SET
         name = EXCLUDED.name,
         description = COALESCE(public.materials.description, EXCLUDED.description),
         characteristics = EXCLUDED.characteristics,
         usage_notes = COALESCE(public.materials.usage_notes, EXCLUDED.usage_notes),
         category_suitability = EXCLUDED.category_suitability,
         thickness = EXCLUDED.thickness,
         gsm = EXCLUDED.gsm,
         best_for = EXCLUDED.best_for,
         is_active = EXCLUDED.is_active,
         updated_at = now()`,
      [
        fabric.id,
        fabric.code,
        fabric.name,
        fabric.characteristics,
        fabric.category_suitability ?? [],
        fabric.thickness,
        fabric.gsm,
        fabric.bestFor
      ]
    );
  }
}

async function seedProducts(client) {
  for (const product of PRODUCTS) {
    const result = await client.query(
      `INSERT INTO public.products
         (id, category_id, name, slug, description, is_active,
          min_order, is_featured, supports_long_sleeve, long_sleeve_surcharge,
          supports_zipper, estimated_days_min, estimated_days_max,
          default_print_method, highlights, aliases)
       SELECT $1, c.id, $2, $3, $4, true,
              $5, $6, $7, $8,
              $9, $10, $11,
              $12, $13::jsonb, $14::text[]
       FROM public.categories c
       WHERE c.slug = $15
       ON CONFLICT (slug) DO UPDATE SET
         category_id = EXCLUDED.category_id,
         name = EXCLUDED.name,
         description = EXCLUDED.description,
         is_active = EXCLUDED.is_active,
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
         updated_at = now()`,
      [
        product.id,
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
        product.category
      ]
    );

    if (result.rowCount === 0) {
      throw new Error(
        `Kategori "${product.category}" untuk produk "${product.slug}" tidak ditemukan.`
      );
    }
  }
}

async function seedProductImages(client) {
  for (const product of PRODUCTS) {
    if (!product.image_url) continue;

    const result = await client.query(
      `INSERT INTO public.product_images
         (product_id, image_url, alt_text, sort_order, permission_approved)
       SELECT p.id, $1, $2, 0, true
       FROM public.products p
       WHERE p.slug = $3
       ON CONFLICT (product_id, md5(image_url)) DO UPDATE SET
         alt_text = EXCLUDED.alt_text,
         sort_order = EXCLUDED.sort_order,
         permission_approved = EXCLUDED.permission_approved`,
      [product.image_url, product.name, product.slug]
    );

    if (result.rowCount === 0) {
      throw new Error(`Produk "${product.slug}" tidak ditemukan untuk product_images.`);
    }
  }
}

async function upsertProductMaterial(client, productSlug, materialCode, isDefault) {
  const result = await client.query(
    `INSERT INTO public.product_materials (product_id, material_id, is_default)
     SELECT p.id, m.id, $1
     FROM public.products p
     JOIN public.materials m ON m.code = $2
     WHERE p.slug = $3
     ON CONFLICT (product_id, material_id) DO UPDATE SET
       is_default = EXCLUDED.is_default`,
    [isDefault, materialCode, productSlug]
  );

  if (result.rowCount === 0) {
    throw new Error(
      `Pasangan product_materials tidak valid: "${productSlug}" + "${materialCode}".`
    );
  }
}

async function seedProductMaterials(client) {
  const materialCodes = new Set(FABRICS.map((fabric) => fabric.code));

  for (const product of PRODUCTS) {
    const compatible = product.compatibleFabrics ?? [];

    for (const materialCode of compatible) {
      if (!materialCodes.has(materialCode)) {
        throw new Error(
          `Bahan "${materialCode}" pada produk "${product.slug}" tidak ada di FABRICS.`
        );
      }
    }

    // Dua tahap agar partial unique index "maksimal 1 default per produk"
    // tetap terpenuhi bila default bergeser pada seed ulang.
    for (const materialCode of compatible) {
      await upsertProductMaterial(client, product.slug, materialCode, false);
    }

    if (compatible.length > 0) {
      await upsertProductMaterial(client, product.slug, compatible[0], true);
    }
  }
}

async function seedPricingRules(client) {
  const materialCodes = new Set(FABRICS.map((fabric) => fabric.code));

  for (const product of PRODUCTS) {
    const prices = product.fabricPrices ?? {};
    const compatible = product.compatibleFabrics ?? [];

    for (const materialCode of compatible) {
      if (!Object.prototype.hasOwnProperty.call(prices, materialCode)) {
        throw new Error(
          `Harga bahan "${materialCode}" untuk produk "${product.slug}" belum tersedia.`
        );
      }
    }

    for (const [materialCode, unitPrice] of Object.entries(prices)) {
      if (!compatible.includes(materialCode) || !materialCodes.has(materialCode)) {
        throw new Error(
          `Harga bahan "${materialCode}" tidak ada di compatibleFabrics/FABRICS untuk produk "${product.slug}".`
        );
      }

      const result = await client.query(
        `INSERT INTO public.pricing_rules (
           product_id, material_id, min_quantity, max_quantity,
           min_unit_price, max_unit_price, min_additional_fee, max_additional_fee,
           calculation_notes, source_type, source_note,
           owner_approved, owner_approved_at, is_active
         )
         SELECT p.id, m.id, p.min_order, NULL::integer,
                $1, $1, 0, 0,
                $2, 'synthetic', $3,
                true, now(), true
         FROM public.products p
         JOIN public.materials m ON m.code = $4
         WHERE p.slug = $5
         ON CONFLICT (product_id, COALESCE(material_id, 0::bigint), min_quantity, COALESCE(max_quantity, -1::integer)) WHERE is_active = true
         DO UPDATE SET
           min_unit_price = EXCLUDED.min_unit_price,
           max_unit_price = EXCLUDED.max_unit_price,
           min_additional_fee = EXCLUDED.min_additional_fee,
           max_additional_fee = EXCLUDED.max_additional_fee,
           calculation_notes = EXCLUDED.calculation_notes,
           source_type = EXCLUDED.source_type,
           source_note = EXCLUDED.source_note,
           owner_approved = EXCLUDED.owner_approved,
           owner_approved_at = COALESCE(public.pricing_rules.owner_approved_at, EXCLUDED.owner_approved_at),
           updated_at = now()
         WHERE public.pricing_rules.source_type = 'synthetic'`,
        [unitPrice, PRICING_NOTES, PRICING_SOURCE_NOTE, materialCode, product.slug]
      );

      if (result.rowCount === 0) {
        throw new Error(
          `Gagal seed pricing_rules untuk "${product.slug}" + "${materialCode}".`
        );
      }
    }
  }
}

async function syncSequences(client) {
  await client.query(
    `SELECT setval(
       pg_get_serial_sequence('public.products', 'id'),
       (SELECT MAX(id) FROM public.products),
       true
     )`
  );
  await client.query(
    `SELECT setval(
       pg_get_serial_sequence('public.materials', 'id'),
       (SELECT MAX(id) FROM public.materials),
       true
     )`
  );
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
    await seedProductImages(client);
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

  console.log('Seeding katalog (kategori, bahan, produk, gambar, relasi, harga)...');
  await seedCatalog();

  console.log('Seeding admin dashboard awal...');
  await seedAdmin();

  const { rows } = await postgres.query(
    `SELECT
       (SELECT COUNT(*)::int FROM public.categories) AS categories,
       (SELECT COUNT(*)::int FROM public.products) AS products,
       (SELECT COUNT(*)::int FROM public.materials) AS materials,
       (SELECT COUNT(*)::int FROM public.product_images) AS product_images,
       (SELECT COUNT(*)::int FROM public.product_materials) AS product_materials,
       (SELECT COUNT(*)::int FROM public.pricing_rules) AS pricing_rules,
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
