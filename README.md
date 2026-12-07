# Digitalisasi Katalog Portofolio dan Pemesanan Custom UMKM — Tim A26-CS086

Website katalog portofolio dan pemesanan *custom* untuk memperluas jangkauan pelanggan baru bagi UMKM **KEN KONVEKSI**.

Proyek ini dikembangkan oleh **Tim A26-CS086** dalam program **Asah 2026 (Dicoding × GoTo)**.

> **Status ringkas:** backend API sudah berjalan dan teruji (42 test), sedangkan frontend masih berupa landing page statis. Integrasi frontend ke backend, deployment publik frontend, dan folder `ai-ml/` masih dalam tahap penyelesaian. Detail ada di [Status Implementasi](#status-implementasi).

---

## Deskripsi Singkat Proyek

KEN KONVEKSI adalah UMKM konveksi yang selama ini memasarkan produk melalui WhatsApp dan katalog manual. Proyek ini mendigitalisasi dua hal utama:

1. **Katalog portofolio** — produk, bahan kain, rentang harga, dan contoh hasil produksi dalam satu halaman web.
2. **Alur pemesanan custom** — simulasi estimasi harga, rekomendasi bahan, konsultasi AI, dan penerusan pesanan ke WhatsApp Owner.

Selain itu, backend menyediakan **AI Consultant berbasis RAG** (Retrieval-Augmented Generation) yang menjawab pertanyaan seputar bahan, sablon/bordir, ukuran, dan alur pemesanan berdasarkan knowledge base resmi Ken Konveksi.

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

## Arsitektur & Struktur Direktori

### Alur sistem

```text
┌─────────────────────────────┐
│  Frontend (React + Vite)    │
│  Landing page statis        │
│  - Katalog & portofolio     │
│  - Form pre-order lokal     │
│  - Tombol "Tanya Ken AI"    │
└──────────────┬──────────────┘
               │  (integrasi API masih dalam penyelesaian)
               ▼
┌─────────────────────────────┐
│  Backend (Express, /api/v1) │
│  - Katalog & pricing        │
│  - Estimasi + WhatsApp      │
│  - AI chat (JSON/streaming) │
│  - Health & readiness       │
│  - Swagger /api/docs        │
└───────┬─────────────┬───────┘
        │             │
        ▼             ▼
┌──────────────┐  ┌──────────────────────────┐
│ PostgreSQL   │  │ OpenAI + Pinecone (RAG)  │
│ (opsional,   │  │ - chat: gpt-4o-mini      │
│  fallback    │  │ - embedding: 3-small     │
│  JSON)       │  │ - namespace: rag-docs    │
└──────────────┘  └──────────────────────────┘
```

Penjelasan komponen:

- **`frontend/`** — React 19 + Vite 7 + Tailwind CSS v4 + `lucide-react`. Saat ini berisi landing page dengan section Hero, Catalog, Portfolio, PreOrder, Tracking, FAQ, Testimonials, dan tombol ChatWidget. Data produk dan perhitungan form masih **statis di sisi frontend** (`src/data/index.js`), belum memanggil API.
- **`backend/`** — Express 5 + Joi + Swagger UI + AI SDK (OpenAI) + Pinecone + PostgreSQL (`pg`). Katalog kanonik dan harga terpusat di `src/data/catalog.js`, perhitungan harga di `src/services/konveksi/pricingService.js`. Bila `DATABASE_URL` kosong/gagal, katalog otomatis memakai data kanonik, sementara chat history disimpan ke tabel PostgreSQL `chat_history` saat `DATABASE_URL` dikonfigurasi.
- **`ai-ml/`** — placeholder untuk notebook, training, dan service model. Saat ini hanya berisi `.gitkeep`; belum ada model atau dataset yang di-commit.
- **`render.yaml`** — blueprint deployment backend ke Render.

### Struktur direktori

```text
A26-CS086-Ken-Konveksi/
├── frontend/                     # React + Vite + Tailwind (landing page statis)
│   ├── src/
│   │   ├── components/           # Navbar, Hero, Catalog, PreOrder, ChatWidget, ...
│   │   ├── pages/LandingPage.jsx
│   │   ├── data/index.js         # Data & teks statis frontend
│   │   ├── hooks/
│   │   └── index.css
│   ├── public/
│   ├── package.json
│   └── vite.config.js
├── backend/                      # Express API + RAG + PostgreSQL/fallback
│   ├── data/knowledge-base/      # 3 dokumen Markdown sumber RAG
│   ├── db/schema.sql             # Schema PostgreSQL
│   ├── scripts/
│   │   ├── ingestKnowledgeBase.js
│   │   └── initDatabase.js
│   ├── src/
│   │   ├── app.js                # Entry Express (Helmet, CORS, rate limit, docs)
│   │   ├── controllers/          # health, product, order, chat
│   │   ├── data/catalog.js       # SUMBER DATA KATALOG KANONIK
│   │   ├── docs/openapi.json     # Spesifikasi OpenAPI 3.0
│   │   ├── services/ai/          # Agent, tools, guardrail, memory
│   │   ├── services/database/    # PostgreSQL + repository + fallback
│   │   ├── services/konveksi/    # pricingService + helper WhatsApp
│   │   └── services/rag/         # Chunking, embedding, Pinecone
│   ├── tests/                    # Jest (42 test)
│   ├── Dockerfile
│   ├── .env.example
│   └── package.json
├── ai-ml/                        # Placeholder (notebooks/, service/, training/)
├── render.yaml                   # Deployment backend ke Render
├── .env.example                  # Scaffold lama (tidak dipakai runtime saat ini)
└── README.md
```

---

## Status Implementasi

| Komponen | Status | Catatan |
| --- | --- | --- |
| Landing page frontend | ✅ Selesai (statis) | Section lengkap; data produk masih lokal di `frontend/src/data/index.js`. |
| Integrasi frontend → backend | 🚧 Dalam penyelesaian | `ChatWidget` dan tombol "Bayar DP & Konfirmasi" belum memanggil API. Kontrak API sudah siap di `/api/docs`. |
| Katalog & pricing backend | ✅ Selesai | 9 produk, 14 kain, 8 metode cetak, 6 tier diskon. Satu sumber data & satu logika harga. |
| Estimasi pesanan + WhatsApp | ✅ Selesai | `POST /api/v1/orders/estimate` mengembalikan rincian `quote`, `formatted_message`, dan `whatsapp_url`. |
| AI Consultant RAG (kode) | ✅ Selesai | Agent, guardrail, memory, tools, RAG pipeline, dan fallback graceful. |
| Live ingest RAG | ⏳ Menunggu credential | Butuh `OPENAI_API_KEY`, `PINECONE_API_KEY`, `PINECONE_INDEX`. |
| PostgreSQL | ✅ Selesai (dengan fallback) | `npm run db:init` butuh `DATABASE_URL`; tanpa itu memakai katalog kanonik + JSON. |
| Health & readiness | ✅ Selesai | `/api/v1/health` (liveness) dan `/api/v1/health/ready` (cek database, timeout 2 detik). |
| Keamanan dasar | ✅ Selesai | Helmet, compression, rate limit, CORS aman, Swagger non-interaktif di production. |
| Deployment backend | ✅ Siap | Blueprint Render + Dockerfile non-root. |
| Deployment frontend | 🚧 Belum dikonfigurasi | Build menghasilkan `frontend/dist`; hosting publik belum disiapkan. |
| `ai-ml/` | 🚧 Placeholder | Belum ada notebook/model yang di-commit. |

---

## Teknologi & Pustaka

### Frontend

| Pustaka | Kegunaan |
| --- | --- |
| React 19 | Library UI |
| Vite 7 | Dev server & build |
| Tailwind CSS v4 | Styling dan design token |
| `lucide-react` | Ikon |

### Backend

| Pustaka | Kegunaan |
| --- | --- |
| Express 5 | HTTP server & routing |
| Joi | Validasi request |
| Swagger UI Express | Dokumentasi interaktif `/api/docs` |
| Helmet, Compression, Express Rate Limit | Keamanan & performa dasar |
| `ai` + `@ai-sdk/openai` | LLM chat, tool calling, streaming |
| `@pinecone-database/pinecone` | Vector database untuk RAG |
| `pg` | PostgreSQL (opsional) |
| Jest + native `fetch` | Pengujian otomatis endpoint & service |
| Nodemon | Auto-reload saat development |

---

## Sumber Data & Model AI

### Knowledge base RAG

- Lokasi: `backend/data/knowledge-base/` (3 dokumen Markdown).
  - `01-katalog-bahan-kain.md` — katalog bahan kain.
  - `02-sablon-bordir-size-chart.md` — sablon, bordir, dan size chart.
  - `03-sop-pemesanan-harga-indikatif.md` — SOP pemesanan, MOQ, dan tier diskon.
- Ingest memotong dokumen menjadi chunk, membuat embedding, lalu menyimpannya ke Pinecone.
- Namespace default: **`rag-docs`** (`PINECONE_NAMESPACE`), harus sama dengan namespace saat ingest dan saat runtime.

### Model AI

| Komponen | Default | Konfigurasi |
| --- | --- | --- |
| Chat LLM | `gpt-4o-mini` | `OPENAI_CHAT_MODEL` |
| Embedding | `text-embedding-3-small` (1536 dimensi) | `OPENAI_EMBEDDING_MODEL` |
| Vector index | Pinecone, metric cosine, dimension 1536 | `PINECONE_INDEX` |

Catatan:
- LLM dan embedding memakai **API terintegrasi OpenAI**, bukan model lokal.
- Tidak ada model custom yang dilatih/di-deploy saat ini; folder `ai-ml/` masih placeholder.
- Tanpa `OPENAI_API_KEY`, chat JSON tetap mengembalikan fallback `200` (`is_fallback: true`), sedangkan chat streaming mengembalikan `500` sampai key diisi.

### Sumber data katalog

- Data produk, bahan, MOQ, harga, dan tier diskon berasal dari data internal **KEN KONVEKSI** yang disetujui Owner.
- Sumber kebenaran tunggal: `backend/src/data/catalog.js`.
- Knowledge base Markdown adalah ringkasan untuk kebutuhan RAG, bukan sumber harga terpisah.
- Tidak ada dataset publik atau data pelanggan yang di-commit ke repository.

### Aset & model di Google Drive

Folder Google Drive untuk aset/model (placeholder — isi setelah file tersedia):

```text
https://drive.google.com/drive/folders/GANTI_DENGAN_FOLDER_ID
```

- Jika folder dibatasi, ajukan akses ke **`capstone@student.devacademy.id`**.
- Saat ini belum ada file model/aset besar yang diunggah; file model (`.h5`, `.pt`, `.pkl`, `.onnx`) dan dataset mentah memang di-ignore oleh `.gitignore`.

---

## Petunjuk Setup Environment

### Prasyarat

- **Node.js 22+** dan npm 10+ (backend memiliki `.nvmrc` berisi `22`).
- Git.
- Opsional: PostgreSQL 14+ untuk mode database persisten.
- Opsional: OpenAI API key dan Pinecone index untuk AI/RAG.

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
| `FRONTEND_URL` | Tidak | `http://localhost:5173` | Origin frontend yang diizinkan (pisahkan koma bila lebih dari satu). |
| `OPENAI_API_KEY` | Untuk AI | — | API key OpenAI. |
| `OPENAI_CHAT_MODEL` | Tidak | `gpt-4o-mini` | Model chat. |
| `OPENAI_EMBEDDING_MODEL` | Tidak | `text-embedding-3-small` | Model embedding RAG. |
| `PINECONE_API_KEY` | Untuk RAG | — | API key Pinecone. |
| `PINECONE_INDEX` | Untuk RAG | — | Nama index (dimension 1536, metric cosine). |
| `PINECONE_NAMESPACE` | Tidak | `rag-docs` | Namespace vektor. |
| `DATABASE_URL` | Tidak | — | Connection string PostgreSQL. Kosong = fallback JSON. |
| `OWNER_WHATSAPP_NUMBER` | Tidak | `6281338220515` | Nomor WhatsApp Owner untuk link pesanan. |

Daftar lengkap ada di `backend/.env.example` dan `backend/README.md`.

> **Catatan:** `.env.example` di root repository adalah scaffold lama (variabel Next.js/JWT) dan **tidak dipakai** oleh runtime saat ini. Gunakan `backend/.env.example`.

### 3. Setup frontend

```bash
cd ../frontend
npm ci
```

Frontend saat ini **tidak membutuhkan file `.env`** karena masih memakai data statis. Ketika integrasi API diaktifkan, buat `frontend/.env`:

```bash
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

---

## Cara Menjalankan Aplikasi

### Backend

```bash
cd backend
npm run dev      # development (nodemon)
# atau
npm start        # production-style
```

Backend berjalan di `http://localhost:5000`.

| Endpoint | Keterangan |
| --- | --- |
| `GET /api/v1/health` | Liveness ringan (status server & konfigurasi layanan). |
| `GET /api/v1/health/ready` | Readiness database (`200`/`503`). |
| `GET /api/v1/products` | Daftar produk; filter `?category=kaos\|polo\|kemeja\|jaket\|seragam\|totebag`. |
| `GET /api/v1/products/:slug` | Detail produk. |
| `GET /api/v1/fabrics` | Daftar bahan kain. |
| `POST /api/v1/orders/estimate` | Estimasi harga + `formatted_message` + `whatsapp_url`. |
| `POST /api/v1/chat` | AI Consultant (JSON atau streaming SSE). |
| `GET /api/docs` | Swagger UI interaktif. |
| `GET /api/docs.json` | Spesifikasi OpenAPI 3.0. |

Contoh cepat:

```bash
curl http://localhost:5000/api/v1/health
curl "http://localhost:5000/api/v1/products?category=kemeja"
```

### Frontend

```bash
cd frontend
npm run dev       # http://localhost:5173
npm run build     # output ke frontend/dist
npm run preview   # cek hasil build
```

### Menjalankan keduanya

Jalankan backend dan frontend di dua terminal terpisah. Backend secara default mengizinkan origin `http://localhost:5173` dan `http://localhost:4173`.

---

## Pengujian

### Backend

```bash
cd backend

npm test              # Jest: 42 test (API, pricing parity, RAG tools, security, OpenAPI)
npm run ingest:dry    # validasi knowledge base tanpa memanggil OpenAI/Pinecone
```

Perintah opsional yang membutuhkan credential:

```bash
npm run ingest        # embed & upsert ke Pinecone (butuh OpenAI + Pinecone)
npm run db:init       # buat schema & seed PostgreSQL (butuh DATABASE_URL)
```

Pengujian manual cepat:

1. Jalankan `npm run dev`.
2. Buka `http://localhost:5000/api/docs` lalu gunakan **Try it out**.
3. Atau uji `GET /api/v1/health`, `GET /api/v1/products?category=kaos`, dan `POST /api/v1/orders/estimate` (24 pcs `kemeja-pdl` + `american-drill` → total `Rp 3.210.000`).

### Frontend

Belum ada script test otomatis. Gunakan build sebagai pemeriksaan kompilasi:

```bash
cd frontend
npm run build
```

---

## Database & RAG (Opsional)

### PostgreSQL

- Isi `DATABASE_URL` di `backend/.env`, lalu jalankan `npm run db:init`.
- Schema tersedia di `backend/db/schema.sql`.
- Bila `DATABASE_URL` kosong atau koneksi gagal, katalog otomatis memakai katalog kanonik (`graceful fallback`), sedangkan persistensi `chat_history` hanya aktif saat `DATABASE_URL` dikonfigurasi.

### RAG

- `npm run ingest:dry` aman dijalankan tanpa credential.
- `npm run ingest` membutuhkan `OPENAI_API_KEY`, `PINECONE_API_KEY`, dan `PINECONE_INDEX`.
- Index Pinecone: dimension **1536**, metric **cosine**, namespace **`rag-docs`**.

---

## Deployment & Alur Git

### Backend

- Blueprint Render tersedia di `render.yaml`:
  - Root directory: `backend`
  - Build: `npm ci`
  - Start: `npm start`
  - Health check: `/api/v1/health/ready`
  - Node: `22`
- Docker:

  ```bash
  cd backend
  docker build -t ken-konveksi-backend .
  docker run -p 5000:5000 --env-file .env ken-konveksi-backend
  ```

  Image memakai `node:22-alpine`, hanya dependensi produksi, dan berjalan sebagai user non-root.

- Isi credential (`OPENAI_API_KEY`, `PINECONE_*`, `DATABASE_URL`, `FRONTEND_URL`) melalui dashboard Render.

### Frontend

- Build: `npm run build` → `frontend/dist`.
- Deployment publik frontend **belum dikonfigurasi** pada repository ini.
- Setelah frontend di-deploy, tambahkan domainnya ke `FRONTEND_URL` backend agar CORS mengizinkan.

### Alur branch tim

Branch yang tersedia: `main`, `backend`, `frontend`, `ai-ml`, `data`, `testing`.

- Pengembangan dilakukan di branch fitur masing-masing (`backend`, `frontend`, `ai-ml`, `data`, `testing`).
- Perubahan diintegrasikan ke `main` setelah review.
- Pekerjaan backend terbaru berada di branch **`backend`**; `main` belum tentu memuat seluruh perubahan tersebut.
- Jangan commit file `.env`, `node_modules/`, `dist/`, `coverage/`, atau data pelanggan.

---

## Dokumentasi Tambahan

- `backend/README.md` — setup backend, environment variables, kontrak API, panduan integrasi frontend (Axios), database, dan deployment.
- `frontend/README.md` — stack, struktur, dan design token frontend.
- `backend/data/knowledge-base/README.md` — format dokumen dan cara ingest knowledge base.
- `http://localhost:5000/api/docs` — dokumentasi API interaktif (Swagger UI).

---

## Lisensi & Kontak

Proyek ini dikembangkan untuk program **Asah 2026 (Dicoding × GoTo)** bersama mitra UMKM **KEN KONVEKSI**.

Untuk pertanyaan teknis, hubungi Tim A26-CS086 melalui repository GitHub:
`https://github.com/elwalad911/A26-CS086-Ken-Konveksi`
