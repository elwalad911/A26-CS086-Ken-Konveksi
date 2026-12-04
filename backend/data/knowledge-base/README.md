# Knowledge Base Ken Konveksi

Folder ini berisi dokumen Markdown yang di-ingest ke Pinecone untuk kebutuhan RAG chatbot.

## Struktur dokumen

Setiap file `.md` (kecuali `README.md`) akan dibaca oleh `scripts/ingestKnowledgeBase.js`.

Frontmatter opsional:

```yaml
---
id: kb-contoh
title: Judul Dokumen
source: kb://ken-konveksi/contoh
category: kategori
tags: tag1, tag2
---
```

Jika frontmatter tidak ada:

- `id` = `kb-<nama-file>`
- `title` = heading H1 pertama
- `source` = `kb://ken-konveksi/<nama-file>`

## Menjalankan ingest

```bash
npm run ingest -- --dry-run   # validasi file + chunking + metadata (tanpa API)
npm run ingest                # embed & kirim ke Pinecone (butuh API key)
```

Namespace mengikuti `PINECONE_NAMESPACE` (default `rag-docs`), sama dengan konfigurasi health check.

## Aturan konten

- Selaras dengan katalog kanonik `backend/src/data/catalog.js` dan aturan bisnis Ken Konveksi.
- Jangan mencantumkan data pribadi pelanggan atau API key.
- Gunakan bahasa Indonesia yang ramah, ringkas, dan jelas.
- Harga selalu disebut sebagai estimasi indikatif, bukan penawaran final.
