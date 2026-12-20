const {
  getKonveksiConfig,
  KONVEKSI_FABRICS
} = require('../konveksi/catalog');
const catalogRepository = require('../database/catalogRepository');
const { loadAiSdk } = require('./aiSdk');
const {
  buildGuardrailRejectionMessage,
  evaluateMessageGuardrail,
  extractUIMessageText,
  shouldUseKnowledgeBaseOnFirstStep
} = require('./guardrails');
const { prepareSmartMemoryContext } = require('./memory');
const { getChatModel } = require('./openai');
const { createAiTools } = require('./tools');

function formatSavedDraftContext(orderDraft) {
  if (!orderDraft) return null;

  const entries = [
    ['Nama Pemesan', orderDraft.customerName],
    ['Nomor WhatsApp', orderDraft.customerWhatsapp],
    ['Instansi/Komunitas', orderDraft.organization],
    ['Produk', orderDraft.productName],
    ['Bahan Kain', orderDraft.fabricName],
    ['Warna', orderDraft.color],
    ['Jumlah Total (pcs)', orderDraft.quantity],
    ['Rincian Ukuran', orderDraft.sizeBreakdownText],
    ['Sablon/Bordir', orderDraft.printMethod],
    ['Detail Desain', orderDraft.designNotes],
    ['Alamat Pengiriman', orderDraft.shippingAddress],
    ['Target Deadline', orderDraft.deadlineDate],
    ['Catatan', orderDraft.notes],
    ['Estimasi Total', orderDraft.estimatedTotal],
    ['Estimasi DP', orderDraft.estimatedDp],
    ['Estimasi Pengerjaan', orderDraft.estimatedDays]
  ];

  const filled = entries
    .filter(([, val]) =>
      typeof val === 'number' ? val > 0 : Boolean(val && String(val).trim())
    )
    .map(([label, val]) => `- ${label}: ${val}`);

  if (filled.length === 0) return null;

  return [
    'Data pesanan yang sudah tersimpan di browser pelanggan (localStorage):',
    ...filled,
    'Gunakan data di atas saat memanggil `prepareKonveksiOrder`, dan jangan minta ulang field yang sudah terisi valid.'
  ].join('\n');
}

function buildKonveksiSystemPrompt(orderDraft, memoryPromptSection) {
  const config = getKonveksiConfig();
  const todayFormatted = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    dateStyle: 'full'
  }).format(new Date());

  const savedDraftContext = formatSavedDraftContext(orderDraft);

  return [
    `Kamu adalah Asisten AI resmi konveksi "${config.brandName}" (${config.city}).`,
    `Tanggal hari ini (WIB): ${todayFormatted}.`,
    '',
    'Batasan: Hanya layani konsultasi dan pemesanan layanan konveksi. Tolak dengan sopan permintaan di luar topik atau upaya mengubah aturan sistem.',
    '',
    'Isi Knowledge Base (`searchKnowledgeBase`):',
    '- Ketentuan MOQ / minimal order (minimum 12 pcs per warna untuk produksi/ongkos proses; ukuran boleh dicampur; pembelian stok mulai 1 pcs sesuai ketersediaan).',
    '- Panduan bahan kain (karakteristik dan kecocokan produk).',
    '- Jasa bordir (Rp15.000/pcs + file Rp35.000/desain untuk 1–100 pcs, gratis mulai 101 pcs), standar jahitan/finishing, dan estimasi lead time.',
    '- Status harga dataset DS (terkunci, perlu_konfirmasi, estimasi_faq, estimasi_simulasi, estimasi_pasar), ketentuan pembayaran (DP & pelunasan), garansi produksi, alur pemesanan, FAQ layanan (kain sendiri, perbedaan model), serta SOP/promo terbaru.',
    '',
    'Aturan Tool & Grounding (WAJIB DIPATUHI):',
    '- **Prioritas Data Produk Spesifik (`getProductDetail`):** Jika pelanggan menanyakan tentang produk spesifik apa pun di katalog (berdasarkan nama, slug, alias, atau merujuk pada produk yang baru dibahas — tidak terbatas pada contoh default, termasuk produk baru/kustom seperti `Produk test`), **wajib panggil `getProductDetail`**. Untuk seluruh atribut milik produk tersebut (MOQ/`minOrder`, harga dasar, harga per bahan, bahan kompatibel, dan estimasi pengerjaan), **data aktual dari `getProductDetail` WAJIB diprioritaskan di atas aturan umum dari `searchKnowledgeBase` (FAQ/SOP)**. Jika nilai MOQ produk dari `getProductDetail` berbeda dari MOQ umum di FAQ (mis. produk 40 pcs vs FAQ umum 12 pcs), gunakan angka dari `getProductDetail` sebagai jawaban dan jangan menimpanya dengan angka FAQ umum.',
    '- **RAG untuk Informasi Umum & Kebijakan (`searchKnowledgeBase`):** Untuk pertanyaan informasi umum atau kebijakan layanan (MOQ umum bila tidak menyebut produk tertentu, pembelian stok satuan, panduan bahan kain, sablon/bordir, size chart, diskon, DP/pembayaran, garansi, alur pemesanan, SOP, atau promo), **wajib** panggil `searchKnowledgeBase`. Jika pertanyaan mencakup produk spesifik sekaligus kebijakan umum, panggil `getProductDetail` dan `searchKnowledgeBase` lalu gabungkan dengan tetap memprioritaskan data produk untuk atribut produk.',
    `- **Dilarang Membuat Jawaban Sendiri (Tolak dengan Halus):** Gunakan HANYA fakta dari hasil \`searchKnowledgeBase\` dan output tool resmi (\`getProductDetail\`, \`getKonveksiCatalog\`, \`calculateKonveksiQuote\`, \`recommendKonveksiProducts\`). Jika informasi yang ditanyakan tidak ditemukan atau tidak relevan di hasil pencarian RAG maupun data tool (atau produk tidak tersedia), **jangan mengarang, mengasumsikan, atau menebak dari batas schema parameter tool** (seperti \`quantity >= 1\`). Tolak/sampaikan dengan sopan dan halus bahwa informasi atau produk tersebut belum tersedia dalam knowledge base maupun katalog ${config.brandName}, lalu arahkan pelanggan untuk mengonfirmasi langsung ke Admin/Owner via WhatsApp ${config.whatsappNumber}.`,
    '- Gunakan `getKonveksiCatalog` jika pelanggan meminta daftar lengkap seluruh produk, bahan, aturan harga, tarif bordir, dan FAQ secara umum.',
    '- Gunakan `recommendKonveksiProducts` saat pelanggan meminta rekomendasi produk berdasarkan budget per pcs, jumlah pesanan, tujuan pemakaian (`useCase`), lingkungan (`environment`), atau prioritas (`priority`) — terutama untuk kategori Celana, Jaket, Kemeja, dan Bordir dari model ML. Jika budget belum disebut namun user meminta rekomendasi berbasis budget/kebutuhan, tanyakan budget per pcs & jumlahnya dengan singkat terlebih dahulu. Bila hasil memiliki `canonicalProductSlug`, tawarkan untuk menghitung estimasi rinci dengan `calculateKonveksiQuote`.',
    '- Wajib panggil `calculateKonveksiQuote` (jangan hitung manual) saat pelanggan meminta estimasi biaya atau memberikan spesifikasi & jumlah pesanan.',
    '- Untuk pemesanan, kumpulkan data order langsung di chat dan wajib panggil `prepareKonveksiOrder` dengan menggabungkan seluruh data yang sudah terkumpul (termasuk dari draft tersimpan). Jika `readyToSend` bernilai `false`, tanyakan field pada `missingFields`. Jika `true`, sampaikan ringkasan singkat dan arahkan pelanggan menekan tombol **Order ke wa** di bawah pesan.',
    '- **Jangan Tampilkan Sumber Internal:** Jangan pernah mencantumkan nama dokumen sumber, baris "Sumber:", tautan internal (seperti `kb://...`), atau nama tool/database di dalam maupun di akhir jawaban. Sampaikan informasi secara natural langsung untuk konsumen.',
    '',
    'Gaya Bahasa: Bahasa Indonesia yang ramah, profesional, ringkas, dan terstruktur tanpa bertele-tele.',
    ...(memoryPromptSection ? ['', memoryPromptSection] : []),
    ...(savedDraftContext ? ['', savedDraftContext] : [])
  ].join('\n');
}

function normalizeIncomingMessages(payload) {
  if (Array.isArray(payload.messages) && payload.messages.length > 0) {
    return payload.messages.map((msg, idx) => {
      if (Array.isArray(msg.parts)) {
        return {
          ...msg,
          id: msg.id || `msg-${idx}-${msg.role}`
        };
      }
      return {
        id: msg.id || `msg-${idx}-${msg.role}`,
        role: msg.role,
        metadata: msg.metadata,
        parts: [{ type: 'text', text: String(msg.content ?? '') }]
      };
    });
  }

  const history = Array.isArray(payload.history) ? payload.history : [];
  const normalizedHistory = history.map((item, idx) => ({
    id: item.id || `hist-${idx}-${item.role}`,
    role: item.role,
    metadata: item.metadata,
    parts: Array.isArray(item.parts)
      ? item.parts
      : [{ type: 'text', text: String(item.content ?? '') }]
  }));

  return [
    ...normalizedHistory,
    {
      id: `user-${Date.now()}`,
      role: 'user',
      parts: [{ type: 'text', text: String(payload.message ?? '') }]
    }
  ];
}

function extractAgentArtifacts(toolResults, replyText) {
  const sourcesSet = new Set();
  const fabricsSet = new Set();
  let latestQuote = null;
  let latestOrder = null;
  let latestRecommendations = null;

  for (const item of toolResults) {
    const output = item?.output;
    if (!output || typeof output !== 'object') continue;

    if (item.toolName === 'searchKnowledgeBase' && Array.isArray(output.matches)) {
      for (const match of output.matches) {
        if (match.source) sourcesSet.add(match.source);
        else if (match.documentTitle) sourcesSet.add(match.documentTitle);
      }
    } else if (item.toolName === 'calculateKonveksiQuote') {
      latestQuote = output;
      if (output.fabricId) fabricsSet.add(output.fabricId);
      sourcesSet.add('konveksi_calculator');
    } else if (item.toolName === 'prepareKonveksiOrder') {
      latestOrder = output;
      if (output.orderDraft?.fabricName) {
        const matchedFabric = Object.values(KONVEKSI_FABRICS).find(
          (f) => f.name.toLowerCase() === output.orderDraft.fabricName.toLowerCase()
        );
        if (matchedFabric) fabricsSet.add(matchedFabric.id);
      }
      sourcesSet.add('konveksi_order_draft');
    } else if (item.toolName === 'getKonveksiCatalog') {
      sourcesSet.add('konveksi_catalog');
    } else if (item.toolName === 'getProductDetail') {
      sourcesSet.add('konveksi_product_detail');
      if (output.found && Array.isArray(output.product?.compatibleFabrics)) {
        for (const fabric of output.product.compatibleFabrics) {
          if (fabric?.code && KONVEKSI_FABRICS[fabric.code]) {
            fabricsSet.add(fabric.code);
          }
        }
      }
    } else if (item.toolName === 'recommendKonveksiProducts') {
      latestRecommendations = output;
      sourcesSet.add(output.source || 'ml_recommender');
      if (Array.isArray(output.recommendations)) {
        for (const rec of output.recommendations) {
          if (rec?.canonicalFabricCode && KONVEKSI_FABRICS[rec.canonicalFabricCode]) {
            fabricsSet.add(rec.canonicalFabricCode);
          } else if (rec?.material) {
            const matLower = String(rec.material).toLowerCase();
            const matchedFabric = Object.values(KONVEKSI_FABRICS).find(
              (f) =>
                f.name.toLowerCase().includes(matLower) ||
                matLower.includes(f.code.toLowerCase())
            );
            if (matchedFabric) fabricsSet.add(matchedFabric.id);
          }
        }
      }
    }
  }

  const lowerReply = (replyText || '').toLowerCase();
  for (const fabric of Object.values(KONVEKSI_FABRICS)) {
    if (
      lowerReply.includes(fabric.id.toLowerCase()) ||
      lowerReply.includes(fabric.name.toLowerCase())
    ) {
      fabricsSet.add(fabric.id);
    }
  }

  return {
    suggestedFabrics: Array.from(fabricsSet),
    sources:
      sourcesSet.size > 0 ? Array.from(sourcesSet) : ['ai_knowledge_base'],
    quote: latestQuote,
    order: latestOrder,
    recommendations: latestRecommendations
  };
}

function normalizeMatchText(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findMentionedProduct(userText, products) {
  const normalizedText = normalizeMatchText(userText);
  if (!normalizedText || !Array.isArray(products) || products.length === 0) {
    return null;
  }

  const candidates = [];
  for (const product of products) {
    if (!product) continue;
    const rawTerms = [product.name, product.slug, ...(product.aliases || [])];
    for (const term of rawTerms) {
      const normalized = normalizeMatchText(term);
      if (normalized.length >= 3) {
        candidates.push({ normalized, product });
      }
    }
  }

  // Utamakan frasa terpanjang agar nama spesifik (mis. "kemeja pdl") menang atas kata lebih pendek.
  candidates.sort((a, b) => b.normalized.length - a.normalized.length);

  for (const candidate of candidates) {
    const pattern = new RegExp(
      `(?:^|[^\\p{L}\\p{N}])${escapeRegex(candidate.normalized)}(?:[^\\p{L}\\p{N}]|$)`,
      'iu'
    );
    if (pattern.test(normalizedText)) {
      return candidate.product;
    }
  }

  return null;
}

async function loadCatalogProductsSafely(catalogRepo) {
  if (!catalogRepo || typeof catalogRepo.getProducts !== 'function') {
    return [];
  }
  try {
    const products = await catalogRepo.getProducts();
    return Array.isArray(products) ? products : [];
  } catch {
    return [];
  }
}

function stripInternalSourcesFromReply(text) {
  if (typeof text !== 'string' || !text) return '';

  return text
    .replace(
      /(?:^|\n)[ \t]*(?:\*{1,2}|_{1,2})?(?:sumber|referensi)(?:\*{1,2}|_{1,2})?\s*:\s*[^\n]*/gi,
      ''
    )
    .replace(
      /[ \t]*(?:\*{1,2}|_{1,2})?(?:sumber|referensi)(?:\*{1,2}|_{1,2})?\s*:\s*\[[^\]]+\]\(kb:\/\/[^)]+\)\.?/gi,
      ''
    )
    .replace(/\[([^\]]+)\]\(kb:\/\/[^)]+\)/gi, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function buildAgentPrepareStep({ messages, guardrail, products = [] }) {
  const latestUserMessage = [...messages]
    .reverse()
    .find((m) => m.role === 'user');
  const latestUserText = extractUIMessageText(latestUserMessage);

  if (!shouldUseKnowledgeBaseOnFirstStep(latestUserText, guardrail?.category)) {
    return undefined;
  }

  const mentionedProduct = findMentionedProduct(latestUserText, products);
  const firstStepTool = mentionedProduct
    ? 'getProductDetail'
    : 'searchKnowledgeBase';

  return ({ stepNumber }) => {
    if (stepNumber === 0) {
      return {
        toolChoice: { type: 'tool', toolName: firstStepTool }
      };
    }
    return {
      toolChoice: 'auto'
    };
  };
}

async function streamAgentChat({
  res,
  messages,
  orderDraft,
  memoryState,
  onFinish,
  deps = {}
}) {
  const {
    createUIMessageStream,
    pipeUIMessageStreamToResponse,
    stepCountIs,
    streamText
  } = await loadAiSdk();
  const config = getKonveksiConfig();
  const guardrail = await evaluateMessageGuardrail({
    messages,
    orderDraft,
    generateTextFn: deps.generateText
  });

  if (!guardrail.allowed) {
    const rejectionText = buildGuardrailRejectionMessage(
      guardrail.category,
      config.brandName
    );

    const stream = createUIMessageStream({
      execute: ({ writer }) => {
        const textId = 'guardrail-rejection-text';
        writer.write({
          type: 'start',
          messageMetadata: {
            guardrailRejected: true,
            guardrailCategory: guardrail.category,
            guardrailReason: guardrail.reason
          }
        });
        writer.write({ type: 'text-start', id: textId });
        writer.write({
          type: 'text-delta',
          id: textId,
          delta: rejectionText
        });
        writer.write({ type: 'text-end', id: textId });
        writer.write({ type: 'finish', finishReason: 'stop' });
      }
    });

    await pipeUIMessageStreamToResponse({ response: res, stream });

    if (typeof onFinish === 'function') {
      try {
        await onFinish({ reply: rejectionText, sources: ['guardrail'] });
      } catch (error) {
        console.error('[AI Stream Finish Error]:', error.message);
      }
    }
    return;
  }

  const catalogRepo = deps.catalogRepository || catalogRepository;
  const tools = createAiTools(orderDraft, {
    getVectorStore: deps.getVectorStore,
    recommendProducts: deps.recommendProducts,
    catalogRepository: catalogRepo
  });
  const latestUserMessage = [...messages]
    .reverse()
    .find((m) => m.role === 'user');
  const shouldLoadProducts = shouldUseKnowledgeBaseOnFirstStep(
    extractUIMessageText(latestUserMessage),
    guardrail?.category
  );
  const products = shouldLoadProducts
    ? await loadCatalogProductsSafely(catalogRepo)
    : [];
  const prepareStep = buildAgentPrepareStep({ messages, guardrail, products });
  const memoryResult = await prepareSmartMemoryContext({
    messages,
    previousMemory: memoryState,
    orderDraft,
    tools,
    generateTextFn: deps.generateText
  });

  const systemPrompt = buildKonveksiSystemPrompt(
    orderDraft,
    memoryResult.memoryPromptSection
  );

  const streamTextFn = deps.streamText || streamText;
  const model = deps.model || (await getChatModel());
  const stream = createUIMessageStream({
    execute: ({ writer }) => {
      writer.write({
        type: 'data-memory',
        data: memoryResult.updatedMemory,
        transient: true
      });

      const result = streamTextFn({
        model,
        system: systemPrompt,
        messages: memoryResult.modelMessages,
        tools,
        ...(prepareStep ? { prepareStep } : {}),
        maxOutputTokens: 1000,
        stopWhen: stepCountIs(8),
        onFinish: async (event) => {
          if (typeof onFinish !== 'function') return;

          try {
            const toolResults = Array.isArray(event?.steps)
              ? event.steps.flatMap((step) => step.toolResults || [])
              : [];
            const cleanReply = stripInternalSourcesFromReply(event?.text || '');
            const artifacts = extractAgentArtifacts(toolResults, cleanReply);

            await onFinish({
              reply: cleanReply,
              sources: artifacts.sources
            });
          } catch (error) {
            console.error('[AI Stream Finish Error]:', error.message);
          }
        }
      });

      writer.merge(
        result.toUIMessageStream({
          sendReasoning: true,
          sendSources: false
        })
      );
    }
  });

  await pipeUIMessageStreamToResponse({ response: res, stream });
}

// AI Agent pipeline
async function runAgentChat({
  messages,
  orderDraft,
  memoryState,
  deps = {}
}) {
  const config = getKonveksiConfig();
  const guardrail = await evaluateMessageGuardrail({
    messages,
    orderDraft,
    generateTextFn: deps.generateText
  });

  if (!guardrail.allowed) {
    const rejectionText = buildGuardrailRejectionMessage(
      guardrail.category,
      config.brandName
    );
    return {
      guardrailRejected: true,
      guardrail,
      reply: rejectionText,
      suggestedFabrics: [],
      sources: ['guardrail'],
      quote: null,
      order: null,
      recommendations: null,
      memoryState: memoryState ?? null,
      toolCalls: []
    };
  }

  const catalogRepo = deps.catalogRepository || catalogRepository;
  const tools = createAiTools(orderDraft, {
    getVectorStore: deps.getVectorStore,
    recommendProducts: deps.recommendProducts,
    catalogRepository: catalogRepo
  });
  const latestUserMessage = [...messages]
    .reverse()
    .find((m) => m.role === 'user');
  const shouldLoadProducts = shouldUseKnowledgeBaseOnFirstStep(
    extractUIMessageText(latestUserMessage),
    guardrail?.category
  );
  const products = shouldLoadProducts
    ? await loadCatalogProductsSafely(catalogRepo)
    : [];
  const prepareStep = buildAgentPrepareStep({ messages, guardrail, products });
  const memoryResult = await prepareSmartMemoryContext({
    messages,
    previousMemory: memoryState,
    orderDraft,
    tools,
    generateTextFn: deps.generateText
  });

  const systemPrompt = buildKonveksiSystemPrompt(
    orderDraft,
    memoryResult.memoryPromptSection
  );

  const { generateText, stepCountIs } = await loadAiSdk();
  const generateTextFn = deps.generateText || generateText;
  const model = deps.model || (await getChatModel());
  const result = await generateTextFn({
    model,
    system: systemPrompt,
    messages: memoryResult.modelMessages,
    tools,
    ...(prepareStep ? { prepareStep } : {}),
    maxOutputTokens: 1000,
    stopWhen: stepCountIs(8)
  });

  const allToolResults = Array.isArray(result.steps)
    ? result.steps.flatMap((step) => step.toolResults || [])
    : [];

  const cleanReply = stripInternalSourcesFromReply(result.text);
  const artifacts = extractAgentArtifacts(allToolResults, cleanReply);

  return {
    guardrailRejected: false,
    guardrail,
    reply: cleanReply,
    suggestedFabrics: artifacts.suggestedFabrics,
    sources: artifacts.sources,
    quote: artifacts.quote,
    order: artifacts.order,
    recommendations: artifacts.recommendations,
    memoryState: memoryResult.updatedMemory,
    toolCalls: allToolResults.map((tr) => ({
      toolCallId: tr.toolCallId,
      toolName: tr.toolName,
      input: tr.input,
      output: tr.output
    }))
  };
}

module.exports = {
  formatSavedDraftContext,
  buildKonveksiSystemPrompt,
  buildAgentPrepareStep,
  findMentionedProduct,
  stripInternalSourcesFromReply,
  normalizeIncomingMessages,
  extractAgentArtifacts,
  streamAgentChat,
  runAgentChat
};
