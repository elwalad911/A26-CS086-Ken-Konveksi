#!/usr/bin/env node
/**
 * Ingest knowledge base Markdown ke Pinecone untuk RAG Ken Konveksi.
 *
 * Pemakaian:
 *   npm run ingest -- --dry-run   Validasi baca file, chunking, dan metadata (tanpa API).
 *   npm run ingest                Embed & upsert ke Pinecone (butuh OPENAI_API_KEY + PINECONE_*).
 *
 * Opsi:
 *   --dry-run              Hanya validasi, tidak memanggil OpenAI/Pinecone.
 *   --dir <path>           Folder knowledge base (default: data/knowledge-base).
 *   --namespace <name>     Override PINECONE_NAMESPACE (default env / "rag-docs").
 *   -h, --help             Tampilkan bantuan.
 */

const path = require('node:path');

require('dotenv').config({
  path: path.join(__dirname, '..', '.env'),
  quiet: true
});

const fs = require('node:fs');
const { chunkText } = require('../src/services/rag/chunker');
const {
  getPineconeNamespace,
  getVectorStore,
  isPineconeConfigured
} = require('../src/services/rag');
const {
  getEmbeddingModelId,
  isOpenAIConfigured
} = require('../src/services/ai/openai');

const DEFAULT_KB_DIR = path.resolve(__dirname, '..', 'data', 'knowledge-base');
const MAX_CHUNK_SIZE = 800;
const CHUNK_OVERLAP = 120;
const CONTENT_PREVIEW_LENGTH = 100;

function printHelp() {
  console.log(
    [
      'Ingest knowledge base Ken Konveksi ke Pinecone.',
      '',
      'Pemakaian:',
      '  npm run ingest -- --dry-run   Validasi file + chunking + metadata (tanpa API)',
      '  npm run ingest                Embed & upsert ke Pinecone',
      '',
      'Opsi:',
      '  --dry-run              Hanya validasi, tidak memanggil OpenAI/Pinecone',
      '  --dir <path>           Folder knowledge base (default: data/knowledge-base)',
      '  --namespace <name>     Override PINECONE_NAMESPACE (default: rag-docs)',
      '  -h, --help             Tampilkan bantuan ini'
    ].join('\n')
  );
}

function parseArgs(argv) {
  const options = {
    dryRun: false,
    help: false,
    dir: DEFAULT_KB_DIR,
    namespace: null
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];

    if (arg === '--dry-run') {
      options.dryRun = true;
    } else if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg === '--dir') {
      const value = argv[i + 1];
      if (!value) throw new Error('Opsi --dir membutuhkan path folder.');
      options.dir = path.resolve(value);
      i += 1;
    } else if (arg.startsWith('--dir=')) {
      options.dir = path.resolve(arg.slice('--dir='.length));
    } else if (arg === '--namespace') {
      const value = argv[i + 1];
      if (!value) throw new Error('Opsi --namespace membutuhkan nama namespace.');
      options.namespace = value.trim();
      i += 1;
    } else if (arg.startsWith('--namespace=')) {
      options.namespace = arg.slice('--namespace='.length).trim();
    } else {
      throw new Error(`Argumen tidak dikenal: ${arg}`);
    }
  }

  return options;
}

function normalizeNewlines(value) {
  return value.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
}

function stripQuotes(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

/**
 * Parser frontmatter YAML sederhana (key: value), cukup untuk dokumen KB.
 * Tidak mendukung nested object/array multi-baris.
 */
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
    attributes[match[1]] = stripQuotes(match[2]);
  }

  return { attributes, body };
}

function extractFirstHeading(body) {
  const match = body.match(/^#\s+(.+)$/m);
  return match ? match[1].trim() : '';
}

function normalizeTags(rawTags) {
  if (!rawTags) return [];
  const source = Array.isArray(rawTags) ? rawTags : String(rawTags).split(',');
  return Array.from(
    new Set(
      source
        .map((tag) => String(tag).trim())
        .filter(Boolean)
    )
  );
}

function listMarkdownFiles(dir) {
  if (!fs.existsSync(dir)) {
    throw new Error(`Folder knowledge base tidak ditemukan: ${dir}`);
  }

  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isFile() &&
        entry.name.toLowerCase().endsWith('.md') &&
        entry.name.toLowerCase() !== 'readme.md'
    )
    .map((entry) => path.join(dir, entry.name))
    .sort((a, b) => a.localeCompare(b));
}

function buildDocument(filePath) {
  const fileName = path.basename(filePath);
  const baseName = path.basename(fileName, path.extname(fileName));
  const raw = fs.readFileSync(filePath, 'utf8');
  const { attributes, body } = parseFrontmatter(raw);

  if (!body.trim()) {
    throw new Error(`Dokumen kosong setelah frontmatter: ${fileName}`);
  }

  const id = (attributes.id || `kb-${baseName}`).trim();
  const title = (attributes.title || extractFirstHeading(body) || id).trim();
  const source = (attributes.source || `kb://ken-konveksi/${baseName}`).trim();
  const category = (attributes.category || 'umum').trim();
  const tags = normalizeTags(attributes.tags);
  const chunks = chunkText(body, {
    maxChunkSize: MAX_CHUNK_SIZE,
    overlap: CHUNK_OVERLAP
  });

  if (chunks.length === 0) {
    throw new Error(`Tidak ada chunk yang dihasilkan: ${fileName}`);
  }

  return {
    file: fileName,
    id,
    title,
    source,
    category,
    tags,
    content: body,
    chunks
  };
}

function buildChunkMetadata(document, chunk, chunkIndex) {
  return {
    documentId: document.id,
    documentTitle: document.title,
    source: document.source,
    category: document.category,
    tags: document.tags,
    chunkIndex,
    chunkCount: document.chunks.length,
    contentLength: chunk.length,
    contentPreview:
      chunk.length > CONTENT_PREVIEW_LENGTH
        ? `${chunk.slice(0, CONTENT_PREVIEW_LENGTH).replace(/\s+/g, ' ')}...`
        : chunk.replace(/\s+/g, ' ')
  };
}

function validateDocuments(documents) {
  const seenIds = new Map();

  for (const document of documents) {
    if (seenIds.has(document.id)) {
      throw new Error(
        `ID dokumen duplikat "${document.id}" pada ${seenIds.get(document.id)} dan ${document.file}.`
      );
    }
    seenIds.set(document.id, document.file);

    if (!document.title) {
      throw new Error(`Judul dokumen kosong: ${document.file}`);
    }
    if (!document.source) {
      throw new Error(`Source dokumen kosong: ${document.file}`);
    }
  }
}

function printDryRunReport(documents, options) {
  const totalChunks = documents.reduce(
    (sum, document) => sum + document.chunks.length,
    0
  );

  console.log('='.repeat(70));
  console.log('KEN KONVEKSI — DRY RUN INGEST KNOWLEDGE BASE');
  console.log('='.repeat(70));
  console.log(`Folder          : ${options.dir}`);
  console.log(`Namespace       : ${getPineconeNamespace()}`);
  console.log(`Embedding model : ${getEmbeddingModelId()}`);
  console.log(`Chunk size      : ${MAX_CHUNK_SIZE} karakter (overlap ${CHUNK_OVERLAP})`);
  console.log(`OpenAI          : ${isOpenAIConfigured() ? 'terkonfigurasi' : 'belum dikonfigurasi'}`);
  console.log(`Pinecone        : ${isPineconeConfigured() ? 'terkonfigurasi' : 'belum dikonfigurasi'}`);
  console.log(`Dokumen         : ${documents.length}`);
  console.log(`Total chunk     : ${totalChunks}`);
  console.log('');

  for (const document of documents) {
    console.log(`- ${document.file}`);
    console.log(`  id       : ${document.id}`);
    console.log(`  title    : ${document.title}`);
    console.log(`  source   : ${document.source}`);
    console.log(`  category : ${document.category}`);
    console.log(`  tags     : ${document.tags.join(', ') || '-'}`);
    console.log(`  chunks   : ${document.chunks.length}`);
    console.log('  metadata contoh (chunk-0):');
    console.log(
      JSON.stringify(
        buildChunkMetadata(document, document.chunks[0], 0),
        null,
        2
      )
        .split('\n')
        .map((line) => `    ${line}`)
        .join('\n')
    );
    console.log('');
  }

  console.log('DRY RUN SELESAI — tidak ada panggilan ke OpenAI/Pinecone.');
  console.log('Jalankan `npm run ingest` (tanpa --dry-run) untuk embed & upsert.');
}

async function runRealIngest(documents, options) {
  if (!isPineconeConfigured()) {
    throw new Error(
      'PINECONE_API_KEY dan PINECONE_INDEX wajib diisi di .env untuk ingest.'
    );
  }

  if (!isOpenAIConfigured()) {
    throw new Error(
      'OPENAI_API_KEY wajib diisi untuk membuat embedding (index vektor dimension=1536).'
    );
  }

  const store = getVectorStore();
  const namespace = getPineconeNamespace();
  const totalChunks = documents.reduce(
    (sum, document) => sum + document.chunks.length,
    0
  );
  const failures = [];

  console.log('='.repeat(70));
  console.log('KEN KONVEKSI — INGEST KNOWLEDGE BASE KE PINECONE');
  console.log('='.repeat(70));
  console.log(`Folder          : ${options.dir}`);
  console.log(`Namespace       : ${namespace}`);
  console.log(`Embedding model : ${getEmbeddingModelId()}`);
  console.log(`Dokumen         : ${documents.length}`);
  console.log(`Total chunk     : ${totalChunks}`);
  console.log('');

  for (const document of documents) {
    try {
      const result = await store.upsertDocument({
        id: document.id,
        title: document.title,
        source: document.source,
        content: document.content,
        metadata: {
          category: document.category,
          tags: document.tags
        }
      });

      console.log(
        `OK   ${document.file} -> ${result.id} (${result.chunkCount} chunk)`
      );
    } catch (error) {
      failures.push({ file: document.file, message: error.message });
      console.error(`GAGAL ${document.file}: ${error.message}`);
    }
  }

  console.log('');

  if (failures.length > 0) {
    throw new Error(
      `${failures.length} dari ${documents.length} dokumen gagal di-ingest.`
    );
  }

  console.log(
    `SELESAI — ${documents.length} dokumen (${totalChunks} chunk) tersimpan di namespace "${namespace}".`
  );
}

async function main() {
  const options = parseArgs(process.argv.slice(2));

  if (options.help) {
    printHelp();
    return;
  }

  if (options.namespace) {
    process.env.PINECONE_NAMESPACE = options.namespace;
  }

  const files = listMarkdownFiles(options.dir);

  if (files.length === 0) {
    throw new Error(`Tidak ada file .md (selain README.md) di ${options.dir}`);
  }

  const documents = files.map(buildDocument);
  validateDocuments(documents);

  if (options.dryRun) {
    printDryRunReport(documents, options);
    return;
  }

  await runRealIngest(documents, options);
}

main().catch((error) => {
  console.error(`\n[INGEST GAGAL] ${error.message}`);
  process.exitCode = 1;
});
