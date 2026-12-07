const crypto = require('node:crypto');
const { Pinecone } = require('@pinecone-database/pinecone');
const { loadAiSdk } = require('../ai/aiSdk');
const { getEmbeddingModel, isOpenAIConfigured } = require('../ai/openai');
const { chunkText } = require('./chunker');

const UPSERT_BATCH_SIZE = 50;
const FETCH_BATCH_SIZE = 100;
const DELETE_BATCH_SIZE = 100;
const MAX_LIST_PAGES = 20;

function isPineconeConfigured() {
  return Boolean(
    process.env.PINECONE_API_KEY?.trim() && process.env.PINECONE_INDEX?.trim()
  );
}

function getPineconeNamespace() {
  return process.env.PINECONE_NAMESPACE?.trim() || 'rag-docs';
}

function parseDocumentIdFromVectorId(vectorId) {
  const separatorIndex = vectorId.indexOf('::chunk-');
  if (separatorIndex > 0) {
    return vectorId.slice(0, separatorIndex);
  }
  return vectorId;
}

function chunkArray(items, size) {
  const batches = [];
  for (let i = 0; i < items.length; i += size) {
    batches.push(items.slice(i, i + size));
  }
  return batches;
}

function asString(value, fallback = '') {
  return typeof value === 'string' ? value : fallback;
}

function asNumber(value, fallback = 0) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

class PineconeVectorStore {
  constructor() {
    this.client = null;
    this.indexClient = null;
    this.indexModePromise = null;
  }

  getClientAndIndex() {
    const apiKey = process.env.PINECONE_API_KEY?.trim();
    const indexName = process.env.PINECONE_INDEX?.trim();
    const host = process.env.PINECONE_HOST?.trim() || undefined;
    const namespace = getPineconeNamespace();

    if (!apiKey || !indexName) {
      throw new Error(
        'PINECONE_API_KEY dan PINECONE_INDEX wajib diatur di .env.'
      );
    }

    if (!this.client) {
      this.client = new Pinecone({ apiKey });
    }

    if (!this.indexClient) {
      this.indexClient = this.client.index({
        name: indexName,
        host,
        namespace
      });
    }

    return { client: this.client, index: this.indexClient, indexName };
  }

  async resolveIndexMode() {
    if (this.indexModePromise) {
      return this.indexModePromise;
    }

    this.indexModePromise = (async () => {
      const { client, indexName } = this.getClientAndIndex();
      try {
        const description = await client.describeIndex(indexName);
        const fields = description.schema?.fields;

        if (!fields || Object.keys(fields).length === 0) {
          return { kind: 'vector' };
        }

        const fieldEntries = Object.entries(fields);
        const hasTitleField = 'title' in fields;

        for (const [fieldName, fieldDef] of fieldEntries) {
          if (fieldDef && typeof fieldDef === 'object' && 'type' in fieldDef) {
            if (
              fieldDef.type === 'string' &&
              'embed' in fieldDef &&
              fieldDef.embed
            ) {
              return {
                kind: 'document-integrated',
                embedField: fieldName,
                textField: fieldName,
                hasTitleField
              };
            }
            if (fieldDef.type === 'semantic_text') {
              return {
                kind: 'document-integrated',
                embedField: fieldName,
                textField: fieldName,
                hasTitleField
              };
            }
          }
        }

        for (const [fieldName, fieldDef] of fieldEntries) {
          if (
            fieldDef &&
            typeof fieldDef === 'object' &&
            'type' in fieldDef &&
            fieldDef.type === 'dense_vector'
          ) {
            const stringField = fieldEntries.find(
              ([name, def]) =>
                name !== 'title' &&
                def &&
                typeof def === 'object' &&
                'type' in def &&
                def.type === 'string'
            )?.[0];

            return {
              kind: 'document-dense',
              denseField: fieldName,
              textField: stringField || 'content',
              hasTitleField
            };
          }
        }

        const hasTypedSchema = fieldEntries.some(
          ([, def]) => def && typeof def === 'object' && 'type' in def
        );
        if (hasTypedSchema) {
          const preferredTextField =
            'chunk_text' in fields
              ? 'chunk_text'
              : 'content' in fields
                ? 'content'
                : fieldEntries[0][0];
          return {
            kind: 'document-integrated',
            embedField: preferredTextField,
            textField: preferredTextField,
            hasTitleField
          };
        }

        return { kind: 'vector' };
      } catch {
        this.indexModePromise = null;
        return { kind: 'vector' };
      }
    })();

    return this.indexModePromise;
  }

  async listRecordIds(prefix) {
    const { index } = this.getClientAndIndex();
    const mode = await this.resolveIndexMode();
    const ids = [];
    let paginationToken;

    for (let page = 0; page < MAX_LIST_PAGES; page++) {
      if (mode.kind === 'vector') {
        const res = await index.listPaginated({
          prefix,
          limit: 100,
          paginationToken
        });

        for (const vec of res.vectors ?? []) {
          if (vec.id) {
            ids.push(vec.id);
          }
        }

        paginationToken = res.pagination?.next;
      } else {
        const res = await index.documents.list({
          prefix,
          limit: 100,
          paginationToken
        });

        for (const doc of res.documents ?? []) {
          if (doc._id) {
            ids.push(doc._id);
          }
        }

        paginationToken = res.pagination?.next;
      }

      if (!paginationToken) {
        break;
      }
    }

    return ids;
  }

  async listDocuments() {
    const { index } = this.getClientAndIndex();
    const mode = await this.resolveIndexMode();
    const recordIds = await this.listRecordIds();

    if (recordIds.length === 0) {
      return [];
    }

    const docChunkCounts = new Map();
    const representativeIds = new Map();

    for (const id of recordIds) {
      const docId = parseDocumentIdFromVectorId(id);
      docChunkCounts.set(docId, (docChunkCounts.get(docId) ?? 0) + 1);

      const currentRep = representativeIds.get(docId);
      if (!currentRep || id.endsWith('::chunk-0')) {
        representativeIds.set(docId, id);
      }
    }

    const idsToFetch = Array.from(representativeIds.values());
    const documents = [];

    for (const batch of chunkArray(idsToFetch, FETCH_BATCH_SIZE)) {
      if (mode.kind === 'vector') {
        const fetched = await index.fetch({ ids: batch });
        for (const [recordId, record] of Object.entries(
          fetched.records ?? {}
        )) {
          const meta = record?.metadata;
          const docId =
            meta?.documentId || parseDocumentIdFromVectorId(recordId);
          documents.push({
            id: docId,
            title: meta?.documentTitle || docId,
            source: meta?.source || 'pinecone://record',
            content: meta?.content || '',
            createdAt: meta?.createdAt || new Date(0).toISOString(),
            chunkCount: meta?.chunkCount ?? docChunkCounts.get(docId) ?? 1,
            embedded: true
          });
        }
      } else {
        const fetched = await index.documents.fetch({ ids: batch });
        for (const [recordId, record] of Object.entries(
          fetched.documents ?? {}
        )) {
          const docId =
            asString(record.documentId) ||
            parseDocumentIdFromVectorId(recordId);
          const content =
            asString(record[mode.textField]) ||
            asString(record.content) ||
            asString(record.chunk_text) ||
            asString(record.text);

          documents.push({
            id: docId,
            title:
              asString(record.documentTitle) || asString(record.title) || docId,
            source: asString(record.source, 'pinecone://document'),
            content,
            createdAt: asString(record.createdAt, new Date(0).toISOString()),
            chunkCount: asNumber(
              record.chunkCount,
              docChunkCounts.get(docId) ?? 1
            ),
            embedded: true
          });
        }
      }
    }

    return documents.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async upsertDocument(input) {
    const { index } = this.getClientAndIndex();
    const mode = await this.resolveIndexMode();
    const id = input.id?.trim() || crypto.randomUUID();
    const parts = chunkText(input.content);

    if (parts.length === 0) {
      throw new Error('Konten dokumen tidak boleh kosong.');
    }

    const needsClientEmbeddings = mode.kind !== 'document-integrated';
    let embeddings = [];

    if (needsClientEmbeddings) {
      if (!isOpenAIConfigured()) {
        throw new Error(
          'OPENAI_API_KEY belum dikonfigurasi. Tambahkan OPENAI_API_KEY di .env untuk membuat embedding RAG.'
        );
      }

      const { embedMany } = await loadAiSdk();
      const embeddedResult = await embedMany({
        model: await getEmbeddingModel(),
        values: parts
      });
      embeddings = embeddedResult.embeddings;
    }

    if (input.id?.trim()) {
      await this.deleteDocument(id);
    }

    const createdAt = new Date().toISOString();
    const title = input.title.trim();
    const source = input.source.trim() || `doc://${id}`;
    const extraMetadata =
      input.metadata && typeof input.metadata === 'object' ? input.metadata : {};

    if (mode.kind === 'vector') {
      const records = parts.map((content, chunkIndex) => ({
        id: `${id}::chunk-${chunkIndex}`,
        values: embeddings[chunkIndex],
        metadata: {
          ...extraMetadata,
          documentId: id,
          documentTitle: title,
          source,
          chunkIndex,
          chunkCount: parts.length,
          content,
          createdAt
        }
      }));

      for (const batch of chunkArray(records, UPSERT_BATCH_SIZE)) {
        await index.upsert({ records: batch });
      }
    } else {
      const documents = parts.map((content, chunkIndex) => {
        // Index dokumen memakai skema field tetap, jadi metadata tambahan
        // (mis. category/tags) hanya disertakan pada index vektor.
        const doc = {
          _id: `${id}::chunk-${chunkIndex}`,
          documentId: id,
          documentTitle: title,
          source,
          chunkIndex,
          chunkCount: parts.length,
          createdAt,
          [mode.textField]: content
        };

        if (mode.hasTitleField) {
          doc.title = title;
        }
        if (mode.textField !== 'content') {
          doc.content = content;
        }
        if (mode.kind === 'document-dense') {
          doc[mode.denseField] = embeddings[chunkIndex];
        }

        return doc;
      });

      for (const batch of chunkArray(documents, UPSERT_BATCH_SIZE)) {
        await index.documents.upsert({ documents: batch });
      }
    }

    return {
      id,
      title,
      source,
      content: input.content.trim(),
      createdAt,
      chunkCount: parts.length,
      embedded: true
    };
  }

  async deleteDocument(documentId) {
    const { index } = this.getClientAndIndex();
    const mode = await this.resolveIndexMode();
    const prefix = `${documentId}::chunk-`;
    const matchingIds = await this.listRecordIds(prefix);

    if (matchingIds.length === 0) {
      return false;
    }

    for (const batch of chunkArray(matchingIds, DELETE_BATCH_SIZE)) {
      if (mode.kind === 'vector') {
        await index.deleteMany({ ids: batch });
      } else {
        await index.documents.delete({ ids: batch });
      }
    }

    return true;
  }

  async search(query, topK = 4) {
    const { index } = this.getClientAndIndex();
    const mode = await this.resolveIndexMode();

    if (mode.kind === 'vector') {
      if (!isOpenAIConfigured()) {
        throw new Error(
          'OPENAI_API_KEY belum dikonfigurasi. Tambahkan OPENAI_API_KEY di .env untuk mencari di Pinecone.'
        );
      }

      const { embed } = await loadAiSdk();
      const { embedding: queryEmbedding } = await embed({
        model: await getEmbeddingModel(),
        value: query
      });

      const response = await index.query({
        vector: queryEmbedding,
        topK,
        includeMetadata: true
      });

      return (response.matches ?? []).map((match) => {
        const meta = match.metadata;
        const docId = meta?.documentId || parseDocumentIdFromVectorId(match.id);

        return {
          chunk: {
            id: match.id,
            documentId: docId,
            documentTitle: meta?.documentTitle || docId,
            source: meta?.source || 'pinecone://record',
            chunkIndex: meta?.chunkIndex ?? 0,
            content: meta?.content || ''
          },
          score: match.score ?? 0
        };
      });
    }

    if (mode.kind === 'document-dense') {
      if (!isOpenAIConfigured()) {
        throw new Error(
          'OPENAI_API_KEY belum dikonfigurasi. Tambahkan OPENAI_API_KEY di .env untuk mencari di Pinecone.'
        );
      }

      const { embed } = await loadAiSdk();
      const { embedding: queryEmbedding } = await embed({
        model: await getEmbeddingModel(),
        value: query
      });

      const response = await index.documents.search({
        scoreBy: [
          {
            type: 'dense_vector',
            field: mode.denseField,
            values: queryEmbedding
          }
        ],
        topK,
        includeFields: ['*']
      });

      return (response.matches ?? []).map((match) => {
        const docId =
          asString(match.documentId) || parseDocumentIdFromVectorId(match._id);
        const content =
          asString(match[mode.textField]) ||
          asString(match.content) ||
          asString(match.chunk_text) ||
          asString(match.text);

        return {
          chunk: {
            id: match._id,
            documentId: docId,
            documentTitle:
              asString(match.documentTitle) || asString(match.title) || docId,
            source: asString(match.source, 'pinecone://document'),
            chunkIndex: asNumber(match.chunkIndex, 0),
            content
          },
          score: match._score ?? 0
        };
      });
    }

    const response = await index.documents.search({
      scoreBy: [
        {
          type: 'embed',
          field: mode.embedField,
          query
        }
      ],
      topK,
      includeFields: ['*']
    });

    return (response.matches ?? []).map((match) => {
      const docId =
        asString(match.documentId) || parseDocumentIdFromVectorId(match._id);
      const content =
        asString(match[mode.textField]) ||
        asString(match.content) ||
        asString(match.chunk_text) ||
        asString(match.text);

      return {
        chunk: {
          id: match._id,
          documentId: docId,
          documentTitle:
            asString(match.documentTitle) || asString(match.title) || docId,
          source: asString(match.source, 'pinecone://document'),
          chunkIndex: asNumber(match.chunkIndex, 0),
          content
        },
        score: match._score ?? 0
      };
    });
  }
}

module.exports = {
  PineconeVectorStore,
  isPineconeConfigured,
  getPineconeNamespace
};
