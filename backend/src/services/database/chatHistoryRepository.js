const fs = require('node:fs/promises');
const path = require('node:path');
const { isDatabaseConfigured, query } = require('./postgres');
const { ensureDatabaseSchema } = require('./schema');

const DEFAULT_HISTORY_FILE = path.join(
  __dirname,
  '..',
  '..',
  'data',
  'chat_history.json'
);

let fileWriteQueue = Promise.resolve();

function getHistoryFilePath() {
  const configured = process.env.CHAT_HISTORY_FILE?.trim();
  if (!configured) return DEFAULT_HISTORY_FILE;
  if (path.isAbsolute(configured)) return configured;
  return path.resolve(__dirname, '..', '..', '..', configured);
}

function shouldSkipPersistence() {
  if (process.env.NODE_ENV !== 'test') return false;
  if (process.env.CHAT_HISTORY_FILE?.trim()) return false;
  return process.env.ENABLE_DB_IN_TESTS !== 'true';
}

function normalizeSources(sources) {
  if (!Array.isArray(sources)) return [];
  return sources.map((source) => String(source)).filter(Boolean);
}

function normalizeTimestamp(value) {
  const date = value ? new Date(value) : new Date();
  return Number.isNaN(date.getTime())
    ? new Date().toISOString()
    : date.toISOString();
}

function normalizeEntry(input = {}) {
  return {
    session_id: String(input.session_id || 'anonymous'),
    user_message: String(input.user_message || ''),
    assistant_reply: String(input.assistant_reply || ''),
    sources_used: normalizeSources(input.sources_used),
    timestamp: normalizeTimestamp(input.timestamp)
  };
}

async function readJsonHistory(filePath = getHistoryFilePath()) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    console.warn(
      `[CHAT HISTORY] File JSON tidak dapat dibaca, mulai dari kosong: ${error.message}`
    );
    return [];
  }
}

function enqueueFileWrite(task) {
  const run = fileWriteQueue.then(task, task);
  fileWriteQueue = run.catch(() => {});
  return run;
}

async function appendJsonHistory(entry) {
  return enqueueFileWrite(async () => {
    const filePath = getHistoryFilePath();
    const existing = await readJsonHistory(filePath);
    existing.push(entry);

    await fs.mkdir(path.dirname(filePath), { recursive: true });
    const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tempPath, JSON.stringify(existing, null, 2), 'utf8');
    await fs.rename(tempPath, filePath);

    return { ...entry, storage: 'json' };
  });
}

function mapDatabaseRow(row) {
  return {
    session_id: row.session_id,
    user_message: row.user_message,
    assistant_reply: row.assistant_reply,
    sources_used: normalizeSources(row.sources_used),
    timestamp: new Date(row.timestamp).toISOString()
  };
}

async function insertDatabaseHistory(entry) {
  await ensureDatabaseSchema();
  const { rows } = await query(
    `INSERT INTO chat_history
       (session_id, user_message, assistant_reply, sources_used, created_at)
     VALUES ($1, $2, $3, $4::jsonb, $5)
     RETURNING session_id, user_message, assistant_reply, sources_used,
               created_at AS timestamp`,
    [
      entry.session_id,
      entry.user_message,
      entry.assistant_reply,
      JSON.stringify(entry.sources_used),
      entry.timestamp
    ]
  );

  return { ...mapDatabaseRow(rows[0]), storage: 'postgresql' };
}

/**
 * Simpan satu turn chat. Tidak pernah melempar error ke caller agar
 * kegagalan persistensi tidak memutus response chatbot.
 */
async function saveChatHistory(input) {
  const entry = normalizeEntry(input);

  if (shouldSkipPersistence()) {
    return { ...entry, storage: 'skipped' };
  }

  if (isDatabaseConfigured()) {
    try {
      return await insertDatabaseHistory(entry);
    } catch (error) {
      console.warn(
        `[CHAT HISTORY] PostgreSQL gagal, fallback ke JSON: ${error.message}`
      );
    }
  }

  try {
    return await appendJsonHistory(entry);
  } catch (error) {
    console.error(
      `[CHAT HISTORY] Gagal menyimpan ke JSON: ${error.message}`
    );
    return { ...entry, storage: 'failed' };
  }
}

/**
 * Ambil riwayat chat (opsional per session). Disediakan untuk kebutuhan
 * dashboard/endpoint lanjutan; belum diekspos sebagai route.
 */
async function listChatHistory({ session_id, limit = 50 } = {}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
  const sessionId = session_id ? String(session_id) : null;

  if (shouldSkipPersistence()) {
    return [];
  }

  if (isDatabaseConfigured()) {
    try {
      await ensureDatabaseSchema();
      const { rows } = await query(
        `SELECT session_id, user_message, assistant_reply, sources_used,
                created_at AS timestamp
         FROM chat_history
         WHERE ($1::text IS NULL OR session_id = $1)
         ORDER BY created_at DESC
         LIMIT $2`,
        [sessionId, safeLimit]
      );
      return rows.map(mapDatabaseRow);
    } catch (error) {
      console.warn(
        `[CHAT HISTORY] Gagal membaca PostgreSQL, fallback JSON: ${error.message}`
      );
    }
  }

  const all = await readJsonHistory();
  const filtered = sessionId
    ? all.filter((entry) => entry.session_id === sessionId)
    : all;

  return filtered.slice(-safeLimit).reverse();
}

module.exports = {
  DEFAULT_HISTORY_FILE,
  getHistoryFilePath,
  readJsonHistory,
  saveChatHistory,
  listChatHistory
};
