# KEN KONVEKSI — Backend API

Backend Express 5 untuk katalog konveksi, simulasi estimasi pesanan, autentikasi Admin Panel, dan AI Consultant berbasis RAG (OpenAI + Pinecone). Backend ini dipakai oleh website publik (`frontend/`) dan Admin Panel (`admin/`).

- Base path API: `/api/v1`
- Dokumentasi interaktif: `GET /api/docs`
- Spesifikasi OpenAPI 3.0: `GET /api/docs.json`
- Health check (liveness): `GET /api/v1/health`
- Readiness check (database): `GET /api/v1/health/ready`
- Runtime: Node.js **22+** (`package.json`), disarankan **24** sesuai `.nvmrc`

Backend tetap dapat berjalan **tanpa OpenAI, Pinecone, maupun PostgreSQL**:

- Katalog memakai katalog kanonik `src/data/catalog.js`.
- Chat memakai guardrail deterministik + fallback aman `200`.
- Autentikasi admin membutuhkan PostgreSQL dan `AUTH_SECRET` (mode produksi).

---

## 1. Setup Cepat

```bash
cd backend
npm ci
cp .env.example .env
```

Windows PowerShell:

```powershell
cd backend
npm ci
Copy-Item .env.example .env
```

Isi minimal `PORT` dan `FRONTEND_URL` di `.env`. Untuk AI live, isi `OPENAI_API_KEY`, `PINECONE_API_KEY`, dan `PINECONE_INDEX`. Untuk Admin Panel, isi `DATABASE_URL`, `AUTH_SECRET`, `SEED_ADMIN_EMAIL`, dan `SEED_ADMIN_PASSWORD`.

Jalankan server:

```bash
npm run dev     # nodemon
npm start       # production-style
```

Cek kesehatan server:

```bash
curl http://localhost:5000/api/v1/health
```

Buka dokumentasi API:

```text
http://localhost:5000/api/docs
```

---

## 2. Environment Variables

| Variable | Wajib | Default | Keterangan |
| --- | --- | --- | --- |
| `PORT` | Tidak | `5000` | Port HTTP server. |
| `NODE_ENV` | Tidak | `development` | `production` saat deploy. |
| `FRONTEND_URL` | Tidak | `http://localhost:5173` | Origin frontend yang diizinkan; pisahkan dengan koma. Backend selalu menambahkan origin dev `localhost:5173/5174/4173/4174` dan `127.0.0.1`. Wildcard `*` diabaikan karena CORS memakai `credentials: true`. |
| `OPENAI_API_KEY` | Untuk AI | — | API key OpenAI. |
| `AI_API_KEY` | Tidak | — | Alias bila `OPENAI_API_KEY` kosong. |
| `OPENAI_CHAT_MODEL` | Tidak | `gpt-4o-mini` | Model chat. |
| `OPENAI_EMBEDDING_MODEL` | Tidak | `text-embedding-3-small` | Model embedding RAG (1536 dimensi). |
| `PINECONE_API_KEY` | Untuk RAG | — | API key Pinecone. |
| `PINECONE_INDEX` | Untuk RAG | — | Nama index (dimension 1536, metric cosine). |
| `PINECONE_NAMESPACE` | Tidak | `rag-docs` | Namespace vektor; harus sama dengan namespace hasil ingest. |
| `ML_SERVICE_URL` | Tidak | — | Base URL FastAPI ML Recommender (`ai-ml/service`, mis. `http://localhost:8000`). Kosong = fallback katalog kanonik. |
| `ML_SERVICE_TIMEOUT_MS` | Tidak | `5000` | Timeout panggilan HTTP ke ML Recommender (ms). |
| `KONVEKSI_NAME` | Tidak | `Ken Konveksi` | Nama bisnis pada prompt/tool. |
| `KONVEKSI_CITY` | Tidak | `Bandung & Jabodetabek` | Wilayah layanan. |
| `OWNER_WHATSAPP_NUMBER` | Tidak | `6281338220515` | Nomor WhatsApp Owner untuk link pesanan. |
| `KONVEKSI_WHATSAPP_NUMBER` | Tidak | `6281338220515` | Nomor WhatsApp bisnis pada AI tools. |
| `STRICT_MOQ` | Tidak | `false` | `true` = estimasi di bawah MOQ produk ditolak HTTP `400`. `false` = tetap `200` + warning. |
| `DATABASE_URL` | Tidak | — | Connection string PostgreSQL/Supabase. Kosong = fallback katalog JSON. |
| `DATABASE_SSL` | Tidak | `false` | `true`/`require` untuk Supabase/Neon; `false`/`disable` untuk PostgreSQL lokal. `?sslmode=require` juga otomatis mengaktifkan SSL. |
| `DATABASE_POOL_MAX` | Tidak | `5` | Maksimum koneksi pool. Gunakan `2` untuk Supabase Pooler / serverless. |
| `DATABASE_CONNECT_TIMEOUT_MS` | Tidak | `5000` | Timeout koneksi database. |
| `READINESS_TIMEOUT_MS` | Tidak | `2000` | Timeout readiness check database (ms). |
| `AUTH_SECRET` | Untuk auth produksi | — | Secret penandatangan token admin (HMAC-SHA256). **Wajib di produksi**; tanpa nilai ini login/`/auth/me` mengembalikan `503`. |
| `SEED_ADMIN_EMAIL` | Untuk seed admin | — | Email admin awal. Tidak ada fallback; wajib diisi sebelum `db:seed-admin`. |
| `SEED_ADMIN_PASSWORD` | Untuk seed admin | — | Password admin awal. Tidak ada fallback dan tidak dicetak ke log. |
| `SEED_ADMIN_NAME` | Tidak | `Admin Ken Konveksi` | Nama admin awal. |
| `SEED_ADMIN_ROLE` | Tidak | `admin` | Role admin awal. |
| `RATE_LIMIT_WINDOW_MS` | Tidak | `900000` | Jendela rate limit (ms), default 15 menit. |
| `RATE_LIMIT_MAX` | Tidak | `100` | Maks request global per IP per jendela. |
| `CHAT_RATE_LIMIT_MAX` | Tidak | `20` | Maks request `POST /chat` per IP per jendela. |
| `ENABLE_RATE_LIMIT_IN_TESTS` | Tidak | `false` | Aktifkan limiter saat `NODE_ENV=test`. |
| `ENABLE_DB_IN_TESTS` | Tidak | `false` | Izinkan persistensi database saat test. Biarkan `false` untuk test lokal/CI agar tidak mengotori data. |

> Jangan commit file `.env`. Gunakan `.env.example` sebagai referensi.

Catatan `AUTH_SECRET`:

- Di produksi, `AUTH_SECRET` kosong membuat pembuatan/verifikasi token gagal dengan `503`.
- Di development, backend memakai secret acak per proses. Token akan tidak valid setelah server restart, jadi isi `AUTH_SECRET` bila ingin sesi bertahan antar-restart.

---

## 3. Endpoint

| Method | Path | Keterangan |
| --- | --- | --- |
| `GET` | `/api/v1/health` | Liveness ringan: status server, versi, uptime, dan status konfigurasi layanan. |
| `GET` | `/api/v1/health/ready` | Readiness database (`SELECT 1`, timeout `READINESS_TIMEOUT_MS`). `503` bila gagal. Tanpa `DATABASE_URL`, mode `json-fallback` dianggap siap. |
| `GET` | `/api/v1/products` | Daftar produk dari katalog kanonik. Filter `?category=` case-insensitive: `kaos`, `polo`, `kemeja`, `jaket`, `seragam`, `totebag` (slug/alias juga diterima). |
| `GET` | `/api/v1/products/:slug` | Detail produk. `404` bila slug tidak ada. |
| `GET` | `/api/v1/fabrics` | Daftar bahan kain aktif dari tabel `materials` (termasuk `gsm` dan rekomendasi pemakaian). |
| `POST` | `/api/v1/orders/estimate` | Estimasi harga + rincian `quote` + pesan & URL WhatsApp. Mendukung `color` dan `size_breakdown`. |
| `POST` | `/api/v1/chat` | AI Consultant: JSON atau streaming SSE. |
| `POST` | `/api/v1/auth/login` | Login admin; memasang cookie HttpOnly dan mengembalikan token. |
| `GET` | `/api/v1/auth/me` | Profil admin dari cookie/Bearer. `401` tanpa sesi valid. |
| `POST` | `/api/v1/auth/logout` | Hapus cookie sesi. |
| `GET` | `/api/docs` | Swagger UI interaktif. |
| `GET` | `/api/docs.json` | Dokumen OpenAPI 3.0 mentah. |

Semua detail request/response, contoh body, dan kode error tersedia di `/api/docs`.

---

## 4. Autentikasi Admin

Admin Panel memakai autentikasi backend berbasis PostgreSQL. Tidak ada kredensial admin di bundle client.

### Alur

1. `POST /api/v1/auth/login` dengan body `{ "email": "...", "password": "..." }`.
2. Backend memverifikasi password (scrypt) pada tabel `users`, lalu:
   - memasang cookie HttpOnly `ken_dashboard_token` (SameSite `lax` di dev, `none` + `secure` di produksi; TTL 7 hari), dan
   - mengembalikan `{ status: "success", data: { token, user } }`.
3. Admin Panel memanggil `GET /api/v1/auth/me` untuk memvalidasi sesi. Token dibaca dari cookie **atau** header `Authorization: Bearer <token>`.
4. `POST /api/v1/auth/logout` menghapus cookie.

### Status penting

| Status | Arti |
| --- | --- |
| `200` | Login/me/logout berhasil. |
| `400` | Validasi body gagal (`errors[]`). |
| `401` | Email/password salah, atau token tidak ada/tidak valid/kedaluwarsa. |
| `503` | `DATABASE_URL` belum dikonfigurasi, atau `AUTH_SECRET` belum diisi di produksi. |

### Membuat admin awal

Prasyarat: migration Supabase di `backend/db/migrations/` sudah diterapkan ke project. `backend/db/schema.sql` hanya snapshot dokumentasi, bukan auto-DDL.

```bash
cd backend
# isi DATABASE_URL, DATABASE_SSL, AUTH_SECRET,
# SEED_ADMIN_EMAIL, dan SEED_ADMIN_PASSWORD di .env
npm run db:init          # seed katalog 9 tabel + admin awal
# opsional bila hanya perlu akun admin:
# npm run db:seed-admin
```

- `db:init` melakukan seed katalog ke 9 tabel live dan memanggil seed admin. Tidak membuat schema/auto-DDL.
- `db:seed-admin` hanya membuat akun dari `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.
- Tidak ada kredensial default. Bila email sudah ada, seed dilewati (`ON CONFLICT DO NOTHING`). Password tidak dicetak ke stdout.
- Untuk Supabase, gunakan connection string Pooler dan set `DATABASE_SSL=true`, `DATABASE_POOL_MAX=2`.

Contoh login dengan curl:

```bash
curl -i -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{ "email": "admin@example.com", "password": "rahasia-anda" }'
```

Contoh memakai Bearer:

```bash
curl http://localhost:5000/api/v1/auth/me \
  -H "Authorization: Bearer <token-dari-login>"
```

---

## 5. Estimasi Pesanan

### Body

| Field | Wajib | Keterangan |
| --- | --- | --- |
| `customer_name` | Ya | 2–100 karakter. |
| `organization_name` | Tidak | Maks 120 karakter; default `-`. |
| `product_slug` | Ya | Slug dari `GET /products` (mis. `kemeja-pdl`). |
| `fabric_code` | Ya | Code dari `GET /fabrics` (mis. `american-drill`). |
| `quantity` | Ya | Integer 1–50000. |
| `color` | Tidak | Nama warna kain, maks 100 karakter; ditampilkan di pesan WhatsApp. |
| `size_breakdown` | Tidak | Objek jumlah per ukuran: `S`, `M`, `L`, `XL`, `XXL`, `3XL`, `4XL`. Ukuran jumbo memengaruhi surcharge. |
| `notes` | Tidak | Maks 500 karakter. |

### Contoh

```bash
curl -X POST http://localhost:5000/api/v1/orders/estimate \
  -H "Content-Type: application/json" \
  -d '{
    "customer_name": "Budi Santoso",
    "organization_name": "Komunitas Sepeda Bali",
    "product_slug": "kemeja-pdl",
    "fabric_code": "american-drill",
    "quantity": 50,
    "color": "Navy",
    "size_breakdown": { "M": 20, "L": 20, "XL": 10 },
    "notes": "Bordir logo di dada kiri."
  }'
```

Hasil yang diharapkan untuk 50 pcs `kemeja-pdl` + `american-drill`:

- Total estimasi **Rp 6.375.000**
- Diskon volume **10%** (Rp 625.000)
- DP 50% **Rp 3.187.500**
- Estimasi pengerjaan **14–18 hari kerja**

### Response utama

```json
{
  "status": "success",
  "data": {
    "unit_price_estimate": 127500,
    "unit_base_price": 125000,
    "estimated_min": 6375000,
    "estimated_max": 6375000,
    "estimated_total": 6375000,
    "estimated_work_days": "14-18 hari kerja",
    "formatted_message": "Halo KEN KONVEKSI, ...",
    "whatsapp_url": "https://wa.me/6281338220515?text=...",
    "quote": { "...": "rincian harga" }
  }
}
```

Field penting pada `quote`: `unitBasePrice`, `discountPercent`, `discountAmount`, `printTotal`, `totalPrice`, `averageUnitPrice`, `dpAmount`, `remainingAmount`, `estimatedDaysMin`, `estimatedDaysMax`, `warnings`, dan `sizeBreakdownSummary`.

### MOQ dan diskon

- MOQ mengikuti `min_order` produk di katalog kanonik (umumnya 12 pcs; Jas Almamater/Wearpack 20 pcs; Totebag/Goodiebag 24 pcs).
- Warna dan ukuran boleh dicampur dalam satu desain.
- Diskon kuantitas: 24–49 pcs **5%**, 50–99 pcs **10%**, 100–249 pcs **15%**, 250+ pcs **20%**.
- `STRICT_MOQ=false` (default): pesanan di bawah MOQ tetap `200` dengan `warnings`.
- `STRICT_MOQ=true`: pesanan di bawah MOQ ditolak `400` dengan pesan MOQ eksplisit.
- Semua angka adalah estimasi indikatif; harga final dikonfirmasi Owner via WhatsApp.

---

## 6. AI Consultant & RAG

### Knowledge base

Dokumen sumber berada di `data/knowledge-base/` (Markdown). Saat ini tersedia **4 dokumen / 23 chunk**:

| Dokumen | Fokus |
| --- | --- |
| `01-katalog-bahan-kain.md` | Jenis bahan, gramasi, karakteristik, rekomendasi produk |
| `02-sablon-bordir-size-chart.md` | Sablon, bordir, size chart |
| `03-sop-pemesanan-harga-indikatif.md` | MOQ, diskon, lead time, alur pesanan, DP |
| `04-faq-pemesanan-dan-layanan.md` | FAQ pemesanan, kain sendiri, model produk |

```bash
npm run ingest:dry   # pratinjau 4 dokumen / 23 chunk tanpa OpenAI/Pinecone
npm run ingest       # ingest sungguhan ke Pinecone
```

Ingest memotong dokumen (chunk 800 karakter, overlap 120), membuat embedding `text-embedding-3-small` (1536 dimensi), lalu menyimpan ke namespace `rag-docs` (dapat diubah lewat `PINECONE_NAMESPACE`). Index Pinecone harus memakai metric **cosine**.

### Perilaku chat

- **Tanpa `OPENAI_API_KEY`**:
  - Guardrail deterministik tetap dijalankan.
  - Pertanyaan di luar topik / prompt injection ditolak `200` dengan `guardrail_rejected: true` dan `sources: ["guardrail"]`.
  - Selain itu, backend mengembalikan `200` dengan `is_fallback: true`, `sources: ["static_fallback"]`. **Mode streaming juga mengembalikan JSON fallback `200`**, bukan `500`.
- **Dengan `OPENAI_API_KEY`**:
  - Mode JSON mengembalikan `200` dengan `reply`, `sources`, `quote`, `order`, `recommendations`, `memory_state`, dan `tool_calls`.
  - Mode streaming mengirim SSE (`text/event-stream`) dengan event `start`, `data-memory`, `text-start`, `text-delta`, `text-end`, `finish`.
  - Bila agen gagal, backend mengembalikan fallback `200`. `500` hanya terjadi bila streaming gagal sebelum header response terkirim.
- **Tanpa ML service**: `recommendations` bernilai `null` dan rekomendasi memakai katalog kanonik.

Mode response ditentukan dengan prioritas: `stream` di body → query `?stream=true|false` → default streaming bila `messages` dikirim.

### Contoh chat JSON

```bash
curl -X POST http://localhost:5000/api/v1/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Rekomendasi bahan kemeja PDL outdoor?",
    "session_id": "session-demo-001",
    "stream": false
  }'
```

`session_id` dapat dikirim di body; bila kosong server memakai `id`/`messageId`/header `x-session-id`, lalu membuat UUID. Simpan `session_id` di client agar riwayat satu percakapan konsisten.

### Uji OOD (out-of-domain)

```bash
npm run test:ood -- --mock   # reproducible, tanpa API key
npm run test:ood             # live, butuh OPENAI_API_KEY
```

- Sumber pertanyaan: `src/docs/AI_GUARDRAILS.md` — **10 pertanyaan** (9 `off_topic` + 1 `prompt_injection`).
- Mode mock memakai guardrail deterministik + mock classifier: **10/10 ditolak**.
- Mode live memanggil model nyata, mencetak skor, dan menulis `src/docs/OOD_TEST_RESULT.md`.
- Target: **10/10 ditolak**. Mode live bergantung pada konfigurasi API key dan model, jadi hasilnya dapat berbeda dari mode mock.

---

## 7. Database (Opsional)

Backend mendukung PostgreSQL/Supabase dengan **graceful fallback** ke katalog kanonik.

- `DATABASE_URL` kosong atau koneksi gagal → katalog memakai `src/data/catalog.js` (sumber seed/fallback kanonik).
- Katalog live dibaca dari 9 tabel: `categories`, `products`, `product_images`, `materials`, `product_materials`, `pricing_rules`, `chat_sessions`, `chat_messages`, `users`.
- Riwayat chat disimpan ke `chat_sessions` + `chat_messages` bila `DATABASE_URL` dikonfigurasi.
- Kegagalan penyimpanan chat tidak pernah memutus response chatbot.
- Autentikasi admin **membutuhkan** database; tanpa database login mengembalikan `503`.

### Migration & seed

Skema dikelola **migration-first** lewat `backend/db/migrations/`. `backend/db/schema.sql` hanya snapshot dokumentasi 9 tabel dan tidak dijalankan otomatis oleh aplikasi.

```bash
# isi DATABASE_URL di .env, lalu terapkan migration Supabase
npm run db:init          # seed katalog 9 tabel + admin awal (idempotent)
# opsional: npm run db:seed-admin
```

`db:init` tidak membuat schema/auto-DDL. Script ini memverifikasi 9 tabel hasil migration, melakukan upsert data katalog dari `src/data/catalog.js`, menyelaraskan sequence, lalu memanggil seed admin. Aman dijalankan berulang.

### Riwayat chat (`chat_sessions` + `chat_messages`)

Satu turn disimpan sebagai pesan `user` dan `assistant` di `chat_messages`; `chat_sessions.external_id` menyimpan `session_id` dari client. `chat_messages.reply_to_message_id` menghubungkan balasan assistant ke pesan user.

```json
{
  "session_id": "session-demo-001",
  "user_message": "Rekomendasi bahan kemeja PDL?",
  "assistant_reply": "Untuk kemeja PDL outdoor, saya sarankan American Drill...",
  "sources_used": ["kb://ken-konveksi/katalog-bahan-kain"],
  "timestamp": "2026-12-04T13:03:56.623Z"
}
```

---

## 8. Testing

```bash
npm test -- --runInBand
```

Hasil saat ini: **9 suite / 88 test PASS**. Test berjalan dengan `NODE_ENV=test`.

Cakupan: guardrail, memory, AI tools, agent runner, endpoint chat, dokumentasi OpenAPI, parity route vs OpenAPI, fallback katalog, filter kategori, parity harga endpoint vs AI tool (24/50/100 pcs), readiness database, CORS, rate limit, persistensi `chat_sessions`/`chat_messages`, autentikasi admin, MOQ ketat, ML recommender, dan adapter Netlify.

Persistensi database dilewati secara default saat test. Set `ENABLE_DB_IN_TESTS=true` hanya bila memang ingin menguji database nyata.

```bash
npm run test:ood -- --mock   # 10/10 ditolak
npm run ingest:dry           # 4 dokumen, 23 chunk
```

---

## 9. Deployment

### Render

Blueprint tersedia di `../render.yaml`:

- Root directory: `backend`
- Build: `npm ci`
- Start: `npm start`
- Node: `22` (via `NODE_VERSION`)
- Health check: `/api/v1/health/ready`

Isi environment sensitif melalui dashboard Render: `FRONTEND_URL`, `AUTH_SECRET`, `OPENAI_API_KEY`, `PINECONE_*`, `DATABASE_URL`, `SEED_ADMIN_*`. Set `NODE_ENV=production`, `DATABASE_SSL=true`, dan `DATABASE_POOL_MAX=2` untuk Supabase Pooler.

### Docker

```bash
docker build -t ken-konveksi-backend .
docker run -p 5000:5000 --env-file .env ken-konveksi-backend
```

Image memakai `node:22-alpine`, hanya dependensi produksi (`npm ci --omit=dev`), berjalan sebagai user non-root (`node`), dan memiliki `HEALTHCHECK` ke `/api/v1/health`.

### Netlify Function

Root `netlify.toml` membungkus aplikasi Express yang sama melalui `netlify/functions/api.js` untuk seluruh `/api/*`. Backend tidak perlu di-deploy terpisah bila memakai jalur ini, tetapi environment variable tetap harus diisi di Netlify.

---

## 10. Troubleshooting

| Gejala | Penyebab & solusi |
| --- | --- |
| Login `503` | `DATABASE_URL` belum diisi, atau `AUTH_SECRET` belum diisi di produksi. |
| Login `401` | Email/password salah, atau akun belum dibuat dengan `npm run db:seed-admin`. |
| `SEED_ADMIN_EMAIL belum diisi` | Isi `SEED_ADMIN_EMAIL` dan `SEED_ADMIN_PASSWORD` di `backend/.env`. Tidak ada fallback. |
| Sesi hilang setelah restart | Di development, `AUTH_SECRET` kosong memakai secret acak per proses. Isi `AUTH_SECRET`. |
| Ingest gagal preflight | Pastikan `OPENAI_API_KEY`, `PINECONE_API_KEY`, dan `PINECONE_INDEX` terisi. |
| CORS ditolak | Tambahkan origin frontend/admin ke `FRONTEND_URL` (pisahkan koma). |
| Data katalog tidak berubah | Tanpa `DATABASE_URL`, data dibaca dari `src/data/catalog.js`. Dengan DB, katalog live dibaca dari tabel Supabase; ubah data lewat migration/seed, bukan auto-DDL. |
| Chat history tidak tersimpan | Isi `DATABASE_URL`. Cek log `[CHAT HISTORY]`. |
| Streaming mengembalikan JSON fallback | `OPENAI_API_KEY` belum dikonfigurasi. Ini perilaku yang diharapkan (`200`). |

---

## 11. Struktur Singkat

```text
backend/
├── data/knowledge-base/          # Dokumen sumber RAG (Markdown)
├── db/migrations/               # Migration Supabase (migration-first)
├── db/schema.sql                 # Snapshot dokumentasi 9 tabel (bukan auto-DDL)
├── scripts/
│   ├── ingestKnowledgeBase.js    # CLI ingest RAG
│   ├── initDatabase.js           # Seed katalog 9 tabel + admin (migration-first)
│   ├── seedAdmin.js              # Seed akun admin awal
│   └── testOod.js                # Uji guardrail OOD (live/mock)
├── src/
│   ├── app.js                    # Entry Express, Helmet, CORS, compression, rate limit, docs
│   ├── config/cors.js            # Resolusi origin CORS yang aman
│   ├── controllers/              # health, product, order, chat, auth
│   ├── docs/                     # openapi.json, Swagger UI, AI_GUARDRAILS.md
│   ├── middleware/rateLimit.js   # Global & chat rate limiter
│   ├── middlewares/authMiddleware.js
│   ├── routes/apiRoutes.js       # Route /api/v1
│   ├── services/
│   │   ├── ai/                   # Agent, tools, guardrail, memory
│   │   ├── auth/                 # Token, hash password, autentikasi
│   │   ├── database/             # PostgreSQL + repository + fallback
│   │   ├── konveksi/             # catalog helper + pricingService (single source)
│   │   ├── ml/                   # Klien ML recommender
│   │   └── rag/                  # Chunking, embedding, Pinecone
│   ├── validators/               # Skema Joi
│   └── data/catalog.js           # SUMBER DATA KATALOG KANONIK
└── tests/                        # 9 suite Jest, 88 test
```
