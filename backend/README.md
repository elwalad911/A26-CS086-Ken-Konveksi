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
| `ML_SERVICE_URL` | Tidak | — | Base URL layanan FastAPI ML Recommender (`ai-ml/service`, mis. `http://localhost:8000`). Kosong = fallback katalog kanonik. |
| `ML_SERVICE_TIMEOUT_MS` | Tidak | `5000` | Timeout panggilan HTTP ke ML Recommender (ms). |
| `KONVEKSI_NAME` | Tidak | `Ken Konveksi` | Nama bisnis pada prompt/tool. |
| `KONVEKSI_CITY` | Tidak | `Bandung & Jabodetabek` | Wilayah layanan. |
| `OWNER_WHATSAPP_NUMBER` | Tidak | `6281338220515` | Nomor WhatsApp Owner untuk link pesanan. |
| `KONVEKSI_WHATSAPP_NUMBER` | Tidak | `6281338220515` | Nomor WhatsApp bisnis pada AI tools. |
| `DATABASE_URL` | Tidak | — | Connection string PostgreSQL. Kosong = fallback JSON. |
| `DATABASE_SSL` | Tidak | `false` | `true`/`require` untuk Neon/Supabase. `?sslmode=require` juga otomatis mengaktifkan SSL. |
| `DATABASE_POOL_MAX` | Tidak | `5` | Maksimum koneksi pool. |
| `DATABASE_CONNECT_TIMEOUT_MS` | Tidak | `5000` | Timeout koneksi database. |
| `READINESS_TIMEOUT_MS` | Tidak | `2000` | Timeout readiness check database (ms). |
| `RATE_LIMIT_WINDOW_MS` | Tidak | `900000` | Jendela rate limit (ms), default 15 menit. |
| `RATE_LIMIT_MAX` | Tidak | `100` | Maks request global per IP per jendela. |
| `CHAT_RATE_LIMIT_MAX` | Tidak | `20` | Maks request `POST /chat` per IP per jendela. |
| `ENABLE_RATE_LIMIT_IN_TESTS` | Tidak | `false` | Aktifkan limiter saat `NODE_ENV=test`. |

> Jangan commit file `.env`. Gunakan `.env.example` sebagai referensi.

---

## 4. Endpoint

| Method | Path | Keterangan |
| --- | --- | --- |
| `GET` | `/api/v1/health` | Liveness ringan: status server, versi, uptime, dan status konfigurasi layanan. |
| `GET` | `/api/v1/health/ready` | Readiness: cek koneksi database (`SELECT 1`, timeout 2 detik). `503` bila gagal. |
| `GET` | `/api/v1/products` | Daftar produk dari katalog kanonik. Filter `?category=` case-insensitive: `kaos`, `polo`, `kemeja`, `jaket`, `seragam`, `totebag` (slug/alias juga diterima). |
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

## 5. Integrasi Frontend (Axios)

Bagian ini adalah kontrak ringkas untuk tim frontend. Sumber kebenaran tetap `GET /api/docs` (Swagger UI) dan `GET /api/docs.json` (OpenAPI 3.0).

### Base URL, dokumentasi, dan CORS

| Environment | Base URL |
| --- | --- |
| Lokal | `http://localhost:5000/api/v1` |
| Produksi | `https://<domain-backend>/api/v1` |

- Dokumentasi interaktif: `http://localhost:5000/api/docs`
- Spesifikasi OpenAPI mentah: `http://localhost:5000/api/docs.json`
- Origin frontend **wajib** terdaftar di `FRONTEND_URL` (pisahkan dengan koma bila lebih dari satu). Backend memakai `credentials: true`, sehingga wildcard `*` tidak dipakai.
- Rate limit: **100 request / 15 menit / IP** untuk semua endpoint dan **20 request / 15 menit / IP** untuk `POST /chat`. Response `429` berbody `{ "status": "error", "message": "..." }`.

### Ringkasan endpoint

| Method | Endpoint | Request utama | Response utama |
| --- | --- | --- | --- |
| `GET` | `/health` | — | `200` `{ status, service, version, environment, uptime_seconds, services }` |
| `GET` | `/health/ready` | — | `200` `{ status: "success", checks.database }` atau `503` bila database gagal |
| `GET` | `/products` | `?category=kaos\|polo\|kemeja\|jaket\|seragam\|totebag` (opsional) | `200` `{ status, data: Product[] }` |
| `GET` | `/products/:slug` | Path `slug` (mis. `kemeja-pdl`) | `200` `{ status, data: Product }` / `404` |
| `GET` | `/fabrics` | — | `200` `{ status, data: Fabric[] }` |
| `POST` | `/orders/estimate` | `{ customer_name, organization_name?, product_slug, fabric_code, quantity, notes? }` | `200` `{ status, data: { quote, formatted_message, whatsapp_url, estimated_total, ... } }` |
| `POST` | `/chat` | `{ message }` atau `{ messages }` + `session_id?`, `stream?`, `orderDraft?`, `memoryState?` | JSON `{ status, is_fallback, data: { reply, sources, quote, order, memory_state, tool_calls } }` atau stream `text/event-stream` |

Field penting:
- `Product`: `id`, `slug`, `name`, `category`, `description`, `base_price`, `min_order`, `image_url`, `recommended_fabrics`, `is_featured`.
- `Fabric`: `id`, `code`, `name`, `category_suitability`, `thickness`, `characteristics`, `price_modifier`.
- `quote`: `unitBasePrice`, `discountPercent`, `discountAmount`, `printTotal`, `totalPrice`, `averageUnitPrice`, `dpAmount`, `remainingAmount`, `estimatedDaysMin`, `estimatedDaysMax`, `warnings`.
- `formatted_message` dan `whatsapp_url` sudah siap dipakai untuk tombol "Pesan via WhatsApp".

### Contoh Axios client

```js
// src/lib/api.js
import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' }
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const payload = error.response?.data;
    const message =
      payload?.errors?.[0] ||
      payload?.message ||
      (status === 429
        ? 'Terlalu banyak permintaan. Coba lagi beberapa saat.'
        : 'Gagal menghubungi server. Periksa koneksi Anda.');

    return Promise.reject(Object.assign(new Error(message), { status, payload }));
  }
);
```

### Katalog

```js
const { data } = await api.get('/products', { params: { category: 'kemeja' } });
// data.data -> array produk (kaos, polo, kemeja, jaket, seragam, totebag)

const detail = await api.get('/products/kemeja-pdl');
const fabrics = await api.get('/fabrics');
```

### Estimasi pesanan + WhatsApp

```js
const { data } = await api.post('/orders/estimate', {
  customer_name: 'Budi Santoso',
  organization_name: 'Komunitas Sepeda Bali',
  product_slug: 'kemeja-pdl',
  fabric_code: 'american-drill',
  quantity: 24,
  notes: 'Bordir logo di dada kiri.'
});

const { quote, formatted_message, whatsapp_url, estimated_total } = data.data;
// Tampilkan total + rincian diskon, lalu tombol WhatsApp memakai whatsapp_url.
```

### Chat mode JSON + `session_id`

```js
const SESSION_KEY = 'ken-chat-session';

function getSessionId() {
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

const { data } = await api.post('/chat', {
  message: 'Rekomendasi bahan kemeja PDL outdoor?',
  session_id: getSessionId(),
  stream: false
});

if (data.is_fallback) {
  // AI belum aktif / antrean tinggi: tampilkan data.data.reply sebagai panduan.
} else {
  const { reply, sources, quote, order, memory_state } = data.data;
  // Simpan memory_state di state dan kirim lagi sebagai `memoryState` pada request berikutnya.
}
```

Catatan:
- `session_id` dikirim di body; bila kosong server memakai `id`/`messageId`/header `x-session-id`, lalu membuat UUID. Simpan di `localStorage` agar riwayat satu percakapan tetap konsisten.
- `is_fallback: true` tetap `200`, bukan error. `guardrail_rejected: true` juga `200` (topik di luar konveksi).

### Chat streaming (SSE)

Axios di browser tidak ideal untuk membaca stream. Gunakan `fetch` atau `@ai-sdk/react` (`useChat`).

```js
const response = await fetch(`${API_BASE}/chat`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    messages: [
      {
        id: crypto.randomUUID(),
        role: 'user',
        parts: [{ type: 'text', text: 'Bahan untuk jaket outdoor?' }]
      }
    ],
    stream: true
  })
});

if (!response.ok) {
  // 500 pada mode streaming = OPENAI_API_KEY belum dikonfigurasi.
  throw new Error('Streaming chat gagal');
}

const reader = response.body.getReader();
const decoder = new TextDecoder();
let buffer = '';

while (true) {
  const { value, done } = await reader.read();
  if (done) break;

  buffer += decoder.decode(value, { stream: true });
  const lines = buffer.split('\n');
  buffer = lines.pop() ?? '';

  for (const line of lines) {
    if (!line.startsWith('data:')) continue;

    const payload = line.slice(5).trim();
    if (!payload || payload === '[DONE]') continue;

    const event = JSON.parse(payload);
    if (event.type === 'text-delta') appendToUi(event.delta);
  }
}
```

Event penting: `start`, `data-memory`, `text-start`, `text-delta`, `text-end`, `finish`. Guardrail rejection dikirim sebagai teks biasa dengan metadata guardrail.

### Penanganan error & fallback

| Status | Arti | Tindakan UI |
| --- | --- | --- |
| `400` | Validasi Joi gagal (`errors[]`) | Tampilkan pesan per field. |
| `404` | Produk/bahan tidak ditemukan | Muat ulang katalog. |
| `429` | Rate limit | Tampilkan countdown dan nonaktifkan tombol kirim sementara. |
| `500` | Error server / streaming tanpa API key | Tampilkan fallback dan tombol WhatsApp. |
| Network error | Backend mati atau CORS | Tampilkan pesan koneksi; cek `FRONTEND_URL`. |

### Checklist integrasi frontend

- [ ] Set `VITE_API_BASE_URL` ke base URL backend.
- [ ] Daftarkan origin dev dan produksi di `FRONTEND_URL`.
- [ ] Simpan `session_id` per percakapan di `localStorage`.
- [ ] Tangani `is_fallback`, `guardrail_rejected`, `429`, dan `400.errors`.
- [ ] Gunakan `fetch`/AI SDK untuk streaming, bukan Axios.
- [ ] Tampilkan `formatted_message`/`whatsapp_url` dari estimasi agar pesanan langsung terisi.

---

## 6. AI Consultant & RAG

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

## 7. Database (Opsional)

Backend mendukung PostgreSQL dengan **graceful fallback** ke katalog kanonik & JSON lokal.

- `DATABASE_URL` kosong atau koneksi gagal → katalog memakai `src/data/catalog.js` (single source of truth).
- Chat history → disimpan ke tabel PostgreSQL `chat_history` bila `DATABASE_URL` dikonfigurasi (dilewati bila `DATABASE_URL` kosong).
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

---

## 8. Testing

```bash
npm test
```

Test berjalan dengan `NODE_ENV=test`. Persistensi chat dilewati secara default saat test; test persistensi memakai file sementara eksplisit agar tidak mengotori data lokal.

Cakupan saat ini: guardrail, memory, AI tools, agent runner, endpoint chat, dokumentasi OpenAPI, parity route vs OpenAPI, fallback katalog, filter kategori, parity harga endpoint vs AI tool (24/50/100 pcs), readiness database, CORS, rate limit, dan persistensi chat history.

---

## 9. Deployment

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

## 10. Troubleshooting

| Gejala | Penyebab & solusi |
| --- | --- |
| `OPENAI_API_KEY belum dikonfigurasi` | Isi `OPENAI_API_KEY` di `.env`, atau gunakan mode JSON untuk fallback. |
| Ingest gagal preflight | Pastikan `OPENAI_API_KEY`, `PINECONE_API_KEY`, dan `PINECONE_INDEX` terisi. |
| CORS ditolak | Tambahkan origin frontend ke `FRONTEND_URL` (pisahkan koma). |
| Data katalog tidak berubah | Tanpa `DATABASE_URL`, data dibaca dari `src/data/catalog.js`. Dengan DB, jalankan `npm run db:init` setelah mengubah katalog kanonik. |
| Chat history tidak tersimpan | Pastikan folder dapat ditulis, atau isi `DATABASE_URL`. Cek log `[CHAT HISTORY]`. |

---

## 11. Struktur Singkat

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
