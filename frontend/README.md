# frontend — KEN_KONVEKSI

Landing page konveksi kaos & seragam custom.
Stack: **React 19 · Vite · Tailwind CSS v4 · lucide-react**

## Menjalankan

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # output ke /dist
npm run preview   # cek hasil build
```

## Struktur

```
src/
├── assets/       gambar, ikon
├── components/   Navbar, Hero, Catalog, PreOrder, Tracking, ... (1 file = 1 section)
├── pages/        LandingPage.jsx — menyusun semua section
├── hooks/        useCountdown, useScrollSpy
├── data/         semua teks & data statis (produk, FAQ, testimoni, harga)
├── index.css     Tailwind + design token (@theme)
├── App.jsx
└── main.jsx
```

## Design token (src/index.css)

| Token | Warna | Pakai |
|---|---|---|
| `brand` | `#FF6A3D` | tombol utama, aksen |
| `ink` | `#121826` | teks utama |
| `muted` | `#5B6474` | teks sekunder |
| `navy` | `#0E1A2B` | section gelap |
| `cream` | `#FBF6EF` | background halaman |
| `line` | `#E7E1D8` | border |

Contoh pakai: `bg-brand`, `text-muted`, `border-line`, `bg-cream`.
