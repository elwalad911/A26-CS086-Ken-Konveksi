#!/usr/bin/env node
// npm run db:seed-admin

const path = require('node:path');

require('dotenv').config({
  path: path.join(__dirname, '..', '.env'),
  quiet: true
});

const postgres = require('../src/services/database/postgres');
const { hashPassword } = require('../src/services/auth/authService');

const DEFAULT_ADMIN_NAME = 'Admin Ken Konveksi';
const DEFAULT_ADMIN_ROLE = 'admin';
const ALLOWED_ADMIN_ROLES = new Set(['admin', 'owner', 'staff']);

function normalizeAdminEmail(value) {
  return String(value || '')
    .trim()
    .toLowerCase();
}

function normalizeAdminRole(value) {
  const role = String(value || DEFAULT_ADMIN_ROLE)
    .trim()
    .toLowerCase();

  if (!ALLOWED_ADMIN_ROLES.has(role)) {
    throw new Error(
      `Role "${value}" tidak valid. Gunakan salah satu: admin, owner, staff.`
    );
  }

  return role;
}

function resolveInitialAdmin(env = process.env) {
  const email = normalizeAdminEmail(env.SEED_ADMIN_EMAIL);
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
    email,
    password,
    name:
      String(env.SEED_ADMIN_NAME || DEFAULT_ADMIN_NAME).trim() ||
      DEFAULT_ADMIN_NAME,
    role: normalizeAdminRole(env.SEED_ADMIN_ROLE || DEFAULT_ADMIN_ROLE)
  };
}

async function seedAdmin(admin) {
  const target = admin || resolveInitialAdmin();
  const email = normalizeAdminEmail(target.email);
  const passwordHash = hashPassword(target.password);
  const role = normalizeAdminRole(target.role);
  const { rows } = await postgres.query(
    `INSERT INTO public.users (email, password_hash, name, role)
     VALUES (lower(btrim($1)), $2, $3, $4)
     ON CONFLICT (email) DO NOTHING
     RETURNING id, email, name, role`,
    [email, passwordHash, target.name, role]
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
