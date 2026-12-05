# frontend — Ken Konveksi

Landing page "Beranda" Ken Konveksi (Capstone Asah 2026 — A26-CS086).
Stack: **React 19 · Vite · Tailwind CSS v4 · lucide-react**

## Menjalankan

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # output ke /dist
npm run preview
```

## Struktur

```
public/
├── images/        foto produk (diekstrak dari desain, sudah dikompres)
├── logo.svg       logo KEN (path asli dari desain)
└── favicon.svg
src/
├── components/    1 file = 1 section (Navbar, Hero, Categories, Highlights,
│                  Catalog, Simulator, HowTo, Reviews, Faq, Footer, KenChat)
├── pages/         LandingPage.jsx — menyusun section + state bersama
│                  ProductDetailPage.jsx — detail produk pada /produk/:id
├── data/
│   ├── index.js   produk, FAQ, dan aturan harga
│   └── productDetails.js  deskripsi halaman detail produk
├── lib/estimate.js  hitung estimasi harga & buat link WhatsApp
├── hooks/         useCountdown
└── index.css      Tailwind + design token (@theme)
```

## Yang perlu diisi Owner

| Apa | Di mana |
|---|---|
| Nomor WhatsApp (format `628xxxxxxxxxx`) | `OWNER.whatsapp` di `src/data/index.js` |
| Tarif per produk (`price`), `null` = "Hubungi konveksi" | `PRODUCTS` |
| Opsi sablon/bordir & harganya | `PRINT_OPTIONS` |
| Tingkat potongan jumlah & lama pengerjaan | `DISCOUNTS`, `LEAD_TIMES` |
| Jadwal & slot Pre-Order Batch | `BATCH` |
| Ulasan pelanggan asli (sekarang placeholder) | `REVIEWS` |
| Kontak footer | `FOOTER_LINKS.KONTAK` |

Nilai di `PRINT_OPTIONS`, `DISCOUNTS`, `LEAD_TIMES`, dan jawaban FAQ selain nomor 1 adalah **contoh**, bukan tarif resmi.

## Design token

`paper #E4E3DF` · `surface #F1F0EC` · `ink #222222` · `muted #6E6D6A` · `rule #C7C6C2` · `night #0D1015`
Font: Instrument Serif (judul), Inter (isi), IBM Plex Mono (label & angka).
