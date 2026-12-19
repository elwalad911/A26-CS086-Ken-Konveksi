const crypto = require('node:crypto');
const postgres = require('./postgres');

const ALLOWED_RESPONSE_STATUS = new Set(['success', 'fallback', 'error']);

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

function normalizeResponseStatus(value) {
  const status = String(value ?? 'success')
    .trim()
    .toLowerCase();
  return ALLOWED_RESPONSE_STATUS.has(status) ? status : 'success';
}

function normalizeEntry(input = {}) {
  const sessionId =
    typeof input.session_id === 'string' ? input.session_id.trim() : '';

  return {
    // external_id bertipe text: jangan pernah memaksa UUID dari client.
    session_id: sessionId || crypto.randomUUID(),
    user_message: String(input.user_message ?? ''),
    assistant_reply: String(input.assistant_reply ?? ''),
    sources_used: normalizeSources(input.sources_used),
    response_status: normalizeResponseStatus(input.response_status),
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

function logChatHistoryError(level, operation, error) {
  const payload = {
    context: 'chatHistoryRepository',
    operation,
    code: error?.code ?? null,
    message: error?.message ?? String(error)
  };

  if (level === 'warn') {
    console.warn('[CHAT HISTORY] Operasi PostgreSQL gagal', payload);
    return;
  }

  console.error('[CHAT HISTORY] Operasi PostgreSQL gagal', payload);
}

function createChatHistoryRepository(deps = {}) {
  const checkDbConfigured =
    deps.isDatabaseConfigured || (() => postgres.isDatabaseConfigured());
  const resolvePool = deps.getPool || (() => postgres.getPool());
  const runQuery =
    deps.query || ((text, params) => postgres.query(text, params));
  const skipCheck = deps.shouldSkipPersistence || (() => shouldSkipPersistence());

  async function insertDatabaseHistory(entry) {
    const pool = resolvePool();
    if (!pool) {
      throw new Error('DATABASE_URL belum dikonfigurasi.');
    }

    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const sessionResult = await client.query(
        `INSERT INTO public.chat_sessions (external_id, last_activity)
         VALUES ($1, $2)
         ON CONFLICT (external_id) DO UPDATE
           SET last_activity = EXCLUDED.last_activity
         RETURNING id`,
        [entry.session_id, entry.timestamp]
      );
      const sessionId = sessionResult.rows[0].id;

      const userResult = await client.query(
        `INSERT INTO public.chat_messages
           (session_id, role, content, sources_used, created_at)
         VALUES ($1, 'user', $2, '[]'::jsonb, $3)
         RETURNING id`,
        [sessionId, entry.user_message, entry.timestamp]
      );

      await client.query(
        `INSERT INTO public.chat_messages
           (session_id, role, content, sources_used, response_status,
            reply_to_message_id, created_at)
         VALUES ($1, 'assistant', $2, $3::jsonb, $4, $5, $6)`,
        [
          sessionId,
          entry.assistant_reply,
          JSON.stringify(entry.sources_used),
          entry.response_status,
          userResult.rows[0].id,
          entry.timestamp
        ]
      );

      await client.query('COMMIT');
      return { ...entry, storage: 'postgresql' };
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // Abaikan error rollback agar error asli tetap dilaporkan.
      }
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Simpan satu turn chat ke public.chat_sessions + public.chat_messages.
   * Tidak pernah melempar error ke caller agar kegagalan persistensi tidak
   * memutus response chatbot.
   */
  async function saveChatHistory(input) {
    const entry = normalizeEntry(input);

    if (!entry.user_message.trim() || !entry.assistant_reply.trim()) {
      return { ...entry, storage: 'skipped' };
    }

    if (skipCheck() || !checkDbConfigured()) {
      return { ...entry, storage: 'skipped' };
    }

    try {
      return await insertDatabaseHistory(entry);
    } catch (error) {
      logChatHistoryError('error', 'saveChatHistory', error);
      return { ...entry, storage: 'failed' };
    }
  }

  /**
   * Rekonstruksi turn assistant + pesan user yang direply per external_id.
   */
  async function listChatHistory({ session_id, limit = 50 } = {}) {
    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
    const sessionId =
      typeof session_id === 'string' && session_id.trim()
        ? session_id.trim()
        : null;

    if (skipCheck() || !checkDbConfigured()) {
      return [];
    }

    try {
      const { rows } = await runQuery(
        `SELECT s.external_id AS session_id,
                u.content AS user_message,
                a.content AS assistant_reply,
                a.sources_used,
                a.created_at AS timestamp
         FROM public.chat_messages a
         JOIN public.chat_messages u ON u.id = a.reply_to_message_id
         JOIN public.chat_sessions s ON s.id = a.session_id
         WHERE a.role = 'assistant'
           AND ($1::text IS NULL OR s.external_id = $1)
         ORDER BY a.created_at DESC, a.id DESC
         LIMIT $2`,
        [sessionId, safeLimit]
      );

      return rows.map(mapDatabaseRow);
    } catch (error) {
      logChatHistoryError('warn', 'listChatHistory', error);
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
