#!/usr/bin/env node
/**
 * Inisialisasi schema PostgreSQL dan seed katalog dari katalog kanonik
 * (`src/data/catalog.js`).
 *
 * Pemakaian:
 *   npm run db:init
 *
 * Aman dijalankan berulang (idempotent): tabel dibuat bila belum ada dan
 * data katalog di-upsert berdasarkan id/min_qty.
 */

const path = require('node:path');

require('dotenv').config({
  path: path.join(__dirname, '..', '.env'),
  quiet: true
});

const {
  isDatabaseConfigured,
  query,
  closeDatabase
} = require('../src/services/database/postgres');
const { getSchemaSql } = require('../src/services/database/schema');
const {
  PRODUCTS,
  FABRICS,
  PRICING_TIERS
} = require('../src/data/catalog');
const { seedAdmin } = require('./seedAdmin');

async function seedProducts() {
  for (const product of PRODUCTS) {
    await query(
      `INSERT INTO products
         (id, slug, name, category, description, base_price, min_order,
          image_url, recommended_fabrics, is_featured)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10)
       ON CONFLICT (id) DO UPDATE SET
         slug = EXCLUDED.slug,
         name = EXCLUDED.name,
         category = EXCLUDED.category,
         description = EXCLUDED.description,
         base_price = EXCLUDED.base_price,
         min_order = EXCLUDED.min_order,
         image_url = EXCLUDED.image_url,
         recommended_fabrics = EXCLUDED.recommended_fabrics,
         is_featured = EXCLUDED.is_featured,
         updated_at = NOW()`,
      [
        product.id,
        product.slug,
        product.name,
        product.category,
        product.description,
        product.base_price,
        product.min_order,
        product.image_url,
        JSON.stringify(product.recommended_fabrics ?? []),
        Boolean(product.is_featured)
      ]
    );
  }
}

async function seedFabrics() {
  for (const fabric of FABRICS) {
    await query(
      `INSERT INTO fabrics
         (id, code, name, category_suitability, thickness, characteristics,
          price_modifier)
       VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7)
       ON CONFLICT (id) DO UPDATE SET
         code = EXCLUDED.code,
         name = EXCLUDED.name,
         category_suitability = EXCLUDED.category_suitability,
         thickness = EXCLUDED.thickness,
         characteristics = EXCLUDED.characteristics,
         price_modifier = EXCLUDED.price_modifier,
         updated_at = NOW()`,
      [
        fabric.id,
        fabric.code,
        fabric.name,
        JSON.stringify(fabric.category_suitability ?? []),
        fabric.thickness,
        fabric.characteristics,
        fabric.price_modifier
      ]
    );
  }
}

async function seedPricingTiers() {
  for (const tier of PRICING_TIERS) {
    await query(
      `INSERT INTO pricing_tiers
         (min_qty, max_qty, discount_percentage, estimated_days)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (min_qty) DO UPDATE SET
         max_qty = EXCLUDED.max_qty,
         discount_percentage = EXCLUDED.discount_percentage,
         estimated_days = EXCLUDED.estimated_days`,
      [
        tier.min_qty,
        tier.max_qty,
        tier.discount_percentage,
        tier.estimated_days
      ]
    );
  }
}

async function main() {
  if (!isDatabaseConfigured()) {
    throw new Error(
      'DATABASE_URL belum diisi. Tambahkan DATABASE_URL di backend/.env lalu jalankan ulang.'
    );
  }

  console.log('Membuat schema PostgreSQL (jika belum ada)...');
  await query(getSchemaSql());

  console.log(`Seeding ${PRODUCTS.length} produk...`);
  await seedProducts();

  console.log(`Seeding ${FABRICS.length} bahan kain...`);
  await seedFabrics();

  console.log(`Seeding ${PRICING_TIERS.length} pricing tier...`);
  await seedPricingTiers();

  console.log('Seeding admin dashboard awal...');
  await seedAdmin();

  const { rows } = await query(
    `SELECT
       (SELECT COUNT(*)::int FROM products) AS products,
       (SELECT COUNT(*)::int FROM fabrics) AS fabrics,
       (SELECT COUNT(*)::int FROM pricing_tiers) AS pricing_tiers,
       (SELECT COUNT(*)::int FROM users) AS users`
  );

  console.log('Selesai. Jumlah data di database:', rows[0]);
}

main()
  .catch((error) => {
    console.error(`\n[DB INIT GAGAL] ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabase();
  });
