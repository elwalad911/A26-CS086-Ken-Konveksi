#!/usr/bin/env node
// npm run db:seed-admin

const path = require('node:path');

require('dotenv').config({
  path: path.join(__dirname, '..', '.env'),
  quiet: true
});

const postgres = require('../src/services/database/postgres');
const { getSchemaSql } = require('../src/services/database/schema');
const { hashPassword } = require('../src/services/auth/authService');

const DEFAULT_ADMIN_NAME = 'Admin Ken Konveksi';
const DEFAULT_ADMIN_ROLE = 'admin';

function resolveInitialAdmin(env = process.env) {
  const email = String(env.SEED_ADMIN_EMAIL || '').trim();
  const password = String(env.SEED_ADMIN_PASSWORD || '');

  const missing = [];
  if (!email) missing.push('SEED_ADMIN_EMAIL');
  if (!password.trim()) missing.push('SEED_ADMIN_PASSWORD');

  if (missing.length > 0) {
    throw new Error(
      `${missing.join(' dan ')} belum diisi. Set ${missing.join(' dan ')} di backend/.env sebelum menjalankan seed admin.`
    );
  }

  return {
    email: email.toLowerCase(),
    password,
    name: String(env.SEED_ADMIN_NAME || DEFAULT_ADMIN_NAME).trim() || DEFAULT_ADMIN_NAME,
    role: String(env.SEED_ADMIN_ROLE || DEFAULT_ADMIN_ROLE).trim() || DEFAULT_ADMIN_ROLE
  };
}

async function seedAdmin(admin) {
  const target = admin || resolveInitialAdmin();
  const passwordHash = hashPassword(target.password);
  const { rows } = await postgres.query(
    `INSERT INTO users (email, password_hash, name, role)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO NOTHING
     RETURNING id, email, name, role`,
    [target.email.trim().toLowerCase(), passwordHash, target.name, target.role]
  );

  return rows[0] ?? null;
}

async function main() {
  const admin = resolveInitialAdmin();

  if (!postgres.isDatabaseConfigured()) {
    throw new Error(
      'DATABASE_URL belum diisi. Tambahkan DATABASE_URL di backend/.env lalu jalankan ulang.'
    );
  }

  await postgres.query(getSchemaSql());
  const created = await seedAdmin(admin);

  if (created) {
    console.log(`Admin awal berhasil dibuat: ${created.email}`);
  } else {
    console.log(`Admin ${admin.email} sudah ada, dilewati.`);
  }
}

if (require.main === module) {
  main()
    .catch((error) => {
      console.error(`\n[SEED ADMIN GAGAL] ${error.message}`);
      process.exitCode = 1;
    })
    .finally(async () => {
      await postgres.closeDatabase();
    });
}

module.exports = { resolveInitialAdmin, seedAdmin };
