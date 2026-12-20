#!/usr/bin/env node
/**
 * Runner migration PostgreSQL untuk backend Ken Konveksi.
 *
 * Pemakaian:
 *   npm run db:migrate         -> jalankan semua file SQL di db/migrations/ secara berurutan (idempotent)
 *   npm run db:migrate:fresh   -> drop semua tabel aplikasi di schema public lalu jalankan ulang semua migration
 */

const fs = require('node:fs');
const path = require('node:path');

require('dotenv').config({
  path: path.join(__dirname, '..', '.env'),
  quiet: true
});

const postgres = require('../src/services/database/postgres');

const MIGRATIONS_DIR = path.join(__dirname, '..', 'db', 'migrations');

const APP_TABLES = [
  'portfolio_items',
  'order_notes',
  'chat_messages',
  'chat_sessions',
  'pricing_rules',
  'product_materials',
  'product_images',
  'products',
  'materials',
  'categories',
  'users'
];

async function runFreshReset(client) {
  console.log('Reset database: menghapus tabel aplikasi di schema public...');
  for (const table of APP_TABLES) {
    await client.query(`DROP TABLE IF EXISTS public.${table} CASCADE`);
  }
}

async function runMigrations(client) {
  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  if (files.length === 0) {
    console.log('Tidak ada file migration di db/migrations/.');
    return;
  }

  for (const file of files) {
    const filePath = path.join(MIGRATIONS_DIR, file);
    const sql = fs.readFileSync(filePath, 'utf8');
    console.log(`→ Menjalankan ${file}...`);
    await client.query(sql);
  }
}

async function main() {
  if (!postgres.isDatabaseConfigured()) {
    throw new Error(
      'DATABASE_URL belum diisi. Tambahkan DATABASE_URL di backend/.env lalu jalankan ulang.'
    );
  }

  const isFresh = process.argv.includes('--fresh');
  const pool = postgres.getPool();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    if (isFresh) {
      await runFreshReset(client);
    }

    await runMigrations(client);
    await client.query('COMMIT');
    console.log(isFresh ? 'Migrate fresh selesai!' : 'Semua migration selesai!');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

main()
  .catch((error) => {
    console.error(`\n[DB MIGRATE GAGAL] ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await postgres.closeDatabase();
  });
