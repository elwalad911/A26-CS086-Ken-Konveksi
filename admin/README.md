# admin — Ken Konveksi

Admin panel untuk Owner / admin Ken Konveksi (Capstone Asah 2026 — A26-CS086).
Stack sama dengan `frontend/`: **React 19 · Vite · Tailwind CSS v4 · lucide-react · axios**.

## Menjalankan

```bash
cd admin
npm install
cp .env.example .env.local   # lalu sesuaikan bila perlu
npm run dev                  # http://localhost:5174
npm run build                # output ke /dist
npm run preview
```

Jalankan backend lebih dulu (`cd ../backend && npm run dev`). Tanpa backend, katalog
dan bahan memakai snapshot offline, dan estimasi memakai hitungan lokal sementara.
Kedua mode ditandai jelas di UI.

> **CORS:** tambahkan origin admin ke `FRONTEND_URL` di `backend/.env`, misalnya
> `FRONTEND_URL=http://localhost:5173,http://localhost:5174`.

### Konfigurasi

| Variabel | Default | Keterangan |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000/api/v1` | Base URL backend (sama dengan frontend). |
| `VITE_API_BASE_URL` | `http://localhost:5000/api/v1` | Alias kompatibilitas untuk `VITE_API_URL`. |
| `VITE_STREAMLIT_URL` | `https://kendashboard.streamlit.app/?embed=true` | Dashboard analitik tim Data Science. |
| `VITE_WEBSITE_URL` | `http://localhost:5173` | Website publik (tombol "Lihat website" & tautan produk). |

## Login

Autentikasi sepenuhnya ditangani backend:

- `POST /api/v1/auth/login` — verifikasi email/password dan memasang cookie HttpOnly `ken_dashboard_token` (berlaku 7 hari).
- `GET /api/v1/auth/me` — memeriksa sesi aktif saat halaman dimuat ulang.
- `POST /api/v1/auth/logout` — menghapus cookie sesi.

Token tidak disimpan di `localStorage`/`sessionStorage`. Pastikan migration Supabase di `backend/db/migrations/` sudah diterapkan, backend dikonfigurasi dengan `DATABASE_URL` dan `AUTH_SECRET`, lalu buat akun admin awal dari `SEED_ADMIN_EMAIL` serta `SEED_ADMIN_PASSWORD` dengan `npm run db:seed-admin` (atau `npm run db:init` yang juga seed katalog).

## Integrasi backend

| Fitur admin | Endpoint | Perilaku |
|---|---|---|
| Status backend | `GET /health` | Indikator di sidebar & dashboard. |
| Produk | `GET /products` | Katalog live dari tabel Supabase (fallback kanonik `backend/src/data/catalog.js` bila DB kosong/gagal). |
| Bahan | `GET /fabrics` | Daftar bahan, kecocokan kategori, dan produk yang memakainya. |
| Catat pesanan | `POST /orders/estimate` | Total, diskon tier, DP 50%, dan lama pengerjaan dari `pricingService`. |

### Data yang disimpan di admin (localStorage)

Backend belum punya endpoint untuk data berikut, jadi untuk sementara disimpan di browser admin:

- **Pesanan**: status, riwayat, total final setelah deal, dan ekspor CSV.
- **Draft produk**: usulan produk baru dalam format `catalog.js`. Tombol **ikon kode** menyalin objeknya untuk bahan seed/fallback; katalog live tetap dikelola di tabel `products` Supabase lewat migration/seed.
- **Our Work**: foto hasil produksi.

Semua akses data ada di `src/lib/store.js`. Bila backend menambah endpoint, cukup ubah file itu.

## Struktur

```
public/            logo.svg, favicon.svg, images/ (sama dengan frontend)
src/
├── components/    Layout (sidebar + menu user), ui (Btn, Eyebrow, Heading, Drawer, …)
├── context/       CatalogContext.jsx  fetch produk + bahan + health, fallback offline
├── data/          fallbackCatalog.js  salinan snapshot dari frontend
├── lib/
│   ├── api.js            axios client (pola sama dengan frontend)
│   ├── auth.jsx          login / logout / sesi
│   ├── store.js          data khusus admin (localStorage)
│   ├── catalogExport.js  draft → objek catalog.js
│   ├── router.jsx        router hash (#/orders) tanpa dependensi
│   ├── config.js, format.js
├── pages/         Login, Dashboard, Orders, Products, ProductForm, Fabrics, OurWork, Analytics
├── App.jsx        routing + proteksi login
└── index.css      Tailwind + design token (sama dengan frontend)
```

## Design token

Mengikuti `frontend/src/index.css`: `paper #E4E3DF` · `surface #F1F0EC` · `ink #222222` · `muted #6E6D6A` · `rule #C7C6C2` · `night #0D1015`.
Font: Instrument Serif (judul), Inter (isi), IBM Plex Mono (label & angka).
Tambahan khusus admin: warna status pesanan (`ok`, `warn`, `bad`, `info`, `ship`).
