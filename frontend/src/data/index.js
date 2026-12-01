export const rp = (n) => 'Rp ' + n.toLocaleString('id-ID')

export const NAV = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'katalog', label: 'Katalog' },
  { id: 'pre-order', label: 'Pre-Order' },
  { id: 'lacak', label: 'Lacak Pesanan' },
  { id: 'portofolio', label: 'Portfolio' },
  { id: 'faq', label: 'FAQ' },
]

export const TRUSTED = ['HIMATIF', 'BEM UNIVERSITAS', 'KOPI SENJA', 'FUTSAL CLUB', 'PT ARSA', 'KOMUNITAS LARI']

export const STATS = [
  { value: '1.200+', label: 'Klien puas' },
  { value: '85rb+', label: 'Pcs diproduksi' },
  { value: '4.9/5', label: 'Rating Google' },
]

export const FEATURES = [
  { icon: 'Shirt', title: 'Bahan Premium', bg: '#FFF1EB', color: '#FF6A3D',
    text: 'Cotton combed 24s/30s, lacoste, fleece, drill & american drill pilihan.' },
  { icon: 'Palette', title: 'Gratis Desain', bg: '#EEF0FF', color: '#4C3D8F',
    text: 'Tim desain bantu buatkan mockup sampai kamu puas, tanpa biaya.' },
  { icon: 'Users', title: 'Min. Order 12 pcs', bg: '#E8F5EC', color: '#16A34A',
    text: 'Cocok untuk komunitas kecil, kelas, maupun brand yang baru mulai.' },
  { icon: 'ShieldCheck', title: 'Garansi Jahitan', bg: '#FEF3C7', color: '#B45309',
    text: 'Ada cacat produksi? Kami ganti baru. Gratis, tanpa ribet.' },
]

export const CATEGORIES = ['Semua', 'Kaos', 'Polo', 'Hoodie', 'Kemeja PDH', 'Jaket', 'Jersey', 'Aksesoris']

export const PRODUCTS = [
  { id: 1, name: 'Kaos Custom Cotton Combed 30s', cat: 'Kaos', badge: 'Best Seller', rating: 4.9, reviews: '120+', price: 65000,
    bg: '#F6E6D8', art: 'tee', color: '#C8441A', swatches: ['#121826', '#FFFFFF', '#C8281E', '#1E3A8A'] },
  { id: 2, name: 'Polo Shirt Lacoste CVC', cat: 'Polo', badge: 'Bordir Logo', rating: 4.8, reviews: '120+', price: 95000,
    bg: '#DFE5F4', art: 'polo', color: '#1E3A8A', swatches: ['#1E3A8A', '#FFFFFF', '#16A34A'] },
  { id: 3, name: 'Hoodie Fleece Premium 280gsm', cat: 'Hoodie', badge: 'Pre-Order', hot: true, rating: 4.9, reviews: '120+', price: 165000,
    bg: '#E6E0F5', art: 'hoodie', color: '#4C3D8F', swatches: ['#4C3D8F', '#121826', '#9AA6B8'] },
  { id: 4, name: 'Kemeja PDH American Drill', cat: 'Kemeja PDH', badge: 'Organisasi', rating: 4.8, reviews: '120+', price: 145000,
    bg: '#E3EDE5', art: 'shirt', color: '#2F5D46', swatches: ['#2F5D46', '#121826', '#B45309'] },
  { id: 5, name: 'Jaket Bomber Taslan', cat: 'Jaket', badge: 'Baru', rating: 4.7, reviews: '120+', price: 185000,
    bg: '#F6E2DA', art: 'jacket', color: '#A63A1B', swatches: ['#A63A1B', '#121826', '#2F5D46'] },
  { id: 6, name: 'Jersey Printing Full Sublim', cat: 'Jersey', badge: 'Full Print', rating: 4.9, reviews: '120+', price: 110000,
    bg: '#DCEDF4', art: 'jersey', color: '#0369A1', swatches: ['#0369A1', '#C8281E', '#FACC15'] },
  { id: 7, name: 'Totebag Kanvas Custom', cat: 'Aksesoris', badge: 'Merch', rating: 4.8, reviews: '120+', price: 35000,
    bg: '#F3EBDD', art: 'bag', color: '#B08D57', swatches: ['#E8DCC0', '#121826'] },
  { id: 8, name: 'Topi Baseball Bordir', cat: 'Aksesoris', badge: 'Bordir', rating: 4.7, reviews: '120+', price: 45000,
    bg: '#F0E2E0', art: 'cap', color: '#8B1A1A', swatches: ['#8B1A1A', '#121826'] },
]

export const BATCH = { no: 12, closes: '2026-12-14T23:59:59+07:00', closesLabel: '14 Des 2026', filled: 312, total: 500 }

export const STEPS = [
  { icon: 'Shirt', title: 'Pilih Produk', text: 'Tentukan model, bahan & warna' },
  { icon: 'Upload', title: 'Upload Desain', text: 'Kirim file / minta dibuatkan' },
  { icon: 'PencilLine', title: 'Isi Ukuran', text: 'Atur jumlah per size S–XXL' },
  { icon: 'CreditCard', title: 'Bayar DP 50%', text: 'Transfer, QRIS, atau e-wallet' },
  { icon: 'Scissors', title: 'Produksi', text: 'Potong, jahit, sablon & QC' },
  { icon: 'Truck', title: 'Dikirim', text: 'Pelunasan lalu kirim ke alamat' },
]

export const ORDER_PRODUCTS = [
  { name: 'Kaos Cotton Combed 30s', price: 65000 },
  { name: 'Polo Lacoste CVC', price: 95000 },
  { name: 'Hoodie Fleece 280gsm', price: 165000 },
  { name: 'Kemeja PDH American Drill', price: 145000 },
  { name: 'Jersey Printing Full Sublim', price: 110000 },
]
export const ORDER_COLORS = ['Hitam', 'Putih', 'Merah', 'Biru Navy', 'Hijau Botol']
export const ORDER_PRINTS = [
  { name: 'Plastisol – 1 titik (A4)', short: 'Sablon plastisol A4', extra: 0 },
  { name: 'Plastisol – 2 titik', short: 'Sablon plastisol 2 titik', extra: 5000 },
  { name: 'DTF – Full color', short: 'Sablon DTF full color', extra: 8000 },
  { name: 'Bordir logo', short: 'Bordir logo', extra: 15000 },
]
export const SIZES = ['S', 'M', 'L', 'XL', 'XXL']
export const PAYMENTS = ['QRIS', 'BCA', 'Mandiri', 'GoPay', 'OVO']
export const SHIPPING = 45000
export const BULK = { minQty: 24, perPcs: 5000 }
export const ETA = '18 – 22 Des 2026'

export const TRACKING = {
  code: 'KK-2481',
  summary: '34 pcs • Kaos Cotton 30s Hitam • HIMATIF',
  progress: 70,
  steps: [
    { title: 'Pesanan Dikonfirmasi', note: '2 Des, 10:24 • DP 50% diterima', state: 'done' },
    { title: 'Desain Disetujui', note: '3 Des, 15:02 • Mockup final v2', state: 'done' },
    { title: 'Proses Potong & Jahit', note: '5 Des • 34 pcs sedang dijahit', state: 'active' },
    { title: 'Sablon & Quality Control', note: 'Estimasi 9 Des', state: 'todo' },
    { title: 'Siap Dikirim', note: 'Estimasi 11 Des • via JNE/Sicepat', state: 'todo' },
  ],
}

export const PORTFOLIO = [
  { title: 'PDH BEM 2026', meta: 'Kemeja PDH • 120 pcs', bg: '#DDE9DF', art: 'shirt', color: '#2F5D46', cls: 'row-span-2' },
  { title: 'Kaos Komunitas Lari', meta: 'Dry-fit • 250 pcs', bg: '#FFD9C9', art: 'tee', color: '#0E1A2B' },
  { title: 'Hoodie Angkatan', meta: 'Fleece • 86 pcs', bg: '#E4DFF5', art: 'hoodie', color: '#4C3D8F' },
  { title: 'Jersey Futsal', meta: 'Full print • 40 set', bg: '#D9EBF3', art: 'jersey', color: '#0369A1', cls: 'row-span-2' },
]

export const TESTIMONIALS = [
  { name: 'Rizky A.', role: 'Ketua HIMATIF', initial: 'R', avatar: '#6366F1',
    text: 'PDH 80 pcs rapi banget, jahitan kuat, dan bordir logonya detail. Proses pre-order juga transparan, tiap tahap dapat update.' },
  { name: 'Salsa N.', role: 'Owner Kopi Senja', initial: 'S', avatar: '#F59E0B', dark: true,
    text: 'Bikin kaos & apron buat seragam kafe. Desainnya dibantu sampai jadi, harga masuk akal. Repeat order pasti!' },
  { name: 'Dimas P.', role: 'Kapten Futsal Club', initial: 'D', avatar: '#10B981',
    text: 'Jersey full print warnanya tajam, bahannya adem. Chatbot-nya juga fast response pas tanya size chart jam 11 malam 😅' },
]

export const FAQS = [
  { q: 'Berapa minimal order di KEN_KONVEKSI?', a: 'Minimal order 12 pcs per desain. Ukuran dan warna boleh dicampur dalam satu desain.' },
  { q: 'Berapa lama proses produksinya?', a: 'Estimasi 7–14 hari kerja setelah DP masuk dan desain disetujui, tergantung jumlah dan jenis produk.' },
  { q: 'Apakah bisa minta dibuatkan desain?', a: 'Bisa. Tim desain kami membuatkan mockup gratis sampai kamu puas.' },
  { q: 'Bahan apa saja yang tersedia?', a: 'Cotton combed 24s/30s, lacoste, fleece, drill, dan american drill.' },
  { q: 'Bagaimana sistem pembayaran pre-order?', a: 'DP 50% saat konfirmasi, pelunasan sebelum pengiriman. Bisa lewat transfer, QRIS, atau e-wallet.' },
  { q: 'Apakah bisa kirim ke luar kota?', a: 'Bisa, kami kirim ke seluruh Indonesia lewat JNE atau SiCepat.' },
]

export const FOOTER = {
  Produk: ['Kaos', 'Polo', 'Hoodie', 'Kemeja PDH', 'Jersey', 'Merchandise'],
  Layanan: ['Pre-Order', 'Lacak Pesanan', 'Desain Gratis', 'Size Chart', 'Ken AI Chat'],
}
export const CONTACT = [
  { icon: 'MapPin', text: 'Jl. Merdeka No. 12, Kota Anda' },
  { icon: 'Phone', text: '0812-3456-7890' },
  { icon: 'Mail', text: 'halo@kenkonveksi.id' },
  { icon: 'Clock', text: 'Senin–Sabtu, 08.00–17.00' },
]
