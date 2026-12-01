const axios = require('axios');
const { chatSchema } = require('../validators/requestValidator');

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

const handleChat = async (req, res) => {
  // 1. Validasi input Joi
  const { error, value } = chatSchema.validate(req.body, { abortEarly: false });
  if (error) {
    return res.status(400).json({
      status: 'error',
      message: 'Validasi input chat gagal',
      errors: error.details.map((detail) => detail.message)
    });
  }

  const { message, history } = value;
  const aiServiceUrl = process.env.AI_SERVICE_URL;

  if (!aiServiceUrl) {
    return res.status(200).json(FALLBACK_RESPONSE);
  }

  try {
    // Sesuaikan format payload dengan endpoint AI (mendukung format messages array Swagger)
    const aiPayload = {
      message,
      history,
      messages: [...history, { role: 'user', content: message }]
    };

    const response = await axios.post(aiServiceUrl, aiPayload, {
      timeout: 12000, // Timeout 12 detik sesuai §4.3 PRD
      headers: { 'Content-Type': 'application/json' }
    });

    const aiData = response.data || {};
    const replyText =
      aiData.reply ||
      aiData.message ||
      (aiData.data && aiData.data.reply) ||
      FALLBACK_RESPONSE.data.reply;

    return res.status(200).json({
      status: 'success',
      is_fallback: false,
      data: {
        reply: replyText,
        suggested_fabrics: aiData.suggested_fabrics || [],
        sources: aiData.sources || ['ai_knowledge_base']
      }
    });
  } catch (err) {
    console.error('[AI Proxy Error - Mengaktifkan Fallback]:', err.message);
    return res.status(200).json(FALLBACK_RESPONSE);
  }
};

module.exports = { handleChat };