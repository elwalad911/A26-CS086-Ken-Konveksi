const {
  getPineconeNamespace,
  isPineconeConfigured,
  PineconeVectorStore
} = require('./pineconeVectorStore');

let pineconeStoreInstance = null;

function getActiveVectorProvider() {
  return 'pinecone';
}

function getVectorStore() {
  if (!pineconeStoreInstance) {
    pineconeStoreInstance = new PineconeVectorStore();
  }
  return pineconeStoreInstance;
}

module.exports = {
  getActiveVectorProvider,
  getVectorStore,
  getPineconeNamespace,
  isPineconeConfigured,
  PineconeVectorStore
};
