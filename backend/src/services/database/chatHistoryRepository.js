const { isDatabaseConfigured, query } = require('./postgres');
const { ensureDatabaseSchema } = require('./schema');

function shouldSkipPersistence(env = process.env) {
  return env.NODE_ENV === 'test' && env.ENABLE_DB_IN_TESTS !== 'true';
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

function mapDatabaseRow(row) {
  return {
    session_id: row.session_id,
    user_message: row.user_message,
    assistant_reply: row.assistant_reply,
    sources_used: normalizeSources(row.sources_used),
    timestamp: new Date(row.timestamp).toISOString()
  };
}

function createChatHistoryRepository(deps = {}) {
  const checkDbConfigured = deps.isDatabaseConfigured || isDatabaseConfigured;
  const runQuery = deps.query || query;
  const ensureSchema = deps.ensureDatabaseSchema || ensureDatabaseSchema;
  const skipCheck = deps.shouldSkipPersistence || (() => shouldSkipPersistence());

  async function insertDatabaseHistory(entry) {
    await ensureSchema();
    const { rows } = await runQuery(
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
   * Simpan satu turn chat ke tabel PostgreSQL `chat_history`.
   * Tidak pernah melempar error ke caller agar kegagalan persistensi
   * tidak memutus response chatbot.
   */
  async function saveChatHistory(input) {
    const entry = normalizeEntry(input);

    if (skipCheck() || !checkDbConfigured()) {
      return { ...entry, storage: 'skipped' };
    }

    try {
      return await insertDatabaseHistory(entry);
    } catch (error) {
      console.error(
        `[CHAT HISTORY] Gagal menyimpan ke PostgreSQL: ${error.message}`
      );
      return { ...entry, storage: 'failed' };
    }
  }

  /**
   * Ambil riwayat chat dari tabel PostgreSQL `chat_history` (opsional per session).
   */
  async function listChatHistory({ session_id, limit = 50 } = {}) {
    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
    const sessionId = session_id ? String(session_id) : null;

    if (skipCheck() || !checkDbConfigured()) {
      return [];
    }

    try {
      await ensureSchema();
      const { rows } = await runQuery(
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
        `[CHAT HISTORY] Gagal membaca PostgreSQL: ${error.message}`
      );
      return [];
    }
  }

  return {
    saveChatHistory,
    listChatHistory
  };
}

const defaultRepository = createChatHistoryRepository();

module.exports = {
  createChatHistoryRepository,
  saveChatHistory: defaultRepository.saveChatHistory,
  listChatHistory: defaultRepository.listChatHistory
};
