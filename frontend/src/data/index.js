// Seluruh teks & data statis ada di sini. Data katalog masih contoh (lihat catatan di footer desain).

export const OWNER = {
  // Isi nomor WhatsApp Owner dengan format internasional tanpa "+", mis. '6281234567890'.
  // Kalau kosong, tombol WhatsApp membuka wa.me tanpa nomor (pengguna memilih kontak sendiri).
  whatsapp: '6281338220515',
}

export const NAV = [
  { label: 'Produk', href: '#produk' },
  { label: 'Kategori', menu: ['Kemeja', 'Celana', 'Jaket'] },
  { label: 'Simulasi Pesanan', href: '#simulasi' },
  { label: 'Pre-Order', href: '#pre-order' },
  { label: 'Portofolio', href: '#katalog' },
]

export const HERO_FEATURES = [
  { icon: 'Shirt', title: 'Produksi kustom', text: 'Pilih model & bahan sesuai kebutuhan tim.' },
  { icon: 'MessageSquare', title: 'Tanya Ken', text: 'Asisten otomatis untuk bahan & ukuran.' },
  { icon: 'FileText', title: 'Estimasi instan', text: 'Hitung perkiraan harga tanpa menunggu.' },
  { icon: 'MessageCircle', title: 'Kirim ke WhatsApp', text: 'Draf pesanan langsung ke Owner.' },
]

export const CATEGORIES = [
  { name: 'Kemeja', models: 6, text: 'PDH, seragam, lengan panjang/pendek', img: 'shirt-white.jpg' },
  { name: 'Celana', models: 18, text: 'carpenter, chinos, boardshort, jeans', img: 'pants-carpenter.jpg' },
  { name: 'Jaket', models: 6, text: 'hoodie, windbreaker, kerah tinggi', img: 'hoodie.jpg' },
]

export const CATEGORY_COUNTS = { Semua: 30, Kemeja: 6, Celana: 18, Jaket: 6 }

// price: rentang tarif produksi historis per pcs (rupiah). null = "Hubungi konveksi".
export const PRODUCTS = [
  { id: 'PR029', name: 'Kemeja PDH', cat: 'Kemeja', material: 'American Drill', price: null, img: 'shirt-white.jpg' },
  { id: 'PR027', name: 'Kemeja Lengan Panjang', cat: 'Kemeja', material: 'American Drill', price: [130000, 135000], img: 'shirt-black.jpg' },
  { id: 'PR030', name: 'Jaket Hoodie', cat: 'Jaket', material: 'Fleece', price: [130000, 130000], img: 'hoodie.jpg' },
  { id: 'PR009', name: 'Jaket Windbreaker', cat: 'Jaket', material: 'Parachute', price: [120000, 130000], img: 'windbreaker.jpg' },
  { id: 'PR001', name: 'Celana Carpenter', cat: 'Celana', material: 'Canvas', price: [75000, 75000], img: 'pants-carpenter.jpg' },
  { id: 'PR033', name: 'Celana Chinos', cat: 'Celana', material: 'Twill', price: null, img: 'chinos.jpg' },
]

export const MATERIAL_INFO = {
  'American Drill': 'Kuat, tebal, tidak mudah sobek, warna tegas. Cocok untuk PDH/PDL dan seragam lapangan.',
  Fleece: 'Lembut di bagian dalam, hangat, dan tidak mudah melar. Cocok untuk hoodie.',
  Parachute: 'Ringan dan licin, tahan angin. Cocok untuk windbreaker.',
  Canvas: 'Tebal dan kokoh, tahan pemakaian kerja. Cocok untuk celana carpenter.',
  Twill: 'Anyaman diagonal yang jatuh rapi dan nyaman dipakai harian.',
}

// Opsi & aturan harga — CONTOH, sesuaikan dengan tarif Owner.
export const PRINT_OPTIONS = [
  { label: 'Tanpa sablon / bordir', extra: 0, short: 'Tanpa sablon / bordir' },
  { label: 'Bordir logo dada', extra: 12000, short: 'Bordir logo dada' },
]
export const COLORS = [
  { name: 'Hitam', hex: '#222222' },
  { name: 'Putih', hex: '#F1F0EC' },
  { name: 'Abu', hex: '#8C8C8C' },
]
export const SIZES = ['S', 'M', 'L', 'XL', 'XXL']
export const MIN_ORDER = 12
export const DISCOUNTS = [{ min: 50, max: 99, pct: 8 }]
export const LEAD_TIMES = [
  { max: 49, text: '5–7 hari kerja' },
  { max: 99, text: '7–10 hari kerja' },
  { max: Infinity, text: '10–14 hari kerja' },
]
export const DEFAULT_QTY = { S: 0, M: 20, L: 20, XL: 10, XXL: 0 }

export const BATCH = { closes: '2026-12-14T23:59:59+07:00', filled: 312, total: 500 }

export const STEPS = [
  { title: 'Pilih produk', text: 'Lihat katalog atau tanya Ken soal bahan dan model.' },
  { title: 'Isi simulasi', text: 'Tentukan bahan, ukuran, dan jumlah. Perkiraan harga muncul otomatis.' },
  { title: 'Kirim ke WhatsApp', text: 'Draf pesanan terkirim ke Owner. Lampirkan desainmu di chat.' },
  { title: 'Konfirmasi & produksi', text: 'Owner mengonfirmasi harga final dan DP, lalu pesanan dijahit.' },
]
export const ASSURANCES = ['Tanpa pembayaran di website', 'Harga final dikonfirmasi Owner', 'Data pesanan tidak disimpan']

export const REVIEW_PLACEHOLDER = '“Tempat ulasan asli pelanggan. Ganti teks ini dengan ulasan yang sudah diizinkan pelanggan untuk ditampilkan.”'
export const REVIEWS = [
  { tag: 'JAHITAN RAPI', ref: 'PR029' },
  { tag: 'SESUAI PESANAN', ref: 'PR030' },
  { tag: 'TEPAT WAKTU', ref: 'PR001' },
].map((r) => ({ ...r, text: REVIEW_PLACEHOLDER, name: 'Nama pelanggan', meta: `Instansi / komunitas · ${r.ref}` }))

export const FAQS = [
  { q: 'Berapa minimal order?', a: 'Minimal 12 pcs per desain. Ukuran dan warna boleh dicampur dalam satu pesanan.' },
  { q: 'Berapa lama proses produksinya?', a: 'Perkiraan 7–10 hari kerja untuk 50 pcs. Waktu pasti dikonfirmasi Owner setelah desain dan jumlah final.' },
  { q: 'Apakah bisa dibantu desain?', a: 'Bisa. Kirim desain atau idemu lewat WhatsApp, Owner bantu hitungkan dan arahkan.' },
  { q: 'Bahan apa saja yang tersedia?', a: 'Di katalog saat ini: American Drill, Fleece, Parachute, Canvas, dan Twill. Tanya Ken untuk rekomendasi bahan.' },
  { q: 'Bagaimana sistem pembayarannya?', a: 'Tidak ada pembayaran di website. Harga final dan DP dikonfirmasi Owner lewat WhatsApp.' },
  { q: 'Apakah harga di website sudah final?', a: 'Belum. Harga di website adalah perkiraan dari tarif produksi historis; harga final dikonfirmasi Owner.' },
  { q: 'Format file desain apa yang diterima?', a: 'Umumnya PNG atau PDF beresolusi tinggi. Lampirkan lewat chat WhatsApp, Owner akan memastikan formatnya sesuai.' },
  { q: 'Apakah bisa kirim ke luar kota?', a: 'Bisa. Ongkir dihitung dan dikonfirmasi Owner bersama harga final.' },
]

export const FOOTER_LINKS = {
  PRODUK: [
    'Kemeja (6 model)',
    'Celana (18 model)',
    'Jaket (6 model)',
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
};

