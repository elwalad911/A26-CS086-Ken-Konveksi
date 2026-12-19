const crypto = require('node:crypto');
const { chatSchema } = require('../validators/requestValidator');
const { isOpenAIConfigured } = require('../services/ai/openai');
const {
  normalizeIncomingMessages,
  runAgentChat,
  streamAgentChat
} = require('../services/ai/agent');
const {
  buildGuardrailRejectionMessage,
  evaluateDeterministicGuardrail
} = require('../services/ai/guardrails');
const { getKonveksiConfig } = require('../services/konveksi/catalog');
const { saveChatHistory } = require('../services/database/chatHistoryRepository');

const FALLBACK_RESPONSE = {
  status: 'success',
  is_fallback: true,
  data: {
    reply:
      'Asisten AI sedang memproses antrean tinggi. Sebagai panduan cepat: untuk kemeja lapangan gunakan **American/Nagata Drill**, untuk kaos distro gunakan **Cotton Combed 24s/30s**, dan untuk jaket gunakan **Taslan/Cotton Fleece**. Anda juga bisa langsung menghitung estimasi harga atau bertanya ke Owner via WhatsApp.',
    suggested_fabrics: ['american-drill', 'cotton-combed-24s'],
    sources: ['static_fallback']
  }
};

function extractTextFromMessage(message) {
  if (!message || typeof message !== 'object') return '';

  if (Array.isArray(message.parts)) {
    const text = message.parts
      .filter(
        (part) =>
          part &&
          part.type === 'text' &&
          typeof part.text === 'string'
      )
      .map((part) => part.text)
      .join(' ')
      .trim();

    if (text) return text;
  }

  return typeof message.content === 'string' ? message.content.trim() : '';
}

function extractUserMessage(value) {
  if (typeof value.message === 'string' && value.message.trim()) {
    return value.message.trim();
  }

  const messages = Array.isArray(value.messages) ? value.messages : [];

  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index]?.role !== 'user') continue;
    const text = extractTextFromMessage(messages[index]);
    if (text) return text;
  }

  return '';
}

function resolveSessionId(req, value) {
  const candidates = [
    value.session_id,
    value.id,
    value.messageId,
    req.headers?.['x-session-id']
  ];

  const found = candidates.find(
    (candidate) => typeof candidate === 'string' && candidate.trim()
  );

  return found ? found.trim() : crypto.randomUUID();
}

function createChatHandler(deps = {}) {
  const checkOpenAI = deps.isOpenAIConfigured || isOpenAIConfigured;
  const runAgent = deps.runAgentChat || runAgentChat;
  const streamAgent = deps.streamAgentChat || streamAgentChat;
  const persistHistory = deps.saveChatHistory || saveChatHistory;

  return async (req, res) => {
    // 1. Validasi input Joi
    const { error, value } = chatSchema.validate(req.body, { abortEarly: false });
    if (error) {
      return res.status(400).json({
        status: 'error',
        message: 'Validasi input chat gagal',
        errors: error.details.map((detail) => detail.message)
      });
    }

    const hasUiMessages =
      Array.isArray(value.messages) && value.messages.length > 0;
    const shouldStream =
      typeof value.stream === 'boolean'
        ? value.stream
        : req.query?.stream === 'true'
          ? true
          : req.query?.stream === 'false'
            ? false
            : hasUiMessages;

    const sessionId = resolveSessionId(req, value);
    const userMessage = extractUserMessage(value);

    const persist = async (assistantReply, sources) => {
      try {
        await persistHistory({
          session_id: sessionId,
          user_message: userMessage,
          assistant_reply: assistantReply,
          sources_used: sources,
          timestamp: new Date().toISOString()
        });
      } catch (persistError) {
        // Persistensi tidak boleh memutus response chatbot.
        console.error(
          '[CHAT HISTORY] Gagal menyimpan riwayat:',
          persistError.message
        );
      }
    };

    // 2. Normalisasi pesan sebelum pengecekan guardrail/fallback
    const normalizedMessages = normalizeIncomingMessages(value);

    // 3. Tanpa API key: guardrail deterministik tetap dijalankan sebelum fallback
    if (!checkOpenAI()) {
      const guardrail = evaluateDeterministicGuardrail({
        messages: normalizedMessages,
        orderDraft: value.orderDraft
      });

      if (guardrail && !guardrail.allowed) {
        const { brandName } = getKonveksiConfig();
        const rejectionText = buildGuardrailRejectionMessage(
          guardrail.category,
          brandName
        );
        await persist(rejectionText, ['guardrail']);
        return res.status(200).json({
          status: 'success',
          is_fallback: false,
          guardrail_rejected: true,
          guardrail,
          data: {
            reply: rejectionText,
            suggested_fabrics: [],
            sources: ['guardrail'],
            quote: null,
            order: null,
            recommendations: null,
            memory_state: value.memoryState ?? null,
            tool_calls: []
          }
        });
      }

      // Fallback aman yang sama untuk mode JSON maupun permintaan stream tanpa API key.
      await persist(
        FALLBACK_RESPONSE.data.reply,
        FALLBACK_RESPONSE.data.sources
      );
      return res.status(200).json(FALLBACK_RESPONSE);
    }

    // 4. Jalankan mode streaming (AI SDK UIMessage SSE) atau JSON
    if (shouldStream) {
      try {
        await streamAgent({
          res,
          messages: normalizedMessages,
          orderDraft: value.orderDraft,
          memoryState: value.memoryState,
          onFinish: async ({ reply, sources }) => {
            await persist(reply, sources);
          }
        });
        return;
      } catch (err) {
        console.error('[AI Agent Stream Error]:', err.message);
        if (!res.headersSent) {
          return res.status(500).json({
            status: 'error',
            message: 'Gagal memproses streaming AI Agent'
          });
        }
        return;
      }
    }

    try {
      const result = await runAgent({
        messages: normalizedMessages,
        orderDraft: value.orderDraft,
        memoryState: value.memoryState
      });

      await persist(result.reply, result.sources);

      return res.status(200).json({
        status: 'success',
        is_fallback: false,
        guardrail_rejected: result.guardrailRejected,
        guardrail: result.guardrail,
        data: {
          reply: result.reply,
          suggested_fabrics: result.suggestedFabrics,
          sources: result.sources,
          quote: result.quote,
          order: result.order,
          recommendations: result.recommendations ?? null,
          memory_state: result.memoryState,
          tool_calls: result.toolCalls
        }
      });
    } catch (err) {
      console.error('[AI Agent Error - Mengaktifkan Fallback]:', err.message);
      await persist(
        FALLBACK_RESPONSE.data.reply,
        FALLBACK_RESPONSE.data.sources
      );
      return res.status(200).json(FALLBACK_RESPONSE);
    }
  };
}

const handleChat = createChatHandler();

module.exports = {
  handleChat,
  createChatHandler,
  FALLBACK_RESPONSE,
  extractUserMessage,
  resolveSessionId
};
