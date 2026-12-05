# frontend — Ken Konveksi

Landing page "Beranda" Ken Konveksi (Capstone Asah 2026 — A26-CS086).
Stack: **React 19 · Vite · Tailwind CSS v4 · lucide-react · axios**

## Menjalankan

```bash
npm install
cp .env.example .env.local   # lalu sesuaikan bila perlu
npm run dev                  # http://localhost:5173
npm run build                # output ke /dist
npm run preview
```

Backend harus berjalan agar katalog, estimasi, dan chat aktif. Jalankan backend
lebih dulu (`cd ../backend && node src/app.js`), lalu frontend.

### Konfigurasi API

| Variabel | Default | Keterangan |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000/api/v1` | Base URL backend Ken Konveksi. |

`.env.example` berisi contoh nilainya. `VITE_API_BASE_URL` juga masih dibaca
sebagai alias agar kompatibel dengan contoh di `backend/README.md`.

Jika backend tidak dapat dihubungi, katalog memakai snapshot kanonik offline
(`src/data/fallbackCatalog.js`) dan simulator memakai hitungan lokal sementara.
Kedua mode fallback ditandai jelas di UI; harga final tetap dari Owner.

## Integrasi backend

| Fitur | Endpoint | Perilaku |
|---|---|---|
| Katalog | `GET /products`, `GET /products/:slug` | Slug backend (`kaos-oblong`, `kemeja-pdl`, `hoodie`, …) menjadi identitas utama produk. |
| Bahan | `GET /fabrics` | Nama, karakteristik, ketebalan, dan harga bahan. |
| Estimasi | `POST /orders/estimate` | Harga satuan, metode cetak, diskon bertingkat (5/10/15/20%), total, DP 50%, dan tautan WhatsApp dari server. |
| Chat | `POST /chat` | `session_id` disimpan di `localStorage`; respons `is_fallback` dan `guardrail_rejected` ditandai di UI. |

Ringkasan kontrak lengkap ada di `backend/README.md` bagian 5; sumber harga
kanonik ada di `backend/src/data/catalog.js`.

## Struktur

```
public/
├── images/        foto produk (diekstrak dari desain, sudah dikompres)
├── logo.svg       logo KEN (path asli dari desain)
└── favicon.svg
src/
├── components/    1 file = 1 section (Navbar, Hero, Categories, Highlights,
│                  Catalog, Simulator, HowTo, Reviews, Faq, Footer, KenChat)
├── context/
│   └── CatalogContext.jsx  fetch produk + bahan, mapping ke model UI,
│                           fallback offline, getProduct/getFabric
├── pages/         LandingPage.jsx — menyusun section + state bersama
│                  ProductDetailPage.jsx — detail produk pada /produk/:slug
├── data/
│   ├── index.js            konten statis non-katalog (FAQ, batch, ulasan, …)
│   └── fallbackCatalog.js  snapshot kanonik untuk mode offline
├── lib/
│   ├── api.js      axios client + seluruh pemanggilan API backend
│   └── estimate.js format harga, fallbackQuote, pesan & link WhatsApp
├── hooks/         useCountdown
├── App.jsx        routing / dan /produk/:slug (+ pemetaan URL PR lama)
└── index.css      Tailwind + design token (@theme)
```

## Yang perlu diisi Owner

| Apa | Di mana |
|---|---|
| Nomor WhatsApp (format `628xxxxxxxxxx`) | `OWNER.whatsapp` di `src/data/index.js` |
| Jadwal & slot Pre-Order Batch | `BATCH` di `src/data/index.js` |
| Ulasan pelanggan asli (sekarang placeholder) | `REVIEWS` di `src/data/index.js` |
| Kontak footer | `FOOTER_LINKS.KONTAK` di `src/data/index.js` |
| Katalog, bahan, tarif, diskon, lama pengerjaan | `backend/src/data/catalog.js` (bukan lagi di frontend) |

## Design token

`paper #E4E3DF` · `surface #F1F0EC` · `ink #222222` · `muted #6E6D6A` · `rule #C7C6C2` · `night #0D1015`
Font: Instrument Serif (judul), Inter (isi), IBM Plex Mono (label & angka).
