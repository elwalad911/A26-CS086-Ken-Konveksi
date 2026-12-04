const { Pool } = require('pg');

let pool = null;

function isDatabaseConfigured() {
  return Boolean(process.env.DATABASE_URL?.trim());
}

/**
 * SSL aktif bila DATABASE_SSL=true atau URL memakai sslmode=require.
 * Default non-SSL agar nyaman untuk PostgreSQL lokal.
 */
function getSslConfig() {
  const rawUrl = process.env.DATABASE_URL?.trim();
  if (!rawUrl) return false;

  const sslFlag = process.env.DATABASE_SSL?.trim().toLowerCase();
  if (sslFlag === 'false' || sslFlag === 'disable') return false;
  if (sslFlag === 'true' || sslFlag === 'require') {
    return { rejectUnauthorized: false };
  }

  try {
    const sslMode = new URL(rawUrl).searchParams.get('sslmode');
    if (sslMode === 'require' || sslMode === 'verify-ca' || sslMode === 'verify-full') {
      return { rejectUnauthorized: false };
    }
  } catch {
    // URL tidak valid; biarkan pg yang melaporkan error saat connect.
  }

  return false;
}

function getPool() {
  if (!isDatabaseConfigured()) return null;

  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: getSslConfig(),
      max: Number(process.env.DATABASE_POOL_MAX || 5),
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: Number(
        process.env.DATABASE_CONNECT_TIMEOUT_MS || 5000
      )
    });

    pool.on('error', (error) => {
      console.error('[DB] Unexpected pool error:', error.message);
    });
  }

  return pool;
}

async function query(text, params = []) {
  const activePool = getPool();
  if (!activePool) {
    throw new Error('DATABASE_URL belum dikonfigurasi.');
  }
  return activePool.query(text, params);
}

async function checkDatabaseConnection() {
  try {
    await query('SELECT 1');
    return true;
  } catch (error) {
    console.warn(`[DB] Connection check failed: ${error.message}`);
    return false;
  }
}

async function closeDatabase() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

module.exports = {
  isDatabaseConfigured,
  getPool,
  query,
  checkDatabaseConnection,
  closeDatabase
};
