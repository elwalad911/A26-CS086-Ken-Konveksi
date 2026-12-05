// Teks & data statis non-katalog. Data produk/bahan/harga berasal dari API
// backend (lihat src/context/CatalogContext.jsx dan src/lib/api.js).

export const OWNER = {
  // Format internasional tanpa "+", dipakai untuk tombol WhatsApp.
  whatsapp: '6281338220515',
}

export const NAV = [
  { label: 'Produk', href: '#produk' },
  { label: 'Kategori', menu: ['Kaos', 'Polo', 'Kemeja', 'Jaket', 'Seragam', 'Totebag'] },
  { label: 'Simulasi Pesanan', href: '#simulasi' },
  { label: 'Pre-Order', href: '#pre-order' },
  { label: 'Portofolio', href: '#katalog' },
]

export const HERO_FEATURES = [
  { icon: 'Shirt', title: 'Produksi kustom', text: 'Pilih model & bahan sesuai kebutuhan tim.' },
  { icon: 'MessageSquare', title: 'Tanya Ken', text: 'Asisten AI untuk bahan, ukuran, dan harga.' },
  { icon: 'FileText', title: 'Estimasi instan', text: 'Hitung perkiraan harga langsung dari server.' },
  { icon: 'MessageCircle', title: 'Kirim ke WhatsApp', text: 'Draf pesanan langsung ke Owner.' },
]

export const COLORS = [
  { name: 'Hitam', hex: '#222222' },
  { name: 'Putih', hex: '#F1F0EC' },
  { name: 'Abu', hex: '#8C8C8C' },
]
export const SIZES = ['S', 'M', 'L', 'XL', 'XXL']
export const DEFAULT_QTY = { S: 0, M: 20, L: 20, XL: 10, XXL: 0 }

export const BATCH = { closes: '2026-12-14T23:59:59+07:00', filled: 312, total: 500 }

export const STEPS = [
  { title: 'Pilih produk', text: 'Lihat katalog atau tanya Ken soal bahan dan model.' },
  { title: 'Isi simulasi', text: 'Tentukan bahan, ukuran, dan jumlah. Estimasi harga dihitung server.' },
  { title: 'Kirim ke WhatsApp', text: 'Draf pesanan terkirim ke Owner. Lampirkan desainmu di chat.' },
  { title: 'Konfirmasi & produksi', text: 'Owner mengonfirmasi harga final dan DP, lalu pesanan dijahit.' },
]
export const ASSURANCES = ['Tanpa pembayaran di website', 'Harga final dikonfirmasi Owner', 'Data pesanan tidak disimpan']

export const REVIEW_PLACEHOLDER = '"Tempat ulasan asli pelanggan. Ganti teks ini dengan ulasan yang sudah diizinkan pelanggan untuk ditampilkan."'
export const REVIEWS = [
  { tag: 'JAHITAN RAPI', ref: 'kemeja-pdh' },
  { tag: 'SESUAI PESANAN', ref: 'hoodie' },
  { tag: 'TEPAT WAKTU', ref: 'kaos-oblong' },
].map((review) => ({
  ...review,
  text: REVIEW_PLACEHOLDER,
  name: 'Nama pelanggan',
  meta: `Instansi / komunitas - ${review.ref}`,
}))

export const FAQS = [
  { q: 'Berapa minimal order?', a: 'Minimal 12 pcs per desain. Ukuran dan warna boleh dicampur dalam satu pesanan.' },
  { q: 'Berapa lama proses produksinya?', a: 'Perkiraan 7-10 hari kerja untuk 50 pcs. Waktu pasti dikonfirmasi Owner setelah desain dan jumlah final.' },
  { q: 'Apakah bisa dibantu desain?', a: 'Bisa. Kirim desain atau idemu lewat WhatsApp, Owner bantu hitungkan dan arahkan.' },
  { q: 'Bahan apa saja yang tersedia?', a: 'Katalog bahan lengkap (Combed, Lacoste, Drill, Ripstop, Fleece, Taslan, Dryfit, Canvas) bisa dilihat di katalog. Tanya Ken untuk rekomendasi.' },
  { q: 'Bagaimana sistem pembayarannya?', a: 'Tidak ada pembayaran di website. Harga final dan DP dikonfirmasi Owner lewat WhatsApp.' },
  { q: 'Apakah harga di website sudah final?', a: 'Belum. Estimasi dihitung dari tarif katalog; harga final dikonfirmasi Owner.' },
  { q: 'Format file desain apa yang diterima?', a: 'Umumnya PNG atau PDF beresolusi tinggi. Lampirkan lewat chat WhatsApp, Owner akan memastikan formatnya sesuai.' },
  { q: 'Apakah bisa kirim ke luar kota?', a: 'Bisa. Ongkir dihitung dan dikonfirmasi Owner bersama harga final.' },
]

export const FOOTER_LINKS = {
  PRODUK: [
    'Kaos & Polo',
    'Kemeja PDH & PDL',
    'Hoodie & Jaket',
    'Jersey & Wearpack',
    'Lihat semua produk',
  ],
  BANTUAN: [
    'Simulasi pesanan',
    'Tanya Ken',
    'FAQ',
    'Cara pesan',
  ],
  KONTAK: [
    'WhatsApp: 0813 3822 0515',
    'Instagram: @kenkonveksi',
    'Alamat workshop: Jl. Pulau Misol Gang.1, No.20F, Denpasar Barat, Bali',
    'Jam operasional: 08.00 AM-20.00 PM',
  ],
}
