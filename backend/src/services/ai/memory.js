const { formatRupiah } = require('../konveksi/catalog');
const { loadAiSdk } = require('./aiSdk');
const { getChatModel } = require('./openai');

const RECENT_WINDOW_MESSAGES = 6;
const COMPACT_BATCH_SIZE = 4;
const COMPACT_TOKEN_THRESHOLD = 550;
const MAX_ACTIVE_MODEL_TOKENS = 2800;
const MAX_HISTORY_TEXT_CHARS = 1200;

function createEmptyMemory() {
  return {
    summary: '',
    compactedMessageCount: 0,
    lastCompactedMessageId: null,
    compactedOriginalTokens: 0,
    keyFacts: [],
    stats: {
      originalEstimatedTokens: 0,
      optimizedEstimatedTokens: 0,
      savedTokens: 0,
      compactedTurns: 0,
      recentMessagesKept: 0
    }
  };
}

function estimateTextTokens(text) {
  if (!text) return 0;
  return Math.ceil(text.length / 3.5);
}

function estimateRawUIMessageTokens(message) {
  try {
    return estimateTextTokens(JSON.stringify(message.parts));
  } catch {
    return 100;
  }
}

function estimateModelMessagesTokens(messages) {
  let total = 0;
  for (const msg of messages) {
    if (typeof msg.content === 'string') {
      total += estimateTextTokens(msg.content) + 4;
    } else {
      try {
        total += estimateTextTokens(JSON.stringify(msg.content)) + 4;
      } catch {
        total += 50;
      }
    }
  }
  return total;
}

function isGuardrailRejectedMessage(message) {
  return Boolean(message?.metadata?.guardrailRejected);
}

// Removes rejected replies AND the preceding user prompt
function filterValidConversationMessages(messages) {
  const valid = [];
  for (const msg of messages) {
    if (msg.role === 'assistant' && isGuardrailRejectedMessage(msg)) {
      if (valid.length > 0 && valid[valid.length - 1].role === 'user') {
        valid.pop();
      }
      continue;
    }
    valid.push(msg);
  }
  return valid;
}

function getUIMessageText(message) {
  if (!Array.isArray(message?.parts)) return '';
  return message.parts
    .filter((part) => part && part.type === 'text' && typeof part.text === 'string')
    .map((part) => part.text)
    .join('\n')
    .trim();
}

function summarizeToolPartsCompact(message) {
  const notes = [];
  for (const part of message.parts || []) {
    if (
      part.type === 'tool-calculateKonveksiQuote' &&
      part.state === 'output-available' &&
      part.output &&
      typeof part.output === 'object'
    ) {
      const q = part.output;
      if (q.productName && q.quantity && q.totalPrice) {
        notes.push(
          `[Quote: ${q.quantity} pcs ${q.productName} (${q.fabricName || '-'}) = ${formatRupiah(q.totalPrice)}]`
        );
      }
    } else if (
      part.type === 'tool-prepareKonveksiOrder' &&
      part.state === 'output-available' &&
      part.output &&
      typeof part.output === 'object'
    ) {
      const o = part.output;
      notes.push(
        o.readyToSend
          ? '[Order: siap kirim WA]'
          : `[Order: kurang ${(o.missingFields || []).join(', ')}]`
      );
    } else if (
      part.type === 'tool-recommendKonveksiProducts' &&
      part.state === 'output-available' &&
      part.output &&
      typeof part.output === 'object'
    ) {
      const recs = Array.isArray(part.output.recommendations)
        ? part.output.recommendations
        : [];
      if (recs.length > 0) {
        const topList = recs
          .slice(0, 3)
          .map((r) => `${r.productName || r.productCode} (${formatRupiah(r.estimatedUnitPrice || 0)})`)
          .join(', ');
        notes.push(`[Rekomendasi ML: ${topList}]`);
      }
    }
  }
  return notes;
}

function serializeMessageForSummary(message) {
  const role = message.role === 'user' ? 'Pelanggan' : 'Asisten';
  const text = getUIMessageText(message);
  const compactText = text.length > 360 ? `${text.slice(0, 360)}...` : text;
  const toolNotes = summarizeToolPartsCompact(message);
  const combined = [compactText, ...toolNotes].filter(Boolean).join(' ');
  return `${role}: ${combined || '(interaksi tool)'}`;
}

function stripMessageToTextOnly(message) {
  const text = getUIMessageText(message);
  const toolNotes = summarizeToolPartsCompact(message);
  const mergedText = [
    text.length > MAX_HISTORY_TEXT_CHARS
      ? `${text.slice(0, MAX_HISTORY_TEXT_CHARS)}...`
      : text,
    ...toolNotes
  ]
    .filter(Boolean)
    .join('\n');

  if (!mergedText) return null;

  return {
    id: message.id,
    role: message.role,
    metadata: message.metadata,
    parts: [{ type: 'text', text: mergedText }]
  };
}

function clampHistoricalText(messages) {
  const lastIndex = messages.length - 1;
  return messages.map((msg, idx) => {
    if (idx === lastIndex && msg.role === 'user') {
      return msg;
    }
    let changed = false;
    const parts = (msg.parts || []).map((part) => {
      if (
        part.type === 'text' &&
        typeof part.text === 'string' &&
        part.text.length > MAX_HISTORY_TEXT_CHARS
      ) {
        changed = true;
        return {
          ...part,
          text: `${part.text.slice(0, MAX_HISTORY_TEXT_CHARS)}... [dipersingkat]`
        };
      }
      return part;
    });
    return changed ? { ...msg, parts } : msg;
  });
}

function extractDeterministicKeyFacts(messages, previousFacts, orderDraft) {
  const facts = new Set(previousFacts);

  for (const msg of messages) {
    for (const part of msg.parts || []) {
      if (
        part.type === 'tool-calculateKonveksiQuote' &&
        part.state === 'output-available' &&
        part.output &&
        typeof part.output === 'object'
      ) {
        const q = part.output;
        if (q.productName && q.quantity && q.totalPrice) {
          facts.add(
            `Estimasi terakhir: ${q.quantity} pcs ${q.productName}${q.fabricName ? ` (${q.fabricName})` : ''}${q.printMethodName ? `, ${q.printMethodName}` : ''} = ${formatRupiah(q.totalPrice)}${q.dpAmount ? ` (DP ${formatRupiah(q.dpAmount)})` : ''}`
          );
        }
      }
    }
  }

  if (orderDraft) {
    const orderParts = [];
    if (orderDraft.productName) orderParts.push(orderDraft.productName);
    if (orderDraft.fabricName) orderParts.push(orderDraft.fabricName);
    if (orderDraft.quantity) orderParts.push(`${orderDraft.quantity} pcs`);
    if (orderDraft.color) orderParts.push(`warna ${orderDraft.color}`);
    if (orderParts.length > 0) {
      facts.add(`Spesifikasi order aktif: ${orderParts.join(', ')}`);
    }
  }

  return Array.from(facts).slice(-6);
}

async function summarizeEvictedMessages(
  previousSummary,
  evictedMessages,
  generateTextFn
) {
  const transcript = evictedMessages
    .map(serializeMessageForSummary)
    .join('\n');

  try {
    const { generateText: defaultGenerateText } = await loadAiSdk();
    const resolveGenerateText = generateTextFn || defaultGenerateText;
    const { text } = await resolveGenerateText({
      model: await getChatModel(),
      temperature: 0,
      maxOutputTokens: 240,
      system: [
        'Anda adalah pembuat ringkasan memori percakapan untuk asisten konveksi.',
        "Gabungkan 'Ringkasan Sebelumnya' dan 'Percakapan Baru yang Dipadatkan' menjadi ringkasan padat Bahasa Indonesia (maksimal 6 poin singkat).",
        'Pertahankan: produk yang dibahas, bahan kain, metode sablon/bordir, jumlah, warna, estimasi harga, preferensi pelanggan, dan pertanyaan yang belum selesai.',
        'Hapus basa-basi, sapaan, dan penjelasan katalog panjang. Jangan mengarang angka baru.'
      ].join('\n'),
      prompt: [
        previousSummary
          ? `Ringkasan Sebelumnya:\n${previousSummary}`
          : 'Ringkasan Sebelumnya: (kosong)',
        `Percakapan Baru yang Dipadatkan:\n${transcript}`
      ].join('\n\n')
    });

    const cleaned = text.trim();
    if (cleaned) return cleaned;
  } catch {
    // Fallback deterministic summary if summarization call fails
  }

  const fallbackLines = evictedMessages
    .map((m) => serializeMessageForSummary(m))
    .slice(-4);
  return [previousSummary, ...fallbackLines]
    .filter(Boolean)
    .join('\n')
    .slice(-900);
}

function trimModelMessagesToBudget(modelMessages, budgetTokens) {
  if (modelMessages.length <= 1) return modelMessages;

  const current = [...modelMessages];
  while (
    current.length > 1 &&
    estimateModelMessagesTokens(current) > budgetTokens
  ) {
    current.shift();
    while (current.length > 1 && current[0].role !== 'user') {
      current.shift();
    }
  }

  return current;
}

function buildMemorySystemSection(memory) {
  if (!memory.summary && memory.keyFacts.length === 0) {
    return null;
  }

  const lines = [
    'Memori Percakapan Terkompresi (konteks dari giliran sebelumnya untuk menghemat token):'
  ];

  if (memory.summary) {
    lines.push(memory.summary);
  }

  if (memory.keyFacts.length > 0) {
    lines.push('Fakta penting tercatat:');
    for (const fact of memory.keyFacts) {
      lines.push(`- ${fact}`);
    }
  }

  return lines.join('\n');
}

async function prepareSmartMemoryContext(options) {
  const {
    messages,
    previousMemory,
    orderDraft,
    tools,
    generateTextFn
  } = options;

  const baseMemory = {
    ...createEmptyMemory(),
    ...(previousMemory ?? {}),
    keyFacts: Array.isArray(previousMemory?.keyFacts)
      ? previousMemory.keyFacts
      : [],
    stats: {
      ...createEmptyMemory().stats,
      ...(previousMemory?.stats ?? {})
    }
  };

  const validMessages = filterValidConversationMessages(messages);
  if (validMessages.length === 0) {
    return {
      modelMessages: [],
      memoryPromptSection: buildMemorySystemSection(baseMemory),
      updatedMemory: baseMemory
    };
  }

  let uncompactedMessages = validMessages;
  let compactedPrefixTokens = baseMemory.compactedOriginalTokens;
  let compactedCount = baseMemory.compactedMessageCount;
  let lastCompactedId = baseMemory.lastCompactedMessageId;

  if (lastCompactedId) {
    const watermarkIdx = validMessages.findIndex(
      (m) => m.id === lastCompactedId
    );
    if (watermarkIdx !== -1) {
      const alreadyCompactedPrefix = validMessages.slice(0, watermarkIdx + 1);
      compactedPrefixTokens = alreadyCompactedPrefix.reduce(
        (sum, m) => sum + estimateRawUIMessageTokens(m),
        0
      );
      compactedCount = alreadyCompactedPrefix.length;
      uncompactedMessages = validMessages.slice(watermarkIdx + 1);
    }
  }

  let updatedSummary = baseMemory.summary;
  let windowMessages = uncompactedMessages;

  if (uncompactedMessages.length > RECENT_WINDOW_MESSAGES) {
    let splitAt = uncompactedMessages.length - RECENT_WINDOW_MESSAGES;

    while (
      splitAt < uncompactedMessages.length - 1 &&
      uncompactedMessages[splitAt].role !== 'user'
    ) {
      splitAt += 1;
    }

    if (splitAt > 0) {
      const olderSlice = uncompactedMessages.slice(0, splitAt);
      const recentSlice = uncompactedMessages.slice(splitAt);
      const olderRawTokens = olderSlice.reduce(
        (sum, m) => sum + estimateRawUIMessageTokens(m),
        0
      );

      if (
        olderSlice.length >= COMPACT_BATCH_SIZE ||
        olderRawTokens >= COMPACT_TOKEN_THRESHOLD
      ) {
        updatedSummary = await summarizeEvictedMessages(
          updatedSummary,
          olderSlice,
          generateTextFn
        );
        compactedPrefixTokens += olderRawTokens;
        compactedCount += olderSlice.length;
        lastCompactedId = olderSlice[olderSlice.length - 1].id;
        windowMessages = recentSlice;
      } else {
        const lightweightOlder = olderSlice
          .map(stripMessageToTextOnly)
          .filter((m) => m !== null);
        windowMessages = [...lightweightOlder, ...recentSlice];
      }
    }
  }

  const updatedFacts = extractDeterministicKeyFacts(
    validMessages,
    baseMemory.keyFacts,
    orderDraft
  );

  const { convertToModelMessages, pruneMessages } = await loadAiSdk();
  const clampedWindow = clampHistoricalText(windowMessages);
  const rawModelMessages = await convertToModelMessages(clampedWindow, {
    tools
  });

  const prunedModelMessages = pruneMessages({
    messages: rawModelMessages,
    reasoning: 'all',
    toolCalls: [
      {
        type: 'before-last-message',
        tools: ['searchKnowledgeBase', 'getKonveksiCatalog', 'getProductDetail']
      },
      {
        type: 'before-last-3-messages',
        tools: [
          'calculateKonveksiQuote',
          'prepareKonveksiOrder',
          'recommendKonveksiProducts'
        ]
      }
    ],
    emptyMessages: 'remove'
  });

  const budgetedModelMessages = trimModelMessagesToBudget(
    prunedModelMessages,
    MAX_ACTIVE_MODEL_TOKENS
  );

  const uncompactedRawTokens = uncompactedMessages.reduce(
    (sum, m) => sum + estimateRawUIMessageTokens(m),
    0
  );
  const originalEstimatedTokens = compactedPrefixTokens + uncompactedRawTokens;

  const updatedMemoryBase = {
    summary: updatedSummary,
    compactedMessageCount: compactedCount,
    lastCompactedMessageId: lastCompactedId,
    compactedOriginalTokens: compactedPrefixTokens,
    keyFacts: updatedFacts,
    stats: createEmptyMemory().stats
  };

  const memoryPromptSection = buildMemorySystemSection(updatedMemoryBase);
  const optimizedEstimatedTokens =
    estimateModelMessagesTokens(budgetedModelMessages) +
    estimateTextTokens(memoryPromptSection ?? '');

  const updatedMemory = {
    ...updatedMemoryBase,
    stats: {
      originalEstimatedTokens,
      optimizedEstimatedTokens,
      savedTokens: Math.max(
        0,
        originalEstimatedTokens - optimizedEstimatedTokens
      ),
      compactedTurns: Math.floor(compactedCount / 2),
      recentMessagesKept: budgetedModelMessages.length
    }
  };

  return {
    modelMessages: budgetedModelMessages,
    memoryPromptSection,
    updatedMemory
  };
}

module.exports = {
  RECENT_WINDOW_MESSAGES,
  createEmptyMemory,
  estimateTextTokens,
  filterValidConversationMessages,
  buildMemorySystemSection,
  prepareSmartMemoryContext
};
