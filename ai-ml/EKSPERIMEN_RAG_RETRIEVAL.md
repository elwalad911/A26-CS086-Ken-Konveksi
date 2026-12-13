# Laporan Eksperimen Perbandingan Konfigurasi RAG (OpenAI + Pinecone)

Dokumen ini merangkum eksperimen evaluasi dan perbandingan konfigurasi **Retrieval-Augmented Generation (RAG)** untuk AI Consultant Ken Konveksi menggunakan **Pinecone Vector Store** dan **model OpenAI (`gpt-4o-mini`)**. Eksperimen dijalankan menggunakan skrip [`backend/scripts/ragExperiment.js`](../backend/scripts/ragExperiment.js) pada set pertanyaan uji yang sama dengan metrik **Hit Rate@3** dan **Mean Reciprocal Rank (MRR)**.

---

## 1. Tujuan Eksperimen

1. Mengukur dampak variasi **ukuran chunk (_chunk size_)** dan **strategi _ingest/chunking_** pada index Pinecone produksi (`dicoding`) terhadap kualitas _retrieval_.
2. Mengukur dampak penambahan **reranking berbasis OpenAI (`gpt-4o-mini`)** terhadap peningkatan peringkat atas (**MRR@3**) dibandingkan _semantic search_ murni dari Pinecone.
3. Menentukan konfigurasi yang paling optimal dari sisi akurasi (**Hit Rate@3**, **MRR**) dan latensi untuk knowledge base Ken Konveksi.

---

## 2. Korpus Knowledge Base & Pipeline Ingest Pinecone

Eksperimen menggunakan 3 dokumen Markdown resmi di `backend/data/knowledge-base/` (selaras dengan [`backend/scripts/ingestKnowledgeBase.js`](../backend/scripts/ingestKnowledgeBase.js)):

| File Dokumen                          | `documentId`                       | Cakupan Topik                                                                               |
| ------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------- |
| `01-katalog-bahan-kain.md`            | `kb-katalog-bahan-kain`            | Jenis bahan kain, gramasi (gsm), karakteristik, rekomendasi per produk                      |
| `02-sablon-bordir-size-chart.md`      | `kb-sablon-bordir-size-chart`      | Opsi sablon (Plastisol, Rubber, DTF, Discharge), bordir komputer, size chart S–XXL          |
| `03-sop-pemesanan-harga-indikatif.md` | `kb-sop-pemesanan-harga-indikatif` | MOQ, diskon kuantitas, estimasi _lead time_, alur pemesanan, aturan harga indikatif, DP 50% |

### Tahap Ingest

1. **Pra-pemrosesan:** Normalisasi baris baru (`\r\n` $\rightarrow$ `\n`), penghapusan BOM, dan ekstraksi YAML _frontmatter_ (`id`, `title`, `source`).
2. **Mode Index Pinecone:** Index berjalan pada mode **`document-integrated`**, jadi operasi tulis dan baca menggunakan `index.documents.upsert(...)` dan `index.documents.search(...)`.

---

## 3. Metode Ingest / Chunking & Konfigurasi yang Diuji

### A. `C1` — Baseline Ingest (`chunk=800, overlap=120` + Pinecone)

- **Implementasi:** `chunkText(body, { maxChunkSize: 800, overlap: 120 })`.
- **Cara kerja:** Memecah teks maksimal 800 karakter dengan _overlap_ 120 karakter, serta memprioritaskan pemotongan di batas paragraf (`\n\n`) atau akhir kalimat jika berada setelah `40%` ukuran chunk.
- **Output:** **18 chunks**, rata-rata panjang **604 karakter**.

### B. `C2` — Small Chunk Ingest (`chunk=400, overlap=80` + Pinecone)

- **Implementasi:** `chunkText(body, { maxChunkSize: 400, overlap: 80 })`.
- **Cara kerja:** Pemecahan lebih kecil (maksimal 400 karakter, _overlap_ 80 karakter) untuk menguji apakah chunk yang lebih pendek memiliki hasil lebih bagus.
- **Output Ingest:** **34 chunks**, rata-rata panjang **339 karakter**.

### C. `C3` — Markdown Section-Aware Ingest (`max=600, overlap=80` + Pinecone)

- **Implementasi:** `chunkByMarkdownSections(body, { maxChunkSize: 600, overlap: 80 })`.
- **Cara kerja:** Memecah dokumen berdasarkan batas _heading_ Markdown (`#`, `##`, `###`), menyisipkan ulang konteks heading `##` pada sub-heading `###`, lalu memecah bagian yang melebihi 600 karakter dengan `chunkText`.
- **Output Ingest:** **27 chunks**, rata-rata panjang **360 karakter**.

### D. `C4` — Baseline + OpenAI Chat Rerank (`gpt-4o-mini`, `top-6` $\rightarrow$ `top-3`)

- **Implementasi:** Mengambil `topK = 6` kandidat dari _namespace_ `C1` (`exp-rag-c800`) di Pinecone, lalu melakukan _reranking_ menggunakan **OpenAI `gpt-4o-mini`** (`temperature: 0` via `generateText`) untuk mengurutkan ulang 6 kandidat chunk berdasarkan relevansi terhadap pertanyaan.
- **Output Ingest:** Menggunakan **18 chunks** yang sama dengan `C1`.

---

## 4. Set Pertanyaan Uji & Kriteria Relevansi

Evaluasi dilakukan pada **15 pertanyaan uji**:

- `Pertanyaan1`–`Pertanyaan5`: Katalog bahan kain (Cotton Bamboo, perbandingan Combed 30s vs 24s, Ripstop PDL, Taslan anti-angin, Cotton Fleece).
- `Pertanyaan6`–`Pertanyaan10`: Sablon, bordir, dan size chart (DTF full color, minimal order Plastisol & Discharge, bordir 3D timbul, size chart XL Kemeja PDH/PDL, size chart L Hoodie/Jaket).
- `Pertanyaan11`–`Pertanyaan15`: SOP pemesanan, MOQ, diskon & _lead time_ (MOQ almamater/wearpack/totebag, diskon & _lead time_ 100 pcs, DP 50% & metode bayar, status estimasi indikatif, urutan alur pemesanan).

Sebuah chunk dinilai **relevan** pada tingkat chunk (bukan sekadar dokumen) apabila berasal dari `documentId` yang tepat **dan** memuat seluruh fakta kunci (_requiredAnyGroups_) untuk menjawab pertanyaan tersebut.

---

## 5. Hasil Eksperimen

### Ringkasan

| Konfigurasi                                                          | Chunks | Avg Len (char) |         Hit Rate@3 |      MRR@3 |      MRR@6 | Waktu Total (ms) |
| -------------------------------------------------------------------- | -----: | -------------: | -----------------: | ---------: | ---------: | ---------------: |
| **C1: Baseline (`chunk=800, overlap=120`) + Pinecone**               |     18 |            604 | **15/15 (100.0%)** |     0.9333 |     0.9333 |            8,060 |
| **C2: Small Chunk (`chunk=400, overlap=80`) + Pinecone**             |     34 |            339 |      12/15 (80.0%) |     0.7222 |     0.7222 |           19,259 |
| **C3: Section Chunk (`max=600, overlap=80`) + Pinecone**             |     27 |            360 |      14/15 (93.3%) |     0.8333 |     0.8333 |        **6,951** |
| **C4: Baseline + Rerank (`gpt-4o-mini`, `top-6` $\rightarrow$ `3`)** |     18 |            604 | **15/15 (100.0%)** | **0.9667** | **0.9667** |           37,612 |

### Chunk Relevan Pertama per Pertanyaan

| ID             | Topik Singkat                       |   C1 |     C2 |     C3 |   C4 |
| -------------- | ----------------------------------- | ---: | -----: | -----: | ---: |
| `Pertanyaan1`  | Bahan kaos adem & antibakteri       | `#1` |   `#1` |   `#1` | `#1` |
| `Pertanyaan2`  | Perbandingan gsm Combed 30s vs 24s  | `#1` | `MISS` |   `#1` | `#1` |
| `Pertanyaan3`  | Kain anti-sobek PDL outdoor         | `#1` |   `#2` |   `#2` | `#2` |
| `Pertanyaan4`  | Bahan jaket tahan angin/air         | `#1` |   `#1` |   `#2` | `#1` |
| `Pertanyaan5`  | Bahan tebal & hangat hoodie         | `#2` |   `#1` |   `#1` | `#1` |
| `Pertanyaan6`  | Sablon foto full color gradasi      | `#1` |   `#1` |   `#1` | `#1` |
| `Pertanyaan7`  | Minimal order Plastisol & Discharge | `#2` | `MISS` | `MISS` | `#1` |
| `Pertanyaan8`  | Bordir komputer 3D timbul           | `#1` |   `#1` |   `#1` | `#1` |
| `Pertanyaan9`  | Size chart XL Kemeja PDH/PDL        | `#1` |   `#1` |   `#1` | `#1` |
| `Pertanyaan10` | Size chart L Hoodie & Jaket         | `#1` |   `#1` |   `#1` | `#1` |
| `Pertanyaan11` | MOQ almamater, wearpack, totebag    | `#1` |   `#1` |   `#1` | `#1` |
| `Pertanyaan12` | Diskon & lead time 100 pcs          | `#1` |   `#1` |   `#2` | `#1` |
| `Pertanyaan13` | DP & metode pembayaran              | `#1` |   `#1` |   `#1` | `#1` |
| `Pertanyaan14` | Status harga chatbot (indikatif)    | `#1` |   `#3` |   `#1` | `#1` |
| `Pertanyaan15` | Urutan alur pemesanan s.d. QC       | `#1` | `MISS` |   `#1` | `#1` |
