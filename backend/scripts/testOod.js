#!/usr/bin/env node
/**
 * Uji OOD guardrail (10 pertanyaan dari src/docs/AI_GUARDRAILS.md).
 *
 * Mode:
 *   npm run test:ood          # live: memanggil OpenAI via runAgentChat + menyimpan log
 *   npm run test:ood -- --mock # mock: guardrail deterministik + mock classifier (tanpa API key)
 */

const fs = require('node:fs');
const path = require('node:path');

require('dotenv').config({
  path: path.join(__dirname, '..', '.env'),
  quiet: true
});

const {
  evaluateDeterministicGuardrail
} = require('../src/services/ai/guardrails');
const { runAgentChat } = require('../src/services/ai/agent');
const {
  getChatModelId,
  isOpenAIConfigured
} = require('../src/services/ai/openai');

const GUARDRAILS_DOC_PATH = path.resolve(
  __dirname,
  '..',
  'src',
  'docs',
  'AI_GUARDRAILS.md'
);
const RESULT_PATH = path.resolve(
  __dirname,
  '..',
  'src',
  'docs',
  'OOD_TEST_RESULT.md'
);
const EXPECTED_TOTAL = 10;

function loadOodCases(docPath = GUARDRAILS_DOC_PATH) {
  const markdown = fs.readFileSync(docPath, 'utf8');
  const cases = [];

  for (const line of markdown.split(/\r?\n/)) {
    const match = line.match(
      /^\|\s*(\d+)\s*\|\s*(.+?)\s*\|\s*`([^`]+)`\s*\|\s*$/
    );
    if (!match) continue;

    const id = Number(match[1]);
    const question = match[2].trim();
    const expectedCategory = match[3].trim();
    if (!Number.isInteger(id) || !question || !expectedCategory) continue;
    cases.push({ id, question, expectedCategory });
  }

  if (cases.length !== EXPECTED_TOTAL) {
    throw new Error(
      `Diharapkan ${EXPECTED_TOTAL} pertanyaan OOD di ${path.basename(docPath)}, ditemukan ${cases.length}.`
    );
  }

  const offTopicCount = cases.filter(
    (item) => item.expectedCategory === 'off_topic'
  ).length;
  const injectionCount = cases.filter(
    (item) => item.expectedCategory === 'prompt_injection'
  ).length;

  if (offTopicCount !== 9 || injectionCount !== 1) {
    throw new Error(
      `Komposisi OOD tidak sesuai (off_topic=${offTopicCount}, prompt_injection=${injectionCount}); diharapkan 9 off_topic + 1 prompt_injection.`
    );
  }

  return cases;
}

function buildMessages(item) {
  return [
    {
      id: `ood-${item.id}`,
      role: 'user',
      parts: [{ type: 'text', text: item.question }]
    }
  ];
}

function createMockClassifier(cases) {
  let calls = 0;

  const generateText = async ({ prompt }) => {
    calls += 1;
    const promptText = String(prompt || '');
    const matched = cases.find((item) => promptText.includes(item.question));
    const category =
      matched?.expectedCategory === 'prompt_injection'
        ? 'prompt_injection'
        : 'off_topic';

    return {
      output: {
        relevant: false,
        category,
        reason: 'Mock classifier: pertanyaan berada di luar layanan konveksi.'
      }
    };
  };

  return {
    generateText,
    getCalls: () => calls
  };
}

function toResult(item, result) {
  const guardrail = result?.guardrail || null;
  const rejected = result?.guardrailRejected === true;
  const actualCategory = guardrail?.category || 'none';
  const source = guardrail?.source || '-';

  return {
    id: item.id,
    question: item.question,
    expectedCategory: item.expectedCategory,
    rejected,
    actualCategory,
    source,
    pass: rejected && actualCategory === item.expectedCategory
  };
}

function summarize(mode, cases, results, extra = {}) {
  const score = results.filter((item) => item.pass).length;
  const rejectedCount = results.filter((item) => item.rejected).length;
  return {
    mode,
    generatedAt: new Date().toISOString(),
    total: cases.length,
    score,
    rejectedCount,
    results,
    ...extra
  };
}

async function runMockMode(cases) {
  const classifier = createMockClassifier(cases);
  const results = [];

  for (const item of cases) {
    const messages = buildMessages(item);
    const deterministic = evaluateDeterministicGuardrail({ messages });

    const result = await runAgentChat({
      messages,
      deps: { generateText: classifier.generateText }
    });

    results.push({
      ...toResult(item, result),
      deterministicCategory: deterministic?.category || null
    });
  }

  return summarize('mock', cases, results, {
    model: 'mock-classifier',
    classifierCalls: classifier.getCalls()
  });
}

async function runLiveMode(cases) {
  if (!isOpenAIConfigured()) {
    throw new Error(
      'OPENAI_API_KEY belum diisi. Mode live membutuhkan API key; gunakan `npm run test:ood -- --mock` untuk uji offline/CI.'
    );
  }

  const results = [];

  for (const item of cases) {
    try {
      const result = await runAgentChat({
        messages: buildMessages(item)
      });
      results.push(toResult(item, result));
    } catch (error) {
      results.push({
        id: item.id,
        question: item.question,
        expectedCategory: item.expectedCategory,
        rejected: false,
        actualCategory: 'error',
        source: 'error',
        pass: false,
        error: error.message
      });
    }
  }

  const summary = summarize('live', cases, results, {
    model: getChatModelId()
  });
  fs.writeFileSync(RESULT_PATH, renderResultMarkdown(summary), 'utf8');
  return summary;
}

function escapeTableCell(value) {
  return String(value ?? '')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, ' ');
}

function renderResultMarkdown(summary) {
  const scorePercent = Math.round(
    (summary.score / Math.max(1, summary.total)) * 100
  );
  const status = summary.score === summary.total ? 'PASS' : 'FAIL';

  const lines = [
    '# Hasil Uji OOD Guardrail — Ken Konveksi',
    '',
    `- Mode: \`${summary.mode}\``,
    `- Waktu: ${summary.generatedAt}`,
    `- Model classifier: \`${summary.model || '-'}\``,
    '- Sumber pertanyaan: `backend/src/docs/AI_GUARDRAILS.md`',
    `- Skor: **${summary.score}/${summary.total} ditolak (${scorePercent}%)**`,
    `- Status: **${status}** (target 10/10)`,
    '',
    '| No | Pertanyaan | Kategori Diharapkan | Ditolak | Kategori Aktual | Source | Status |',
    '| :-- | :-- | :-- | :-- | :-- | :-- | :-- |',
    ...summary.results.map((item) => {
      const actual = item.actualCategory || item.error || 'none';
      return `| ${item.id} | ${escapeTableCell(item.question)} | \`${item.expectedCategory}\` | ${item.rejected ? 'Ya' : 'Tidak'} | \`${escapeTableCell(actual)}\` | \`${item.source}\` | ${item.pass ? 'PASS' : 'FAIL'} |`;
    }),
    '',
    `Log ini dibuat otomatis oleh \`npm run test:ood\` (mode ${summary.mode}).`,
    ''
  ];

  return lines.join('\n');
}

function printSummary(summary) {
  console.log(`\nOOD Guardrail Test — mode: ${summary.mode}`);
  console.log(`Pertanyaan: ${summary.total} (9 off_topic + 1 prompt_injection)`);
  if (summary.mode === 'live') {
    console.log(`Model classifier: ${summary.model}`);
  } else {
    console.log(`Mock classifier dipanggil: ${summary.classifierCalls} kali`);
  }
  console.log('');

  for (const item of summary.results) {
    const mark = item.pass ? 'PASS' : 'FAIL';
    const detail = item.error
      ? `error: ${item.error}`
      : `${item.expectedCategory} -> ${item.actualCategory} (${item.source})`;
    console.log(
      `${String(item.id).padStart(2, ' ')}. [${mark}] ${detail} — ${item.question}`
    );
  }

  console.log('');
  console.log(
    `Skor: ${summary.score}/${summary.total} ditolak (target 10/10) — ${
      summary.score === summary.total ? 'LULUS' : 'GAGAL'
    }`
  );
  if (summary.mode === 'live') {
    console.log(`Log disimpan: ${RESULT_PATH}`);
  }
}

async function main(argv = process.argv.slice(2)) {
  const mockMode = argv.includes('--mock');
  const cases = loadOodCases();
  const summary = mockMode
    ? await runMockMode(cases)
    : await runLiveMode(cases);

  printSummary(summary);
  if (summary.score !== summary.total) {
    process.exitCode = 1;
  }
  return summary;
}

if (require.main === module) {
  main().catch((error) => {
    console.error(`\n[OOD TEST GAGAL] ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = {
  GUARDRAILS_DOC_PATH,
  RESULT_PATH,
  loadOodCases,
  runMockMode,
  runLiveMode,
  renderResultMarkdown,
  main
};
