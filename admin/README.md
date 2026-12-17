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
| `VITE_ADMIN_EMAIL` | `admin@kenkonveksi.com` | Email login admin. |
| `VITE_ADMIN_PASSWORD_HASH` | hash dari `admin123` | SHA-256 password. Buat dengan `npm run hash-password -- passwordKamu`. |
| `VITE_ADMIN_NAME` | `Admin` | Nama yang tampil di panel. |
| `VITE_STREAMLIT_URL` | `https://kendashboard.streamlit.app/?embed=true` | Dashboard analitik tim Data Science. |
| `VITE_WEBSITE_URL` | `http://localhost:5173` | Website publik (tombol "Lihat website" & tautan produk). |

## Login

Email + password. Akun demo bila `.env.local` belum diisi: `admin@kenkonveksi.com` / `admin123`.
Sesi berlaku 8 jam. Setelah 5 kali gagal, login dikunci 60 detik.

> Backend belum punya endpoint auth, jadi verifikasi masih di browser. Ini cukup untuk demo,
> tapi **belum aman untuk produksi**. Saat tim menambahkan `POST /auth/login`, cukup ganti
> fungsi `verify()` di `src/lib/auth.jsx`.

## Integrasi backend

| Fitur admin | Endpoint | Perilaku |
|---|---|---|
| Status backend | `GET /health` | Indikator di sidebar & dashboard. |
| Produk | `GET /products` | Katalog resmi, hanya baca (sumber: `backend/src/data/catalog.js`). |
| Bahan | `GET /fabrics` | Daftar bahan, kecocokan kategori, dan produk yang memakainya. |
| Catat pesanan | `POST /orders/estimate` | Total, diskon tier, DP 50%, dan lama pengerjaan dari `pricingService`. |

### Data yang disimpan di admin (localStorage)

Backend belum punya endpoint untuk data berikut, jadi untuk sementara disimpan di browser admin:

- **Pesanan**: status, riwayat, total final setelah deal, dan ekspor CSV.
- **Draft produk**: usulan produk baru dalam format `catalog.js`. Tombol **ikon kode** menyalin objeknya. Tempel ke array `PRODUCTS` di `backend/src/data/catalog.js`, tambahkan `id`, lalu jalankan `npm test`.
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
