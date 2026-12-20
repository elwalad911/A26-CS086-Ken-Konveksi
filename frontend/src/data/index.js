// Teks & data statis non-katalog. Data produk/bahan/harga berasal dari API
// backend (lihat src/context/CatalogContext.jsx dan src/lib/api.js).

export const OWNER = {
  // Format internasional tanpa "+", dipakai untuk tombol WhatsApp.
  whatsapp: '6281338220515',
}

export const NAV = [
  { label: 'Produk', href: '#produk' },
  { label: 'Katalog', menu: ['Celana', 'Jaket', 'Kemeja'] },
  { label: 'Portofolio', href: '#portofolio' },
  { label: 'Simulasi Pesanan', href: '#simulasi' },
  { label: 'Cara Pesan', href: '#cara-pesan' },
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

export const STEPS = [
  { title: 'Pilih produk', text: 'Lihat katalog atau tanya Ken soal bahan dan model.' },
  { title: 'Isi simulasi', text: 'Tentukan bahan, ukuran, dan jumlah. Estimasi harga dihitung server.' },
  { title: 'Kirim ke WhatsApp', text: 'Draf pesanan terkirim ke Owner. Lampirkan desainmu di chat.' },
  { title: 'Konfirmasi & produksi', text: 'Owner mengonfirmasi harga final dan DP, lalu pesanan dijahit.' },
]
export const ASSURANCES = ['Tanpa pembayaran di website', 'Harga final dikonfirmasi Owner', 'Data pesanan tidak disimpan']


// 8 FAQ asli dataset DS (ai-ml/data/faq.csv).
export const FAQS = [
  {
    q: 'Berapa minimum pesanan custom?',
    a: 'Minimum 12 pcs per warna. Ukuran boleh dicampur dalam satu warna.',
  },
  {
    q: 'Bisa membeli produk yang sudah tersedia?',
    a: 'Bisa. Jumlah pembelian mengikuti stok yang tersedia.',
  },
  {
    q: 'Berapa lama pengerjaannya?',
    a: 'Untuk pesanan 12 pcs, perkiraannya sekitar dua minggu sejak pesanan disepakati. Tim konveksi akan mengonfirmasi jadwal sesuai antrean.',
  },
  {
    q: 'Apa yang perlu disiapkan untuk memesan?',
    a: 'Siapkan referensi model, jumlah per warna, ukuran, bahan, posisi bordir, dan tenggat. Tim konveksi akan membantu menyepakati sampel dan harga final melalui WhatsApp.',
  },
  {
    q: 'Bagaimana biaya bordir dihitung?',
    a: 'Estimasi jasa bordir Rp15.000/pcs. Biaya file Rp35.000 untuk tiap desain berbeda dan gratis pada pesanan di atas 100 pcs. Tarif jasa akhir mengikuti desain.',
  },
  {
    q: 'Bisa membawa kain sendiri?',
    a: 'Bisa. Sampaikan jenis kain dan jumlah pesanan agar tim konveksi dapat menghitung ongkos produksi.',
  },
  {
    q: 'Berapa perkiraan ongkos produksi untuk model celana pendek atau panjang?',
    a: 'Untuk model celana pendek atau panjang dengan kain dari pelanggan, perkiraan ongkos produksi sekitar Rp75.000–Rp95.000 per pcs, tergantung modelnya.',
  },
  {
    q: 'Apakah Shortpants sama dengan Boardshort?',
    a: 'Boardshort adalah celana pendek khusus aktivitas air yang terbuat dari bahan ringan dan cepat kering dengan pinggang tali serut, sedangkan short pants adalah istilah umum untuk celana pendek kasual harian berbahan kain lebih tebal (seperti katun atau denim) yang umumnya memakai kancing dan resleting.',
  },
]

export const FOOTER_LINKS = {
  PRODUK: [
    'Celana',
    'Jaket',
    'Kemeja',
    'Lihat semua produk',
  ],
  BANTUAN: [
    'Simulasi pesanan',
    'Tanya Ken',
    'Portofolio',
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
