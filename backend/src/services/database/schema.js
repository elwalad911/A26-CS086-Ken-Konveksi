const fs = require('node:fs');
const path = require('node:path');
const { isDatabaseConfigured, query } = require('./postgres');

const SCHEMA_PATH = path.join(__dirname, '..', '..', '..', 'db', 'schema.sql');

let schemaPromise = null;

function getSchemaSql() {
  return fs.readFileSync(SCHEMA_PATH, 'utf8');
}

/**
 * Membuat tabel & index bila belum ada. Dipanggil lazy oleh repository.
 * Jika gagal, promise di-reset agar percobaan berikutnya bisa fallback.
 */
async function ensureDatabaseSchema() {
  if (!isDatabaseConfigured()) return false;

  if (!schemaPromise) {
    schemaPromise = query(getSchemaSql())
      .then(() => true)
      .catch((error) => {
        schemaPromise = null;
        throw error;
      });
  }

  return schemaPromise;
}

module.exports = {
  SCHEMA_PATH,
  getSchemaSql,
  ensureDatabaseSchema
};
