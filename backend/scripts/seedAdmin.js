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

const INITIAL_ADMIN = {
  email: 'admin@gmail.com',
  password: 'password123',
  name: 'Admin Ken Konveksi',
  role: 'admin'
};

async function seedAdmin(admin = INITIAL_ADMIN) {
  const passwordHash = hashPassword(admin.password);
  const { rows } = await postgres.query(
    `INSERT INTO users (email, password_hash, name, role)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO NOTHING
     RETURNING id, email, name, role`,
    [admin.email.toLowerCase(), passwordHash, admin.name, admin.role]
  );

  return rows[0] ?? null;
}

async function main() {
  if (!postgres.isDatabaseConfigured()) {
    throw new Error(
      'DATABASE_URL belum diisi. Tambahkan DATABASE_URL di backend/.env lalu jalankan ulang.'
    );
  }

  await postgres.query(getSchemaSql());
  const created = await seedAdmin();

  if (created) {
    console.log(
      `Admin awal berhasil dibuat: ${created.email} (password awal: ${INITIAL_ADMIN.password})`
    );
  } else {
    console.log(`Admin ${INITIAL_ADMIN.email} sudah ada, dilewati.`);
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

module.exports = { INITIAL_ADMIN, seedAdmin };
