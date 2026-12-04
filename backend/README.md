# KEN KONVEKSI — Backend API

Backend Express untuk katalog konveksi, simulasi estimasi pesanan, dan AI Consultant berbasis RAG (OpenAI + Pinecone). Backend ini dipakai oleh frontend React/Vite.

- Base path API: `/api/v1`
- Dokumentasi interaktif: `GET /api/docs`
- Spesifikasi OpenAPI 3.0: `GET /api/docs.json`
- Health check (liveness): `GET /api/v1/health`
- Readiness check (database): `GET /api/v1/health/ready`

---

## 1. Prasyarat

- Node.js 22+ (LTS)
- npm 10+
- (Opsional) PostgreSQL 14+ untuk mode database persisten
- (Opsional) OpenAI API key untuk AI Consultant
- (Opsional) Pinecone index untuk RAG

Backend tetap bisa berjalan **tanpa OpenAI, Pinecone, maupun PostgreSQL**. Katalog memakai katalog kanonik `src/data/catalog.js` dan chat memakai graceful fallback.

---

## 2. Setup Cepat

```bash
cd backend
npm install
cp .env.example .env
```

Isi minimal `PORT` dan `FRONTEND_URL` di `.env`. Untuk mengaktifkan AI, isi `OPENAI_API_KEY`, `PINECONE_API_KEY`, dan `PINECONE_INDEX`.

Jalankan server:

```bash
npm run dev     # nodemon
npm start       # production
```

Cek kesehatan server:

```bash
curl http://localhost:5000/api/v1/health
```

Buka dokumentasi API di browser:

```text
http://localhost:5000/api/docs
```

---

## 3. Environment Variables

| Variable | Wajib | Default | Keterangan |
| --- | --- | --- | --- |
| `PORT` | Tidak | `5000` | Port HTTP server. |
| `NODE_ENV` | Tidak | `development` | `production` saat deploy. |
| `FRONTEND_URL` | Tidak | `http://localhost:5173` | Origin frontend yang diizinkan. Bisa lebih dari satu, pisahkan dengan koma. Backend selalu menambahkan `localhost:5173/4173` dan `127.0.0.1` untuk dev. |
| `OPENAI_API_KEY` | Untuk AI | — | API key OpenAI. |
| `AI_API_KEY` | Tidak | — | Alias bila `OPENAI_API_KEY` kosong. |
| `OPENAI_CHAT_MODEL` | Tidak | `gpt-4o-mini` | Model chat. |
| `OPENAI_EMBEDDING_MODEL` | Tidak | `text-embedding-3-small` | Model embedding RAG. |
| `PINECONE_API_KEY` | Untuk RAG | — | API key Pinecone. |
| `PINECONE_INDEX` | Untuk RAG | — | Nama index (dimension 1536, metric cosine). |
| `PINECONE_NAMESPACE` | Tidak | `rag-docs` | Namespace vektor. Harus sama dengan namespace hasil ingest. |
| `KONVEKSI_NAME` | Tidak | `Ken Konveksi` | Nama bisnis pada prompt/tool. |
| `KONVEKSI_CITY` | Tidak | `Bandung & Jabodetabek` | Wilayah layanan. |
| `OWNER_WHATSAPP_NUMBER` | Tidak | `6281338220515` | Nomor WhatsApp Owner untuk link pesanan. |
| `KONVEKSI_WHATSAPP_NUMBER` | Tidak | `6281338220515` | Nomor WhatsApp bisnis pada AI tools. |
| `DATABASE_URL` | Tidak | — | Connection string PostgreSQL. Kosong = fallback JSON. |
| `DATABASE_SSL` | Tidak | `false` | `true`/`require` untuk Neon/Supabase. `?sslmode=require` juga otomatis mengaktifkan SSL. |
| `DATABASE_POOL_MAX` | Tidak | `5` | Maksimum koneksi pool. |
| `DATABASE_CONNECT_TIMEOUT_MS` | Tidak | `5000` | Timeout koneksi database. |
| `CHAT_HISTORY_FILE` | Tidak | `src/data/chat_history.json` | Lokasi file fallback chat history. |

> Jangan commit file `.env`. Gunakan `.env.example` sebagai referensi.

---

## 4. Endpoint

| Method | Path | Keterangan |
| --- | --- | --- |
| `GET` | `/api/v1/health` | Liveness ringan: status server, versi, uptime, dan status konfigurasi layanan. |
| `GET` | `/api/v1/health/ready` | Readiness: cek koneksi database (`SELECT 1`, timeout 2 detik). `503` bila gagal. |
| `GET` | `/api/v1/products` | Daftar produk dari katalog kanonik. Filter `?category=` case-insensitive (kategori, slug, atau alias). |
| `GET` | `/api/v1/products/:slug` | Detail produk. `404` bila slug tidak ada. |
| `GET` | `/api/v1/fabrics` | Daftar bahan kain dan `price_modifier`. |
| `POST` | `/api/v1/orders/estimate` | Estimasi harga + rincian `quote` + pesan & URL WhatsApp. |
| `POST` | `/api/v1/chat` | AI Consultant: JSON atau streaming SSE. |
| `GET` | `/api/docs` | Swagger UI interaktif. |
| `GET` | `/api/docs.json` | Dokumen OpenAPI 3.0 mentah. |

Semua detail request/response, contoh body, dan kode error (`200/400/404/500`) tersedia di `/api/docs`.

### Contoh estimasi pesanan

```bash
curl -X POST http://localhost:5000/api/v1/orders/estimate \
  -H "Content-Type: application/json" \
  -d '{
    "customer_name": "Budi Santoso",
    "organization_name": "Komunitas Sepeda Bali",
    "product_slug": "kemeja-pdl",
    "fabric_code": "american-drill",
    "quantity": 24,
    "notes": "Bordir logo di dada kiri."
  }'
```

### Contoh chat (JSON)

```bash
curl -X POST http://localhost:5000/api/v1/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Rekomendasi bahan kemeja PDL outdoor?",
    "session_id": "session-demo-001",
    "stream": false
  }'
```

Mode response chat ditentukan dengan prioritas: `stream` di body → query `?stream=true|false` → default streaming bila `messages` dikirim.

---

## 5. AI Consultant & RAG

### Knowledge base

Dokumen sumber berada di `data/knowledge-base/` (Markdown). Ingest akan memotong dokumen menjadi chunk, membuat embedding, lalu menyimpannya ke Pinecone.

```bash
npm run ingest -- --dry-run   # pratinjau tanpa memanggil OpenAI/Pinecone
npm run ingest                # ingest sungguhan
```

`--dry-run` menampilkan jumlah dokumen dan chunk tanpa membutuhkan API key. Ingest sungguhan membutuhkan `OPENAI_API_KEY`, `PINECONE_API_KEY`, dan `PINECONE_INDEX`.

Namespace default adalah `rag-docs` dan dapat diubah lewat `PINECONE_NAMESPACE`. Nilai ini juga dilaporkan oleh endpoint health.

### Perilaku tanpa API key

- Mode JSON: `POST /api/v1/chat` mengembalikan `200` dengan `is_fallback: true` dan `sources: ["static_fallback"]`.
- Mode streaming: mengembalikan `500` dengan pesan bahwa `OPENAI_API_KEY` belum dikonfigurasi.
- Endpoint katalog dan estimasi tetap berfungsi normal.

---

## 6. Database (Opsional)

Backend mendukung PostgreSQL dengan **graceful fallback** ke katalog kanonik & JSON lokal.

- `DATABASE_URL` kosong atau koneksi gagal → katalog memakai `src/data/catalog.js` (single source of truth).
- Chat history → PostgreSQL `chat_history` bila tersedia, atau `src/data/chat_history.json`.
- Kegagalan penyimpanan chat tidak pernah memutus response chatbot.

### Inisialisasi schema & seed

```bash
# isi DATABASE_URL di .env terlebih dahulu
npm run db:init
```

Perintah ini membuat tabel (`products`, `fabrics`, `pricing_tiers`, `chat_history`), index, lalu melakukan upsert data katalog dari `src/data/catalog.js`. Aman dijalankan berulang.

Schema manual tersedia di `db/schema.sql`.

### Chat history

Setiap turn chat yang berhasil disimpan dengan field:

```json
{
  "session_id": "session-demo-001",
  "user_message": "Rekomendasi bahan kemeja PDL?",
  "assistant_reply": "Untuk kemeja PDL outdoor, saya sarankan American Drill...",
  "sources_used": ["kb://ken-konveksi/katalog-bahan-kain"],
  "timestamp": "2026-12-04T13:03:56.623Z"
}
```

`session_id` dapat dikirim di body. Bila kosong, server memakai `id`/`messageId`/header `x-session-id`, atau membuat UUID.

File `chat_history.json` di-ignore oleh Git karena dapat berisi data pelanggan.

---

## 7. Testing

```bash
npm test
```

Test berjalan dengan `NODE_ENV=test`. Persistensi chat dilewati secara default saat test; test persistensi memakai file sementara eksplisit agar tidak mengotori data lokal.

Cakupan saat ini: guardrail, memory, AI tools, agent runner, endpoint chat, dokumentasi OpenAPI, parity route vs OpenAPI, fallback katalog, filter kategori, parity harga endpoint vs AI tool (24/50/100 pcs), readiness database, CORS, rate limit, dan persistensi chat history.

---

## 8. Deployment

### Render

Blueprint tersedia di `../render.yaml`:

- Root directory: `backend`
- Build: `npm ci`
- Start: `npm start`
- Node: `22` (via `NODE_VERSION`)
- Health check: `/api/v1/health/ready`

Isi environment variable sensitif (`FRONTEND_URL`, `OPENAI_API_KEY`, `PINECONE_*`, `DATABASE_URL`) melalui dashboard Render.

### Docker

```bash
docker build -t ken-konveksi-backend .
docker run -p 5000:5000 --env-file .env ken-konveksi-backend
```

Image memakai `node:22-alpine`, hanya dependensi produksi (`npm ci --omit=dev`), berjalan sebagai user non-root (`node`), dan memiliki `HEALTHCHECK` ke `/api/v1/health`.

---

## 9. Troubleshooting

| Gejala | Penyebab & solusi |
| --- | --- |
| `OPENAI_API_KEY belum dikonfigurasi` | Isi `OPENAI_API_KEY` di `.env`, atau gunakan mode JSON untuk fallback. |
| Ingest gagal preflight | Pastikan `OPENAI_API_KEY`, `PINECONE_API_KEY`, dan `PINECONE_INDEX` terisi. |
| CORS ditolak | Tambahkan origin frontend ke `FRONTEND_URL` (pisahkan koma). |
| Data katalog tidak berubah | Tanpa `DATABASE_URL`, data dibaca dari `src/data/catalog.js`. Dengan DB, jalankan `npm run db:init` setelah mengubah katalog kanonik. |
| Chat history tidak tersimpan | Pastikan folder dapat ditulis, atau isi `DATABASE_URL`. Cek log `[CHAT HISTORY]`. |

---

## 10. Struktur Singkat

```text
backend/
├── data/knowledge-base/          # Dokumen sumber RAG (Markdown)
├── db/schema.sql                 # Schema PostgreSQL
├── scripts/
│   ├── ingestKnowledgeBase.js    # CLI ingest RAG
│   └── initDatabase.js           # Schema + seed PostgreSQL
├── src/
│   ├── app.js                    # Entry Express, Helmet, CORS, compression, rate limit, docs
│   ├── config/cors.js            # Resolusi origin CORS yang aman
│   ├── controllers/              # health, product, order, chat
│   ├── docs/                     # openapi.json + Swagger UI
│   ├── middleware/rateLimit.js   # Global & chat rate limiter
│   ├── routes/apiRoutes.js       # Route /api/v1
│   ├── services/
│   │   ├── ai/                   # Agent, tools, guardrail, memory
│   │   ├── database/             # PostgreSQL + repository + fallback
│   │   ├── konveksi/             # catalog helper + pricingService (single source)
│   │   └── rag/                  # Chunking, embedding, Pinecone
│   ├── validators/               # Skema Joi
│   └── data/catalog.js           # SUMBER DATA KATALOG KANONIK
└── tests/                        # Jest test suite
```
