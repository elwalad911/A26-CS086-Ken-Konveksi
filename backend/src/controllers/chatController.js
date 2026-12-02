const { chatSchema } = require('../validators/requestValidator');
const { isOpenAIConfigured } = require('../services/ai/openai');
const {
  normalizeIncomingMessages,
  runAgentChat,
  streamAgentChat
} = require('../services/ai/agent');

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

function createChatHandler(deps = {}) {
  const checkOpenAI = deps.isOpenAIConfigured || isOpenAIConfigured;
  const runAgent = deps.runAgentChat || runAgentChat;
  const streamAgent = deps.streamAgentChat || streamAgentChat;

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

    // 2. Pastikan API key tersedia
    if (!checkOpenAI()) {
      if (shouldStream) {
        return res.status(500).json({
          status: 'error',
          error:
            'OPENAI_API_KEY belum dikonfigurasi. Salin .env.example ke .env lalu isi OPENAI_API_KEY Anda.',
          message: 'OPENAI_API_KEY belum dikonfigurasi.'
        });
      }
      return res.status(200).json(FALLBACK_RESPONSE);
    }

    const normalizedMessages = normalizeIncomingMessages(value);

    // 3. Jalankan mode streaming (AI SDK UIMessage SSE) atau JSON
    if (shouldStream) {
      try {
        await streamAgent({
          res,
          messages: normalizedMessages,
          orderDraft: value.orderDraft,
          memoryState: value.memoryState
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
          memory_state: result.memoryState,
          tool_calls: result.toolCalls
        }
      });
    } catch (err) {
      console.error('[AI Agent Error - Mengaktifkan Fallback]:', err.message);
      return res.status(200).json(FALLBACK_RESPONSE);
    }
  };
}

const handleChat = createChatHandler();

module.exports = { handleChat, createChatHandler, FALLBACK_RESPONSE };
