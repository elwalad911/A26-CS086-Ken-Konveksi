const packageJson = require('../../package.json');
const { getChatModelId, isOpenAIConfigured } = require('../services/ai/openai');
const {
  getPineconeNamespace,
  isPineconeConfigured
} = require('../services/rag');
const {
  getMlRecommenderTimeoutMs,
  isMlRecommenderConfigured
} = require('../services/ml');
const { checkDatabaseConnection } = require('../services/database/postgres');

const READINESS_TIMEOUT_MS = Number(process.env.READINESS_TIMEOUT_MS || 2000);

function getDatabaseMode() {
  return process.env.DATABASE_URL?.trim() ? 'postgresql' : 'json-fallback';
}

function withTimeout(promise, timeoutMs, label) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`${label} timeout setelah ${timeoutMs} ms`));
    }, timeoutMs);
  });

  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * Liveness check ringan: tidak menyentuh database atau layanan eksternal.
 */
const getHealth = (req, res) => {
  const databaseMode = getDatabaseMode();

  return res.status(200).json({
    status: 'success',
    message: 'Server Backend KEN KONVEKSI aktif',
    service: 'ken-konveksi-backend',
    version: packageJson.version,
    environment: process.env.NODE_ENV || 'development',
    uptime_seconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    services: {
      openai: {
        configured: isOpenAIConfigured(),
        model: getChatModelId()
      },
      pinecone: {
        configured: isPineconeConfigured(),
        namespace: getPineconeNamespace()
      },
      ml_recommender: {
        configured: isMlRecommenderConfigured(),
        timeout_ms: getMlRecommenderTimeoutMs()
      },
      database: {
        mode: databaseMode,
        configured: databaseMode === 'postgresql'
      }
    }
  });
};

/**
 * Readiness check: memastikan komponen wajib benar-benar siap.
 * - Tanpa DATABASE_URL: JSON fallback dianggap siap (mode development/capstone).
 * - Dengan DATABASE_URL: `SELECT 1` wajib berhasil dalam READINESS_TIMEOUT_MS.
 * OpenAI/Pinecone tidak dicek agar tidak menimbulkan biaya dan tetap opsional.
 */
const getReadiness = async (req, res) => {
  const databaseConfigured = getDatabaseMode() === 'postgresql';
  const checks = {
    database: {
      configured: databaseConfigured,
      mode: databaseConfigured ? 'postgresql' : 'json-fallback',
      ready: true
    }
  };

  if (databaseConfigured) {
    try {
      checks.database.ready = await withTimeout(
        checkDatabaseConnection(),
        READINESS_TIMEOUT_MS,
        'database'
      );
    } catch (error) {
      checks.database.ready = false;
      checks.database.error = error.message;
    }
  }

  const ready = Object.values(checks).every((check) => check.ready);

  return res.status(ready ? 200 : 503).json({
    status: ready ? 'success' : 'error',
    message: ready
      ? 'Server siap menerima traffic'
      : 'Server belum siap menerima traffic',
    service: 'ken-konveksi-backend',
    version: packageJson.version,
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
    checks
  });
};

module.exports = {
  getHealth,
  getReadiness,
  getDatabaseMode,
  READINESS_TIMEOUT_MS
};
