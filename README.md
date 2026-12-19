# KEN KONVEKSI — Digitalisasi Katalog Produk dan Simulasi Pemesanan Kustom pada Usaha Ken Konveksi Pintar Berbasis AI   

Website katalog portofolio dan pemesanan *custom* untuk memperluas jangkauan pelanggan baru bagi UMKM **KEN KONVEKSI**. Proyek ini dikembangkan oleh **Tim A26-CS086** dalam program **Asah 2026 (Dicoding × GoTo)**.

> **Status ringkas:** website publik (React + Vite), backend API (Express 5), Admin Panel, dan AI Consultant sudah terintegrasi. Backend memiliki **9 suite / 88 test Jest PASS**, skrip uji OOD **10/10** dalam mode mock, knowledge base **4 dokumen / 23 chunk**, serta audit dependensi produksi **0 vulnerabilities** untuk backend, frontend, dan admin.

---

## 1. Deskripsi Singkat

KEN KONVEKSI adalah UMKM konveksi yang sebelumnya memasarkan produk melalui WhatsApp dan katalog manual. Proyek ini mendigitalisasi:

1. **Katalog portofolio** — produk, bahan kain, rentang harga, dan contoh hasil produksi dalam satu website.
2. **Alur pemesanan custom** — simulasi estimasi harga dari server, rekomendasi bahan, konsultasi AI, dan penerusan draf pesanan ke WhatsApp Owner.
3. **Admin Panel** — pengelolaan pesanan, katalog, bahan, hasil produksi, dan analitik usaha untuk Owner/admin.
4. **AI Consultant berbasis RAG** — menjawab pertanyaan seputar bahan, sablon/bordir, ukuran, MOQ, dan alur pemesanan berdasarkan knowledge base resmi Ken Konveksi.

### Anggota Tim (A26-CS086)

| Nama | ID | Peran |
| --- | --- | --- |
| Muhammad Wildan | `fs198b6y1282` | AI Full-Stack Developer |
| Adhi Sukmo Manunggal | `fs198b6y0042` | AI Full-Stack Developer |
| Ahmad Furqon Ramadhani | `fs198b6y0092` | AI Full-Stack Developer |
| Harun Yahya | `ds014b6y0721` | Data Science Specialist |
| I Gede Wastu Namsa Raditya | `ds014b6y0750` | Data Science Specialist |
| Framadhita Eka Ramdhani | `ae013b6y0636` | Next-Gen AI Engineer |

---

## 2. Arsitektur Aktual

```text
Pengunjung / Owner
        │
        ├── Website publik (frontend/) ───────────────┐
        ├── Admin Panel (admin/) ─────────────────────┤ HTTPS + cookie HttpOnly
        └── AI Chat "Tanya Ken" ──────────────────────┤
                                                       ▼
                                        Express 5 API — /api/v1
                                        ├── katalog & pricing
                                        ├── estimasi + WhatsApp
                                        ├── auth admin (cookie / Bearer)
                                        ├── chat + guardrail + RAG
                                        └── health & readiness
                                           │              │
                              Supabase / PostgreSQL   OpenAI + Pinecone
                                           │
                         Netlify Function (netlify/functions/api.js)
                         atau Render / Docker (backend/)
```

| Komponen | Teknologi | Lokasi | Peran |
| --- | --- | --- | --- |
| Website publik | React 19, Vite 7, Tailwind CSS v4, Axios | `frontend/` | Katalog, detail produk, simulator, AI chat, WhatsApp |
| Admin Panel | React 19, Vite 7, Tailwind CSS v4, Axios | `admin/` | Login backend, dashboard, pesanan, katalog, bahan, analitik |
| Backend API | Express 5, Joi, Swagger UI, AI SDK, `pg` | `backend/` | Kontrak API `/api/v1`, pricing, auth, chat, health |
| AI/RAG | OpenAI `gpt-4o-mini`, embedding `text-embedding-3-small`, Pinecone | `backend/src/services/ai`, `backend/src/services/rag` | Konsultasi dengan knowledge base dan guardrail |
| AI/ML | Notebook, dataset CSV, FastAPI recommender | `ai-ml/` | EDA, eksperimen RAG, model rekomendasi produk |
| Database | Supabase PostgreSQL / PostgreSQL lokal | `backend/db/migrations/` (migration-first); `backend/db/schema.sql` = snapshot | 9 tabel: `categories`, `products`, `product_images`, `materials`, `product_materials`, `pricing_rules`, `chat_sessions`, `chat_messages`, `users` |
| Deployment | Netlify (frontend + function), Render/Docker (backend opsional) | `netlify.toml`, `render.yaml`, `backend/Dockerfile` | Hosting publik dan API |

Catatan arsitektur:

- Frontend **sudah memanggil API backend** untuk katalog, bahan, estimasi, dan chat. Jika API tidak dapat dihubungi, frontend memakai snapshot katalog offline dan hitungan lokal sementara yang ditandai di UI.
- Backend dapat berjalan dengan **fallback katalog kanonik** jika `DATABASE_URL` kosong/gagal. Riwayat chat disimpan ke `chat_sessions` + `chat_messages` saat database dikonfigurasi.
- Netlify Function `netlify/functions/api.js` membungkus aplikasi Express yang sama, sehingga `/api/*` dapat dilayani dari Netlify tanpa server terpisah.
- Admin Panel memakai autentikasi backend: cookie HttpOnly `ken_dashboard_token` atau Bearer token. Tidak ada kredensial/hash admin di bundle client.

### Struktur Direktori

```text
A26-CS086-Ken-Konveksi/
├── frontend/                  # Website publik React + Vite
│   ├── src/components/        # Navbar, Hero, Catalog, Simulator, KenChat, ...
│   ├── src/context/           # CatalogContext (fetch API + fallback)
│   ├── src/lib/api.js         # Axios client backend
│   ├── src/pages/             # LandingPage, ProductDetailPage
│   └── src/data/              # Konten statis + snapshot fallback
├── admin/                     # Admin Panel React + Vite
│   ├── src/lib/auth.jsx       # Login/logout/sesi via backend
│   ├── src/lib/api.js         # Axios + withCredentials
│   ├── src/pages/             # Dashboard, Pesanan, Produk, Bahan, Analitik
│   └── src/lib/store.js       # Data admin sementara (localStorage)
├── backend/                   # Express 5 API
│   ├── data/knowledge-base/   # 4 dokumen Markdown RAG + README
│   ├── db/migrations/         # Migration Supabase (migration-first)
│   ├── db/schema.sql          # Snapshot dokumentasi 9 tabel (bukan auto-DDL)
│   ├── scripts/               # ingest, init DB, seed admin, test OOD
│   ├── src/controllers/       # health, product, order, chat, auth
│   ├── src/middlewares/       # authMiddleware (cookie/Bearer)
│   ├── src/services/          # ai, database, konveksi, rag, ml, auth
│   ├── src/docs/openapi.json  # Kontrak OpenAPI 3.0
│   └── tests/                 # 9 suite Jest, 88 test
├── ai-ml/                     # Notebook, dataset, FastAPI recommender
│   ├── data/                  # CSV & dokumentasi dataset
│   ├── notebooks/             # EDA & product recommender
│   ├── service/               # FastAPI + model joblib
│   └── reports/               # Laporan temuan & rekomendasi
├── netlify/functions/api.js   # Adapter Express untuk Netlify Functions
├── postman/                   # Koleksi request + environment
├── docs/                      # Manual Owner, feedback UMKM, skenario demo
├── .github/workflows/ci.yml   # CI backend, frontend, admin
├── netlify.toml               # Build & redirect Netlify
├── render.yaml                # Blueprint backend Render (opsional)
└── .nvmrc                     # Node.js 24
```

---

## 3. Fitur Utama

- **Katalog terintegrasi API**: 9 produk, 14 bahan, pencarian, filter kategori, urutan harga, dan halaman detail `/produk/:slug`.
- **Simulator estimasi server-side**: produk, bahan, jumlah per ukuran, metode cetak, diskon volume, DP 50%, estimasi pengerjaan, dan tautan WhatsApp.
- **Pesan WhatsApp otomatis**: `formatted_message` dan `whatsapp_url` dibuat backend agar draf pesanan langsung terisi.
- **AI Consultant**: RAG dari 4 dokumen knowledge base, guardrail deterministik + classifier, memory percakapan, dan fallback aman tanpa API key.
- **Admin Panel**: login backend, dashboard, pencatatan pesanan, katalog read-only, bahan, Our Work, dan embed analitik Streamlit.
- **Health & readiness**: liveness ringan dan readiness database nyata.
- **Keamanan dasar**: Helmet, CORS whitelist dengan `credentials: true`, rate limit, validasi Joi, password admin di-hash scrypt, cookie HttpOnly.
- **Fallback**: katalog kanonik dan estimasi lokal saat API/database tidak tersedia; chat fallback `200` tanpa API key.

---

## 4. Aturan MOQ Resmi

Aturan layanan resmi Ken Konveksi (mengacu pada SOP dan knowledge base):

| Kelompok produk | MOQ resmi |
| --- | --- |
| Kaos, polo, kemeja, hoodie, jaket, jersey | **12 pcs per desain** |
| Jas almamater / wearpack | **20 pcs per desain** |
| Totebag / goodiebag | **24 pcs per desain** |

- **Warna dan ukuran boleh dicampur** dalam satu desain/pesanan. Pembagian jumlah per warna tetap dicatat untuk konfirmasi produksi.
- Pesanan di bawah MOQ tetap dapat dilayani **tanpa diskon volume**, dengan biaya setup sablon/pola sesuai konfirmasi Owner.
- Simulator memakai field `min_order` dari katalog kanonik untuk memberi peringatan. Dengan `STRICT_MOQ=true`, backend menolak estimasi di bawah MOQ produk dengan HTTP `400`.
- Diskon kuantitas resmi: 24–49 pcs **5%**, 50–99 pcs **10%**, 100–249 pcs **15%**, 250+ pcs **20%**.
- Semua angka adalah **estimasi indikatif**. Harga final, DP, ongkir, dan jadwal produksi dikonfirmasi Owner via WhatsApp.

---

## 5. Knowledge Base, AI, dan Pengujian OOD

### Knowledge base RAG

Lokasi: `backend/data/knowledge-base/` — **4 dokumen, 23 chunk** (hasil `npm run ingest:dry`).

| Dokumen | Fokus |
| --- | --- |
| `01-katalog-bahan-kain.md` | Jenis bahan, gramasi, karakteristik, rekomendasi produk |
| `02-sablon-bordir-size-chart.md` | Sablon, bordir, size chart |
| `03-sop-pemesanan-harga-indikatif.md` | MOQ, diskon, lead time, alur pesanan, DP |
| `04-faq-pemesanan-dan-layanan.md` | FAQ pemesanan, kain sendiri, model produk |

- Ingest memotong dokumen (chunk 800 karakter, overlap 120), membuat embedding, lalu menyimpan ke Pinecone.
- Namespace default: `rag-docs` (`PINECONE_NAMESPACE`), harus sama saat ingest dan runtime.
- Index Pinecone: dimension **1536**, metric **cosine**.

### Model AI

| Komponen | Default | Konfigurasi |
| --- | --- | --- |
| Chat LLM | `gpt-4o-mini` | `OPENAI_CHAT_MODEL` |
| Embedding | `text-embedding-3-small` (1536 dimensi) | `OPENAI_EMBEDDING_MODEL` |
| Vector index | Pinecone, cosine, dimension 1536 | `PINECONE_INDEX` |
| ML recommender | FastAPI `ai-ml/service` | `ML_SERVICE_URL` |

Tanpa `OPENAI_API_KEY`, backend tetap menjalankan guardrail deterministik dan mengembalikan fallback `200` (JSON maupun streaming), tanpa memanggil OpenAI.

### Uji OOD

- `npm run test:ood -- --mock` — reproducible tanpa API key/CI; menguji 10 pertanyaan dari `backend/src/docs/AI_GUARDRAILS.md` (9 `off_topic` + 1 `prompt_injection`).
- `npm run test:ood` — mode live dengan `OPENAI_API_KEY`; memanggil chat/guardrail nyata, mencetak skor, dan menyimpan `backend/src/docs/OOD_TEST_RESULT.md`.
- Target: **10/10 ditolak**.

---

## 6. Teknologi

### Frontend & Admin

| Pustaka | Kegunaan |
| --- | --- |
| React 19 | UI |
| Vite 7 | Dev server & build |
| Tailwind CSS v4 | Styling dan design token |
| Axios | Klien HTTP backend |
| `lucide-react` | Ikon |

### Backend

| Pustaka | Kegunaan |
| --- | --- |
| Express 5 | HTTP server & routing |
| Joi | Validasi request |
| Swagger UI Express | Dokumentasi `/api/docs` |
| Helmet, Compression, Express Rate Limit | Keamanan & performa dasar |
| `ai` + `@ai-sdk/openai` | LLM chat, tool calling, streaming |
| `@pinecone-database/pinecone` | Vector database RAG |
| `pg` | PostgreSQL / Supabase |
| `serverless-http` | Adapter Netlify Functions |
| Jest + native `fetch` | Pengujian otomatis |
| Nodemon | Auto-reload development |

### AI/ML

- Notebook EDA dan product recommender di `ai-ml/notebooks/`.
- Dataset CSV dan dokumentasi di `ai-ml/data/`.
- FastAPI recommender di `ai-ml/service/` dengan artefak model `kenkonveksi_recommender.joblib`.
- Laporan eksperimen RAG dan temuan DS di `ai-ml/EKSPERIMEN_RAG_RETRIEVAL.md` dan `ai-ml/reports/`.

---

## 7. Setup Environment Lokal

### Prasyarat

- **Node.js 24** (lihat `.nvmrc`) dan npm 10+.
- Git.
- Opsional: PostgreSQL 14+ atau Supabase untuk mode database persisten.
- Opsional: OpenAI API key dan Pinecone index untuk AI/RAG live.
- Opsional: Python 3.11+ untuk layanan FastAPI di `ai-ml/service`.

### 1. Clone repositori

```bash
git clone https://github.com/elwalad911/A26-CS086-Ken-Konveksi.git
cd A26-CS086-Ken-Konveksi
```

### 2. Setup backend

```bash
cd backend
cp .env.example .env
npm ci
```

Windows PowerShell:

```powershell
cd backend
Copy-Item .env.example .env
npm ci
```

Isi variabel berikut di `backend/.env` (minimal `PORT` dan `FRONTEND_URL`):

| Variable | Wajib | Default | Keterangan |
| --- | --- | --- | --- |
| `PORT` | Tidak | `5000` | Port backend. |
| `NODE_ENV` | Tidak | `development` | `production` saat deploy. |
| `FRONTEND_URL` | Tidak | `http://localhost:5173` | Origin yang diizinkan; pisahkan koma. Wildcard `*` diabaikan karena `credentials: true`. Origin admin `5174/4174` sudah masuk default dev. |
| `OPENAI_API_KEY` | Untuk AI | — | API key OpenAI. |
| `AI_API_KEY` | Tidak | — | Alias bila `OPENAI_API_KEY` kosong. |
| `OPENAI_CHAT_MODEL` | Tidak | `gpt-4o-mini` | Model chat. |
| `OPENAI_EMBEDDING_MODEL` | Tidak | `text-embedding-3-small` | Model embedding RAG. |
| `PINECONE_API_KEY` | Untuk RAG | — | API key Pinecone. |
| `PINECONE_INDEX` | Untuk RAG | — | Nama index (dimension 1536, cosine). |
| `PINECONE_NAMESPACE` | Tidak | `rag-docs` | Namespace vektor. |
| `ML_SERVICE_URL` | Tidak | — | Base URL FastAPI recommender; kosong = fallback katalog. |
| `ML_SERVICE_TIMEOUT_MS` | Tidak | `5000` | Timeout ML recommender (ms). |
| `DATABASE_URL` | Tidak | — | Connection string PostgreSQL/Supabase. Kosong = fallback JSON. |
| `DATABASE_SSL` | Tidak | `false` | `true`/`require` untuk Supabase/Neon; `sslmode=require` juga otomatis. |
| `DATABASE_POOL_MAX` | Tidak | `5` | Maksimum koneksi pool; gunakan `2` untuk Supabase Pooler/serverless. |
| `DATABASE_CONNECT_TIMEOUT_MS` | Tidak | `5000` | Timeout koneksi database. |
| `READINESS_TIMEOUT_MS` | Tidak | `2000` | Timeout readiness check. |
| `AUTH_SECRET` | Untuk auth produksi | — | Secret JWT admin. Wajib di produksi. |
| `SEED_ADMIN_EMAIL` | Untuk seed admin | — | Email admin awal; tidak ada fallback. |
| `SEED_ADMIN_PASSWORD` | Untuk seed admin | — | Password admin awal; tidak ada fallback dan tidak dicetak ke log. |
| `SEED_ADMIN_NAME` | Tidak | `Admin Ken Konveksi` | Nama admin awal. |
| `SEED_ADMIN_ROLE` | Tidak | `admin` | Role admin awal. |
| `STRICT_MOQ` | Tidak | `false` | `true` = tolak estimasi di bawah MOQ dengan HTTP `400`. |
| `ENABLE_DB_IN_TESTS` | Tidak | `false` | Izinkan persistensi DB saat test; biarkan `false` untuk test lokal/CI. |
| `ENABLE_RATE_LIMIT_IN_TESTS` | Tidak | `false` | Aktifkan rate limiter saat test. |
| `OWNER_WHATSAPP_NUMBER` | Tidak | `6281338220515` | Nomor WhatsApp Owner untuk link pesanan. |
| `KONVEKSI_WHATSAPP_NUMBER` | Tidak | `6281338220515` | Nomor WhatsApp bisnis pada AI tools. |
| `KONVEKSI_NAME` | Tidak | `Ken Konveksi` | Nama bisnis pada prompt/tool. |
| `KONVEKSI_CITY` | Tidak | `Bandung & Jabodetabek` | Wilayah layanan. |
| `RATE_LIMIT_WINDOW_MS` | Tidak | `900000` | Jendela rate limit (ms). |
| `RATE_LIMIT_MAX` | Tidak | `100` | Maks request global per IP per jendela. |
| `CHAT_RATE_LIMIT_MAX` | Tidak | `20` | Maks request chat per IP per jendela. |

Daftar lengkap ada di `backend/.env.example` dan `backend/README.md`.

#### Database & admin awal (opsional tetapi disarankan untuk demo admin)

Skema database dikelola **migration-first** lewat `backend/db/migrations/`. `backend/db/schema.sql` hanya snapshot dokumentasi 9 tabel dan **tidak** dijalankan otomatis oleh aplikasi.

```bash
cd backend
# isi DATABASE_URL, DATABASE_SSL, AUTH_SECRET, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD
# terapkan migration Supabase di backend/db/migrations/ ke project
npm run db:init          # seed katalog 9 tabel + admin awal (idempotent)
# opsional bila hanya perlu akun admin:
# npm run db:seed-admin
```

- `db:init` melakukan seed katalog ke 9 tabel live dan memanggil seed admin. Tidak membuat schema/auto-DDL.
- `db:seed-admin` hanya membuat akun admin awal dari `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.
- Tidak ada kredensial default. Password tidak dicetak ke stdout.
- Untuk Supabase, gunakan connection string Pooler dan set `DATABASE_SSL=true`, `DATABASE_POOL_MAX=2`.

Jalankan backend:

```bash
npm run dev      # development (nodemon)
# atau
npm start        # production-style
```

Backend berjalan di `http://localhost:5000`.

### 3. Setup frontend

```bash
cd frontend
npm ci
cp .env.example .env.local
npm run dev
```

Isi `frontend/.env.local`:

```bash
VITE_API_URL="http://localhost:5000/api/v1"
```

Website berjalan di `http://localhost:5173`.

### 4. Setup Admin Panel

```bash
cd admin
npm ci
cp .env.example .env.local
npm run dev
```

Isi `admin/.env.local`:

```bash
VITE_API_URL="http://localhost:5000/api/v1"
VITE_WEBSITE_URL="http://localhost:5173"
```

Admin berjalan di `http://localhost:5174`. Pastikan origin admin ada di `FRONTEND_URL` (default dev sudah mencakup `5174`).

### 5. Opsional: layanan FastAPI AI/ML

```bash
cd ai-ml/service
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Set `ML_SERVICE_URL=http://localhost:8000` di backend jika ingin memakai recommender. Tanpa layanan ini, backend tetap memakai fallback katalog.

### 6. Menjalankan ketiganya

Jalankan backend, frontend, dan admin di terminal terpisah:

| Layanan | URL lokal |
| --- | --- |
| Backend API | `http://localhost:5000/api/v1` |
| Website publik | `http://localhost:5173` |
| Admin Panel | `http://localhost:5174` |
| Swagger UI | `http://localhost:5000/api/docs` |

---

## 8. Endpoint Utama

| Method | Path | Keterangan |
| --- | --- | --- |
| `GET` | `/api/v1/health` | Liveness ringan + status konfigurasi layanan. |
| `GET` | `/api/v1/health/ready` | Readiness database (`200`/`503`). |
| `GET` | `/api/v1/products` | Daftar produk; filter `?category=`. |
| `GET` | `/api/v1/products/:slug` | Detail produk. |
| `GET` | `/api/v1/fabrics` | Daftar bahan kain. |
| `POST` | `/api/v1/orders/estimate` | Estimasi harga + `formatted_message` + `whatsapp_url`; mendukung `color` dan `size_breakdown`. |
| `POST` | `/api/v1/chat` | AI Consultant JSON atau streaming SSE. |
| `POST` | `/api/v1/auth/login` | Login admin; memasang cookie HttpOnly dan mengembalikan token. |
| `GET` | `/api/v1/auth/me` | Profil admin dari cookie/Bearer; `401` tanpa sesi valid. |
| `POST` | `/api/v1/auth/logout` | Hapus cookie sesi. |
| `GET` | `/api/docs` | Swagger UI interaktif. |
| `GET` | `/api/docs.json` | Spesifikasi OpenAPI 3.0. |

Contoh estimasi 50 pcs `kemeja-pdl` + `american-drill`:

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

Total yang diharapkan: **Rp 6.375.000** (diskon 10% Rp 625.000, DP 50% Rp 3.187.500, estimasi 14–18 hari kerja).

---

## 9. Pengujian & Audit

### Backend

```bash
cd backend
npm test -- --runInBand
# 9 suite PASS, 88 test PASS

npm run test:ood -- --mock
# 10/10 ditolak (9 off_topic + 1 prompt_injection)

npm run ingest:dry
# 4 dokumen, 23 chunk, tanpa panggilan OpenAI/Pinecone
```

Mode OOD live (butuh `OPENAI_API_KEY`):

```bash
npm run test:ood
# menyimpan backend/src/docs/OOD_TEST_RESULT.md
```

### Frontend & Admin

```bash
cd frontend && npm run build
cd admin && npm run build
```

### Audit dependensi produksi

```bash
cd backend && npm audit --omit=dev
cd frontend && npm audit --omit=dev
cd admin && npm audit --omit=dev
```

Hasil audit terakhir: **0 vulnerabilities** untuk ketiga paket.

### CI

`.github/workflows/ci.yml` menjalankan:

- `backend-test` (Node 24): `npm ci`, `npm test -- --runInBand`, `npm run test:ood -- --mock`.
- `frontend-build` (Node 24): `npm ci`, `npm run build`.
- `admin-build` (Node 24): `npm ci`, `npm run build`.

---

## 10. Deploy Netlify (Frontend + API Function)

Konfigurasi root `netlify.toml` sudah menyiapkan:

- Build backend production dependencies (`npm --prefix backend ci --omit=dev`).
- Build frontend dengan `VITE_API_URL=/api/v1`.
- Publish `frontend/dist`.
- Function `netlify/functions/api.js` untuk seluruh `/api/*`.
- Redirect SPA `/*` ke `index.html`.
- Node `24`.

Langkah deploy:

1. Push repository ke GitHub.
2. Di Netlify: **Add new site → Import an existing project**, pilih repository.
3. Biarkan **base directory** kosong; Netlify membaca `netlify.toml` (build command, publish, functions).
4. Tambahkan environment variables di **Site configuration → Environment variables**:
   - `VITE_API_URL=/api/v1`
   - `DATABASE_URL` (Supabase Pooler/PostgreSQL)
   - `DATABASE_SSL=true`
   - `DATABASE_POOL_MAX=2`
   - `AUTH_SECRET`
   - `OPENAI_API_KEY`, `PINECONE_API_KEY`, `PINECONE_INDEX` (jika AI/RAG live)
   - `OWNER_WHATSAPP_NUMBER`, `KONVEKSI_WHATSAPP_NUMBER`
   - `FRONTEND_URL` (isi dengan origin website Netlify, mis. `https://nama-site.netlify.app`; backend tidak menambahkan origin Netlify secara otomatis)
   - `NODE_ENV=production`
5. Terapkan migration Supabase (`backend/db/migrations/`) ke project produksi, lalu seed dari lokal dengan `DATABASE_URL` produksi:

   ```bash
   cd backend
   # set DATABASE_URL, DATABASE_SSL=true, AUTH_SECRET,
   # SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD pada environment lokal
   npm run db:init          # seed katalog 9 tabel + admin awal
   # opsional: npm run db:seed-admin
   ```

   `backend/db/schema.sql` hanya snapshot dokumentasi, bukan auto-DDL. Jangan menaruh password pada file yang di-commit.
6. Deploy ulang. Cek:
   - `GET /api/v1/health`
   - `GET /api/v1/health/ready`
   - Website publik dan halaman detail produk
   - Login Admin Panel

### Deploy Admin Panel

Root `netlify.toml` hanya membangun website publik + API function. Admin Panel dapat di-deploy sebagai situs statis terpisah:

```bash
cd admin
npm ci
# set VITE_API_URL ke URL API produksi, misalnya https://domain-api/api/v1
# set VITE_WEBSITE_URL ke URL website publik
npm run build
```

Upload `admin/dist` ke hosting statis (Netlify site terpisah, Vercel, atau static hosting lain). Tambahkan origin admin ke `FRONTEND_URL` backend. Autentikasi memakai cookie HttpOnly; pastikan HTTPS dan `withCredentials: true` (sudah diatur di `admin/src/lib/api.js`).

### Alternatif Backend Render / Docker

- `render.yaml` menyediakan blueprint backend (`rootDir: backend`, build `npm ci`, start `npm start`, health check `/api/v1/health/ready`).
- Docker: `docker build -t ken-konveksi-backend .` lalu jalankan dengan env yang sama.
- Isi credential melalui dashboard Render/hosting, bukan di repository.

---

## 11. Dokumentasi Tambahan

- [`docs/USER_MANUAL_OWNER.md`](docs/USER_MANUAL_OWNER.md) — panduan non-teknis untuk Owner.
- [`docs/FORM_FEEDBACK_UMKM.md`](docs/FORM_FEEDBACK_UMKM.md) — lembar evaluasi demo untuk PIC UMKM.
- [`docs/SKENARIO_DEMO_E2E.md`](docs/SKENARIO_DEMO_E2E.md) — skenario demo 7 menit + jawaban evaluator.
- [`backend/README.md`](backend/README.md) — setup, env, endpoint, auth, database, deployment.
- [`frontend/README.md`](frontend/README.md) — stack dan integrasi frontend.
- [`admin/README.md`](admin/README.md) — Admin Panel dan autentikasi.
- [`backend/data/knowledge-base/README.md`](backend/data/knowledge-base/README.md) — format dan ingest knowledge base.
- [`postman/Ken-Konveksi-API.postman_collection.json`](postman/Ken-Konveksi-API.postman_collection.json) — koleksi request API.
- `http://localhost:5000/api/docs` — Swagger UI.

---

## 12. Batasan & Catatan

- Harga di website adalah **estimasi indikatif**; harga final, DP, ongkir, dan jadwal dikonfirmasi Owner via WhatsApp.
- Tidak ada pembayaran di website.
- Data pesanan dan draft produk di Admin Panel masih disimpan di `localStorage` browser karena backend belum menyediakan endpoint CRUD pesanan/produk. Katalog produk tetap read-only dari backend.
- Chat history disimpan ke PostgreSQL hanya jika `DATABASE_URL` dikonfigurasi. Jangan mengirim data pribadi yang tidak diperlukan.
- AI live membutuhkan `OPENAI_API_KEY`; RAG live membutuhkan Pinecone. Tanpa itu, backend memakai fallback yang ditandai di UI.
- Admin Panel bukan bagian dari build root Netlify; deploy terpisah seperti pada bagian 10.

---

## 13. Lisensi & Kontak

Proyek ini dikembangkan untuk program **Asah 2026 (Dicoding × GoTo)** bersama mitra UMKM **KEN KONVEKSI**.

Repository: `https://github.com/elwalad911/A26-CS086-Ken-Konveksi`
