const packageJson = require('../../package.json');
const { getChatModelId, isOpenAIConfigured } = require('../services/ai/openai');
const {
  getPineconeNamespace,
  isPineconeConfigured
} = require('../services/rag');

function getDatabaseMode() {
  return process.env.DATABASE_URL?.trim() ? 'postgresql' : 'json-fallback';
}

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
      database: {
        mode: databaseMode,
        configured: databaseMode === 'postgresql'
      }
    }
  });
};

module.exports = { getHealth, getDatabaseMode };
