let openaiSdkPromise = null;

function loadOpenAISdk() {
  if (!openaiSdkPromise) {
    openaiSdkPromise = import('@ai-sdk/openai');
  }
  return openaiSdkPromise;
}

const CHAT_MODEL_ID = 'gpt-4o-mini';
const DEFAULT_EMBEDDING_MODEL_ID = 'text-embedding-3-small';

function getOpenAIApiKey() {
  return (process.env.OPENAI_API_KEY || process.env.AI_API_KEY || '').trim();
}

function isOpenAIConfigured() {
  return Boolean(getOpenAIApiKey());
}

function getChatModelId() {
  return process.env.OPENAI_CHAT_MODEL?.trim() || CHAT_MODEL_ID;
}

function getEmbeddingModelId() {
  return process.env.OPENAI_EMBEDDING_MODEL?.trim() || DEFAULT_EMBEDDING_MODEL_ID;
}

async function getProvider() {
  const { createOpenAI, openai: defaultOpenAI } = await loadOpenAISdk();
  const apiKey = getOpenAIApiKey();
  if (apiKey && !process.env.OPENAI_API_KEY?.trim()) {
    return createOpenAI({ apiKey });
  }
  return defaultOpenAI;
}

async function getChatModel() {
  const provider = await getProvider();
  return provider(getChatModelId());
}

async function getEmbeddingModel() {
  const provider = await getProvider();
  return provider.embedding(getEmbeddingModelId());
}

module.exports = {
  CHAT_MODEL_ID,
  getOpenAIApiKey,
  isOpenAIConfigured,
  getChatModelId,
  getEmbeddingModelId,
  getChatModel,
  getEmbeddingModel
};
