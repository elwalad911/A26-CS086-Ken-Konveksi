const { createOpenAI, openai: defaultOpenAI } = require('@ai-sdk/openai');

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

function getProvider() {
  const apiKey = getOpenAIApiKey();
  if (apiKey && !process.env.OPENAI_API_KEY?.trim()) {
    return createOpenAI({ apiKey });
  }
  return defaultOpenAI;
}

function getChatModel() {
  return getProvider()(getChatModelId());
}

function getEmbeddingModel() {
  return getProvider().embedding(getEmbeddingModelId());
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
