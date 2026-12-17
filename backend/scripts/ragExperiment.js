#!/usr/bin/env node
/**
 * Eksperimen perbandingan konfigurasi RAG (chunking/ingest & model retrieval)
 * menggunakan OpenAI (embedding + chat rerank) dan Pinecone Vector Store.
 *
 * Metrik:
 *   - Hit Rate@3 : Proporsi pertanyaan uji yang memiliki >= 1 chunk relevan di top-3.
 *   - MRR@3      : Mean Reciprocal Rank dari chunk relevan pertama dalam top-3.
 *   - MRR (Top-6): Mean Reciprocal Rank pada kandidat top-6 dari Pinecone.
 *
 * Pemakaian:
 *   node scripts/ragExperiment.js
 *   node scripts/ragExperiment.js --keep-namespaces   # Jangan hapus namespace eksperimen
 */

const fs = require('node:fs');
const path = require('node:path');

require('dotenv').config({
  path: path.join(__dirname, '..', '.env'),
  quiet: true
});

const { Pinecone } = require('@pinecone-database/pinecone');
const { loadAiSdk } = require('../src/services/ai/aiSdk');
const {
  getChatModel,
  getChatModelId,
  getEmbeddingModel,
  getEmbeddingModelId,
  isOpenAIConfigured
} = require('../src/services/ai/openai');
const { chunkText } = require('../src/services/rag/chunker');
const {
  isPineconeConfigured,
  PineconeVectorStore
} = require('../src/services/rag/pineconeVectorStore');

const KB_DIR = path.resolve(__dirname, '..', 'data', 'knowledge-base');
const TOP_K_FETCH = 6;
const UPSERT_WAIT_MS = 3500;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeNewlines(value) {
  return value.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
}

function parseFrontmatter(raw) {
  const normalized = normalizeNewlines(raw);
  if (!normalized.startsWith('---\n')) {
    return { attributes: {}, body: normalized.trim() };
  }
  const closingIndex = normalized.indexOf('\n---', 4);
  if (closingIndex === -1) {
    return { attributes: {}, body: normalized.trim() };
  }
  const block = normalized.slice(4, closingIndex);
  const body = normalized.slice(closingIndex + 4).replace(/^\n+/, '').trim();
  const attributes = {};
  for (const line of block.split('\n')) {
    const match = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!match) continue;
    attributes[match[1]] = match[2].trim().replace(/^['"]|['"]$/g, '');
  }
  return { attributes, body };
}

function loadKnowledgeBaseDocuments() {
  const files = fs
    .readdirSync(KB_DIR, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isFile() &&
        entry.name.toLowerCase().endsWith('.md') &&
        entry.name.toLowerCase() !== 'readme.md'
    )
    .map((entry) => path.join(KB_DIR, entry.name))
    .sort((a, b) => a.localeCompare(b));

  return files.map((filePath) => {
    const raw = fs.readFileSync(filePath, 'utf8');
    const { attributes, body } = parseFrontmatter(raw);
    return {
      documentId: attributes.id || path.basename(filePath, '.md'),
      title: attributes.title || path.basename(filePath, '.md'),
      source: attributes.source || `kb://${path.basename(filePath, '.md')}`,
      fileName: path.basename(filePath),
      body
    };
  });
}

/**
 * Chunking berbasis heading Markdown (## / ###), lalu dipecah lagi jika melebihi maxChunkSize. 
 */
function chunkByMarkdownSections(text, options = {}) {
  const maxChunkSize = options.maxChunkSize ?? 600;
  const overlap = options.overlap ?? 80;
  const lines = normalizeNewlines(text).split('\n');

  const sections = [];
  let currentHeader = '';
  let buffer = [];

  for (const line of lines) {
    if (/^#{1,3}\s+/.test(line)) {
      const content = buffer.join('\n').trim();
      if (content) {
        sections.push(content);
      }
      if (/^##\s+/.test(line)) {
        currentHeader = line.trim();
      }
      buffer = [
        currentHeader && !line.startsWith('## ') ? `${currentHeader}\n${line}` : line
      ];
    } else {
      buffer.push(line);
    }
  }
  const tail = buffer.join('\n').trim();
  if (tail) {
    sections.push(tail);
  }

  const chunks = [];
  for (const section of sections) {
    if (section.length <= maxChunkSize) {
      chunks.push(section);
    } else {
      chunks.push(...chunkText(section, { maxChunkSize, overlap }));
    }
  }
  return chunks;
}

/**
 * Set pertanyaan uji
 */
const TEST_QUERIES = [
  {
    id: 'Q01',
    query: 'Bahan kaos yang paling adem dan lembut serta antibakteri alami apa ya?',
    expectedDocId: 'kb-katalog-bahan-kain',
    requiredAnyGroups: [['cotton bamboo'], ['antibakteri', 'bambu']]
  },
  {
    id: 'Q02',
    query: 'Perbedaan ketebalan gsm Cotton Combed 30s dan 24s untuk kaos',
    expectedDocId: 'kb-katalog-bahan-kain',
    requiredAnyGroups: [['30s'], ['24s'], ['140–150 gsm', '170–185 gsm', 'gsm']]
  },
  {
    id: 'Q03',
    query: 'Kain yang kuat anti-sobek dan cepat kering untuk kemeja PDL outdoor',
    expectedDocId: 'kb-katalog-bahan-kain',
    requiredAnyGroups: [['ripstop'], ['anti-sobek', 'outdoor']]
  },
  {
    id: 'Q04',
    query: 'Bahan jaket yang tahan angin dan percikan air untuk touring motor',
    expectedDocId: 'kb-katalog-bahan-kain',
    requiredAnyGroups: [['taslan', 'parasut micro'], ['tahan angin', 'percikan air']]
  },
  {
    id: 'Q05',
    query: 'Bahan paling tebal dan berbulu hangat untuk hoodie atau jaket varsity',
    expectedDocId: 'kb-katalog-bahan-kain',
    requiredAnyGroups: [['cotton fleece'], ['280–330 gsm', 'berbulu']]
  },
  {
    id: 'Q06',
    query: 'Sablon apa yang cocok untuk desain foto full color dengan gradasi halus?',
    expectedDocId: 'kb-sablon-bordir-size-chart',
    requiredAnyGroups: [['dtf', 'direct transfer film'], ['full color', 'gradasi']]
  },
  {
    id: 'Q07',
    query: 'Minimal order sablon plastisol dan discharge berapa pcs?',
    expectedDocId: 'kb-sablon-bordir-size-chart',
    requiredAnyGroups: [['plastisol'], ['discharge'], ['24 pcs']]
  },
  {
    id: 'Q08',
    query: 'Apakah tersedia bordir komputer 3D timbul dan mulai berapa pcs?',
    expectedDocId: 'kb-sablon-bordir-size-chart',
    requiredAnyGroups: [['bordir'], ['3d', 'timbul'], ['12 pcs']]
  },
  {
    id: 'Q09',
    query: 'Berapa lebar dada dan panjang badan size XL untuk kemeja PDH PDL?',
    expectedDocId: 'kb-sablon-bordir-size-chart',
    requiredAnyGroups: [['kemeja pdh / pdl'], ['59', '76']]
  },
  {
    id: 'Q10',
    query: 'Ukuran size L hoodie dan jaket lebar dada serta panjang badannya berapa cm?',
    expectedDocId: 'kb-sablon-bordir-size-chart',
    requiredAnyGroups: [['hoodie dan jaket'], ['58', '71']]
  },
  {
    id: 'Q11',
    query: 'Berapa minimal order MOQ untuk jas almamater, wearpack, dan totebag?',
    expectedDocId: 'kb-sop-pemesanan-moq-lead-time',
    requiredAnyGroups: [['20 pcs'], ['24 pcs'], ['almamater', 'totebag']]
  },
  {
    id: 'Q12',
    query: 'Kalau pesan 100 pcs dapat diskon volume berapa persen dan lama pengerjaannya?',
    expectedDocId: 'kb-sop-pemesanan-moq-lead-time',
    requiredAnyGroups: [['15%'], ['14-21 hari kerja']]
  },
  {
    id: 'Q13',
    query: 'Berapa persentase DP awal dan metode pembayaran apa saja yang diterima?',
    expectedDocId: 'kb-sop-pemesanan-moq-lead-time',
    requiredAnyGroups: [['dp 50%'], ['qris', 'transfer bank']]
  },
  {
    id: 'Q14',
    query: 'Apakah harga dari chatbot sudah final atau masih estimasi indikatif?',
    expectedDocId: 'kb-sop-pemesanan-moq-lead-time',
    requiredAnyGroups: [['estimasi indikatif'], ['whatsapp', '6281338220515']]
  },
  {
    id: 'Q15',
    query: 'Bagaimana urutan alur pemesanan dari konsultasi sampai pengiriman barang?',
    expectedDocId: 'kb-sop-pemesanan-moq-lead-time',
    requiredAnyGroups: [['form simulasi pesanan'], ['quality control']]
  }
];

function isChunkRelevant(chunk, testCase) {
  if (chunk.documentId !== testCase.expectedDocId) {
    return false;
  }
  const lower = chunk.content.toLowerCase();
  return testCase.requiredAnyGroups.every((group) =>
    group.some((phrase) => lower.includes(phrase.toLowerCase()))
  );
}

async function ingestChunksToNamespace({
  client,
  indexName,
  host,
  namespace,
  mode,
  docs,
  chunker
}) {
  const nsIndex = client.index({ name: indexName, host, namespace });
  const { embedMany } = await loadAiSdk();
  const embeddingModel = await getEmbeddingModel();

  const allChunks = [];
  for (const doc of docs) {
    const parts = chunker(doc.body);
    parts.forEach((content, chunkIndex) => {
      allChunks.push({
        id: `${doc.documentId}::chunk-${chunkIndex}`,
        documentId: doc.documentId,
        documentTitle: doc.title,
        source: doc.source,
        chunkIndex,
        chunkCount: parts.length,
        content
      });
    });
  }

  let embeddings = [];
  if (mode.kind !== 'document-integrated') {
    const embedded = await embedMany({
      model: embeddingModel,
      values: allChunks.map((c) => c.content)
    });
    embeddings = embedded.embeddings;
  }

  if (mode.kind === 'vector') {
    const records = allChunks.map((c, idx) => ({
      id: c.id,
      values: embeddings[idx],
      metadata: {
        documentId: c.documentId,
        documentTitle: c.documentTitle,
        source: c.source,
        chunkIndex: c.chunkIndex,
        chunkCount: c.chunkCount,
        content: c.content
      }
    }));
    for (let i = 0; i < records.length; i += 50) {
      await nsIndex.upsert({ records: records.slice(i, i + 50) });
    }
  } else {
    const documents = allChunks.map((c, idx) => {
      const doc = {
        _id: c.id,
        documentId: c.documentId,
        documentTitle: c.documentTitle,
        source: c.source,
        chunkIndex: c.chunkIndex,
        chunkCount: c.chunkCount,
        [mode.textField]: c.content
      };
      if (mode.hasTitleField) doc.title = c.documentTitle;
      if (mode.textField !== 'content') doc.content = c.content;
      if (mode.kind === 'document-dense') doc[mode.denseField] = embeddings[idx];
      return doc;
    });
    for (let i = 0; i < documents.length; i += 50) {
      await nsIndex.documents.upsert({ documents: documents.slice(i, i + 50) });
    }
  }

  await sleep(UPSERT_WAIT_MS);
  return { nsIndex, chunks: allChunks };
}

async function queryPineconeNamespace({ nsIndex, mode, queryText, queryVector, topK }) {
  if (mode.kind === 'vector') {
    const res = await nsIndex.query({
      vector: queryVector,
      topK,
      includeMetadata: true
    });
    return (res.matches ?? []).map((m) => ({
      id: m.id,
      documentId: m.metadata?.documentId || m.id.split('::chunk-')[0],
      content: m.metadata?.content || '',
      score: m.score ?? 0
    }));
  }

  if (mode.kind === 'document-dense') {
    const res = await nsIndex.documents.search({
      scoreBy: [
        {
          type: 'dense_vector',
          field: mode.denseField,
          values: queryVector
        }
      ],
      topK,
      includeFields: ['*']
    });
    return (res.matches ?? []).map((m) => ({
      id: m._id,
      documentId: m.documentId || m._id.split('::chunk-')[0],
      content: m[mode.textField] || m.content || m.chunk_text || m.text || '',
      score: m._score ?? 0
    }));
  }

  const res = await nsIndex.documents.search({
    scoreBy: [
      {
        type: 'embed',
        field: mode.embedField,
        query: queryText
      }
    ],
    topK,
    includeFields: ['*']
  });
  return (res.matches ?? []).map((m) => ({
    id: m._id,
    documentId: m.documentId || m._id.split('::chunk-')[0],
    content: m[mode.textField] || m.content || m.chunk_text || m.text || '',
    score: m._score ?? 0
  }));
}

async function rerankWithOpenAI(queryText, candidates) {
  const { generateText } = await loadAiSdk();
  const chatModel = await getChatModel();

  const numbered = candidates
    .map((c, idx) => `[${idx}] (doc: ${c.documentId})\n${c.content}`)
    .join('\n\n---\n\n');

  const { text } = await generateText({
    model: chatModel,
    temperature: 0,
    prompt: [
      'Anda adalah sistem reranker pencarian informasi konveksi.',
      'Urutkan indeks kandidat chunk dari yang paling relevan untuk menjawab pertanyaan pengguna.',
      'Balas HANYA dengan array JSON berisi indeks integer unik, contoh: [2, 0, 1, 3, 4, 5].',
      '',
      `Pertanyaan: ${queryText}`,
      '',
      'Kandidat chunk:',
      numbered
    ].join('\n')
  });

  const match = text.match(/\[[\d,\s]+\]/);
  if (!match) {
    return candidates;
  }

  try {
    const order = JSON.parse(match[0]);
    const seen = new Set();
    const reranked = [];
    for (const idx of order) {
      if (Number.isInteger(idx) && idx >= 0 && idx < candidates.length && !seen.has(idx)) {
        seen.add(idx);
        reranked.push(candidates[idx]);
      }
    }
    for (let i = 0; i < candidates.length; i += 1) {
      if (!seen.has(i)) reranked.push(candidates[i]);
    }
    return reranked;
  } catch {
    return candidates;
  }
}

async function evaluateCandidatesList(name, totalChunks, avgChunkLen, perQueryCandidates) {
  let hitsAt3 = 0;
  let rrAt3Sum = 0;
  let rrTop6Sum = 0;
  const perQuery = [];

  for (let i = 0; i < TEST_QUERIES.length; i += 1) {
    const testCase = TEST_QUERIES[i];
    const ranked = perQueryCandidates[i];
    const firstRelIdx = ranked.findIndex((item) => isChunkRelevant(item, testCase));
    const rank = firstRelIdx >= 0 ? firstRelIdx + 1 : null;

    const hit3 = rank !== null && rank <= 3;
    const rr3 = hit3 ? 1 / rank : 0;
    const rrTop6 = rank !== null ? 1 / rank : 0;

    if (hit3) hitsAt3 += 1;
    rrAt3Sum += rr3;
    rrTop6Sum += rrTop6;

    perQuery.push({ id: testCase.id, rank, hit3 });
  }

  const n = TEST_QUERIES.length;
  return {
    name,
    totalChunks,
    avgChunkLen,
    hitRateAt3: hitsAt3 / n,
    mrrAt3: rrAt3Sum / n,
    mrrTop6: rrTop6Sum / n,
    hitsCount: hitsAt3,
    totalQueries: n,
    perQuery
  };
}

async function cleanupNamespace(nsIndex, ids) {
  if (!ids.length) return;
  try {
    await nsIndex.deleteAll();
  } catch {
    for (let i = 0; i < ids.length; i += 100) {
      await nsIndex.deleteMany({ ids: ids.slice(i, i + 100) }).catch(() => {});
    }
  }
}

async function main() {
  const keepNamespaces = process.argv.includes('--keep-namespaces');
  const apiKey = process.env.PINECONE_API_KEY.trim();
  const indexName = process.env.PINECONE_INDEX.trim();
  const host = process.env.PINECONE_HOST?.trim() || undefined;

  const client = new Pinecone({ apiKey });
  const helperStore = new PineconeVectorStore();
  const mode = await helperStore.resolveIndexMode();

  const docs = loadKnowledgeBaseDocuments();
  console.log(`Index Pinecone : ${indexName} (mode: ${mode.kind})`);
  console.log(`Model Embedding: ${getEmbeddingModelId()}`);
  console.log(`Model Chat     : ${getChatModelId()}`);
  console.log(`Knowledge Base : ${docs.length} dokumen`);
  console.log(`Pertanyaan Uji : ${TEST_QUERIES.length} pertanyaan\n`);

  // Embed semua query sekali saja
  let queryVectors = TEST_QUERIES.map(() => null);
  if (mode.kind !== 'document-integrated') {
    const { embedMany } = await loadAiSdk();
    const qEmb = await embedMany({
      model: await getEmbeddingModel(),
      values: TEST_QUERIES.map((q) => q.query)
    });
    queryVectors = qEmb.embeddings;
  }

  const ingestPlans = [
    {
      key: 'C1',
      name: `C1: Baseline (chunk=800, overlap=120, ${getEmbeddingModelId()})`,
      namespace: 'exp-rag-c800',
      chunker: (body) => chunkText(body, { maxChunkSize: 800, overlap: 120 })
    },
    {
      key: 'C2',
      name: `C2: Small Chunk (chunk=400, overlap=80, ${getEmbeddingModelId()})`,
      namespace: 'exp-rag-c400',
      chunker: (body) => chunkText(body, { maxChunkSize: 400, overlap: 80 })
    },
    {
      key: 'C3',
      name: `C3: Section Chunk (max=600, overlap=80, ${getEmbeddingModelId()})`,
      namespace: 'exp-rag-section600',
      chunker: (body) => chunkByMarkdownSections(body, { maxChunkSize: 600, overlap: 80 })
    }
  ];

  const results = [];
  const createdNamespaces = [];
  let c1Candidates = null;
  let c1Meta = null;

  for (const plan of ingestPlans) {
    console.log(`Meng-ingest & mengevaluasi ${plan.name} ke namespace "${plan.namespace}"...`);
    const { nsIndex, chunks } = await ingestChunksToNamespace({
      client,
      indexName,
      host,
      namespace: plan.namespace,
      mode,
      docs,
      chunker: plan.chunker
    });
    createdNamespaces.push({ nsIndex, ids: chunks.map((c) => c.id), namespace: plan.namespace });

    const avgLen = Math.round(
      chunks.reduce((s, c) => s + c.content.length, 0) / Math.max(chunks.length, 1)
    );

    const t0 = performance.now();
    const perQueryCandidates = [];
    for (let i = 0; i < TEST_QUERIES.length; i += 1) {
      const hits = await queryPineconeNamespace({
        nsIndex,
        mode,
        queryText: TEST_QUERIES[i].query,
        queryVector: queryVectors[i],
        topK: TOP_K_FETCH
      });
      perQueryCandidates.push(hits);
    }
    const elapsedMs = performance.now() - t0;

    if (plan.key === 'C1') {
      c1Candidates = perQueryCandidates;
      c1Meta = { totalChunks: chunks.length, avgLen };
    }

    const evalRes = await evaluateCandidatesList(
      plan.name,
      chunks.length,
      avgLen,
      perQueryCandidates
    );
    evalRes.elapsedMs = elapsedMs;
    results.push(evalRes);
  }

  // C4: Baseline Pinecone (top-6) + OpenAI Chat Rerank (gpt-4o-mini)
  const c4Name = `C4: Baseline + Rerank (${getChatModelId()}, top-${TOP_K_FETCH}->3)`;
  console.log(`Mengevaluasi ${c4Name}...`);
  const tRerank0 = performance.now();
  const c4Candidates = [];
  for (let i = 0; i < TEST_QUERIES.length; i += 1) {
    const reranked = await rerankWithOpenAI(TEST_QUERIES[i].query, c1Candidates[i]);
    c4Candidates.push(reranked);
  }
  const rerankElapsedMs = performance.now() - tRerank0;
  const c4Res = await evaluateCandidatesList(
    c4Name,
    c1Meta.totalChunks,
    c1Meta.avgLen,
    c4Candidates
  );
  c4Res.elapsedMs = rerankElapsedMs;
  results.push(c4Res);

  if (!keepNamespaces) {
    console.log('\nMembersihkan namespace sementara eksperimen di Pinecone...');
    for (const item of createdNamespaces) {
      await cleanupNamespace(item.nsIndex, item.ids);
    }
  }

  console.log('\n=== RINGKASAN HASIL EKSPERIMEN RAG (OPENAI + PINECONE) ===');
  console.table(
    results.map((r) => ({
      Konfigurasi: r.name,
      Chunks: r.totalChunks,
      'Avg Len': r.avgChunkLen,
      'Hit@3': `${r.hitsCount}/${r.totalQueries} (${(r.hitRateAt3 * 100).toFixed(1)}%)`,
      'MRR@3': r.mrrAt3.toFixed(4),
      'MRR@6': r.mrrTop6.toFixed(4),
      'Waktu (ms)': r.elapsedMs.toFixed(0)
    }))
  );

  console.log('\n=== RANK CHUNK RELEVAN PERTAMA PER PERTANYAAN ===');
  const matrix = TEST_QUERIES.map((q, idx) => {
    const row = { ID: q.id };
    results.forEach((r, cIdx) => {
      const rank = r.perQuery[idx].rank;
      row[`C${cIdx + 1}`] = rank === null ? 'MISS' : `#${rank}`;
    });
    return row;
  });
  console.table(matrix);
}

main().catch((err) => {
  console.error('Eksperimen gagal:', err);
  process.exit(1);
});
