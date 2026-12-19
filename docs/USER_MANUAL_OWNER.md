# Panduan Penggunaan Admin Panel — Owner KEN KONVEKSI

Panduan ini ditujukan untuk **Owner/PIC KEN KONVEKSI** yang akan memakai Admin Panel dan website publik. Tidak diperlukan pengetahuan teknis. Semua istilah teknis dijelaskan secara singkat di bagian akhir.

---

## 1. Apa yang Owner dapat?

Melalui proyek ini, KEN KONVEKSI memiliki:

1. **Website publik** — calon pelanggan dapat melihat katalog, bahan, contoh hasil produksi, menghitung estimasi harga, berkonsultasi dengan AI, lalu mengirim draf pesanan ke WhatsApp Owner.
2. **Admin Panel** — Owner dapat melihat ringkasan usaha, mencatat pesanan dari WhatsApp, mengubah status pesanan, menyimpan contoh hasil produksi, dan membuka dashboard analitik.
3. **AI Consultant "Tanya Ken"** — menjawab pertanyaan pelanggan seputar bahan, sablon/bordir, ukuran, MOQ, dan alur pemesanan berdasarkan panduan resmi Ken Konveksi.

Website **tidak menerima pembayaran**. Semua harga adalah estimasi. Harga final, DP, ongkir, dan jadwal produksi tetap dikonfirmasi Owner melalui WhatsApp.

---

## 2. Alamat Akses dan Akun

| Bagian | Alamat |
| --- | --- |
| Website publik (lokal) | `http://localhost:5173` |
| Admin Panel (lokal) | `http://localhost:5174` |
| Alamat produksi | Diberikan oleh tim developer setelah proses deploy |

**Akun admin** dibuat oleh tim developer melalui database backend. Tidak ada email atau password bawaan di dalam aplikasi. Jika Owner lupa password, hubungi developer untuk membuat ulang akun admin.

> Jangan membagikan password admin kepada siapa pun. Satu akun sebaiknya dipakai oleh Owner atau satu orang admin yang bertanggung jawab.

---

## 3. Masuk dan Keluar dari Admin Panel

### Masuk

1. Buka alamat Admin Panel.
2. Isi **Email** dan **Password**.
3. Klik **Masuk ke Admin Panel**.
4. Jika berhasil, Owner akan melihat halaman **Dashboard**.

Jika muncul pesan **"Email atau kata sandi salah"**, periksa kembali penulisan email dan password. Jika muncul pesan bahwa autentikasi belum dikonfigurasi, hubungi developer.

### Keluar

Klik tombol **Keluar** di bagian bawah menu samping. Selalu keluar setelah selesai memakai komputer bersama.

---

## 4. Mengenal Halaman Admin

Menu di sisi kiri:

| Menu | Fungsi |
| --- | --- |
| **Dashboard** | Ringkasan jumlah pesanan, status pesanan, produk, bahan, dan status backend. |
| **Pesanan** | Mencatat pesanan dari WhatsApp, mengubah status, mengekspor data, dan menghubungi pelanggan. |
| **Produk** | Melihat katalog resmi dari server dan mengelola draft produk baru. |
| **Tambah Produk** | Membuat draft produk baru untuk diteruskan ke tim developer. |
| **Bahan** | Melihat daftar bahan kain beserta karakteristik dan produk yang memakainya. |
| **Our Work** | Menyimpan foto contoh hasil produksi untuk portofolio. |
| **Analisis Usaha** | Membuka dashboard analitik dari tim Data Science (Streamlit). |

Di bagian bawah menu terdapat indikator **Backend terhubung/offline** dan tautan **Lihat website**.

---

## 5. Dashboard

Dashboard menampilkan:

- Jumlah pesanan yang tercatat.
- Jumlah pesanan berstatus **Menunggu Pembayaran**.
- Jumlah produk dan bahan yang tersedia di katalog server.
- Daftar pesanan terbaru.
- Alur status pesanan.
- Status backend, versi, dan environment.
- Pratinjau dashboard analitik.

Jika muncul peringatan **"Backend tidak terhubung"**, data katalog ditampilkan dari salinan sementara (snapshot). Hubungi developer atau nyalakan backend, lalu klik **Coba lagi**.

---

## 6. Mencatat Pesanan dari WhatsApp

Pesanan yang masuk melalui WhatsApp **tidak otomatis masuk** ke Admin Panel. Owner mencatatnya secara manual agar riwayat pesanan rapi.

### Langkah mencatat pesanan

1. Buka menu **Pesanan**.
2. Klik **Catat pesanan**.
3. Isi data:
   - Nama pemesan
   - Instansi/komunitas (opsional)
   - Nomor WhatsApp
   - Produk
   - Bahan
   - Jumlah
   - Rincian ukuran (contoh: `M:10, L:8, XL:6`)
   - Catatan (sablon, bordir, tenggat, dll.)
4. Klik **Simpan pesanan**.

Harga dan DP dihitung oleh server estimasi yang sama dengan website. Jika backend sedang offline, angka yang muncul bersifat sementara dan perlu dicek ulang.

### Mengubah status pesanan

Status yang tersedia:

1. **Menunggu Pembayaran**
2. **Diproses**
3. **Dikirim**
4. **Selesai**
5. **Dibatalkan**

Buka detail pesanan, pilih status baru, lalu klik **Simpan**. Setiap perubahan status tercatat di riwayat pesanan.

### Menghubungi pelanggan

Pada detail pesanan terdapat tombol **Chat WhatsApp** yang membuka percakapan dengan pesan status pesanan. Gunakan tombol **Salin rincian** untuk menyalin ringkasan pesanan.

### Mengekspor data

Klik **Ekspor CSV** di halaman Pesanan untuk mengunduh seluruh data pesanan. File CSV dapat dibuka di Excel atau Google Sheets.

### Menghapus pesanan

Klik **Hapus** pada detail pesanan. Tindakan ini tidak dapat dibatalkan. Pastikan data sudah diekspor bila masih diperlukan.

> **Penting:** data pesanan tersimpan di **browser** komputer yang dipakai (localStorage), bukan di server. Jika browser dibersihkan, memakai komputer lain, atau memakai mode incognito, data pesanan tidak akan terlihat. Biasakan mengekspor CSV secara berkala sebagai cadangan.

---

## 7. Produk dan Bahan

### Katalog server

Tab **Katalog server** menampilkan produk resmi yang dipakai website. Data ini berasal dari katalog backend dan bersifat **baca saja** di Admin Panel. Perubahan harga, deskripsi, atau produk resmi harus dilakukan oleh tim developer melalui katalog backend.

### Draft produk

Menu **Tambah Produk** dipakai untuk mengusulkan produk baru. Draft tersimpan di browser admin dan **belum otomatis tampil di website**. Setelah draft selesai:

1. Buka tab **Draft** di menu Produk.
2. Klik ikon kode untuk menyalin objek produk.
3. Kirim salinan tersebut ke tim developer untuk dimasukkan ke katalog resmi.

Foto yang diunggah pada draft juga tersimpan di browser. Untuk tampil di website, kirim file asli ke tim frontend.

### Bahan

Menu **Bahan** menampilkan daftar kain, ketebalan, karakteristik, kategori yang cocok, dan produk yang memakainya. Sama seperti produk, daftar ini bersifat baca saja.

---

## 8. Our Work (Portofolio)

Menu **Our Work** dipakai untuk menyimpan foto hasil produksi beserta judul, kategori, nama klien, jumlah, dan deskripsi.

- Klik **Simpan project** setelah mengisi form dan memilih foto.
- Gunakan ikon mata untuk menandai project sebagai **tampil** atau **draft**.
- Project dapat diedit atau dihapus.

> Saat ini data Our Work tersimpan di browser admin dan **belum otomatis muncul di website publik**. Sampaikan foto dan deskripsi kepada tim developer agar dimasukkan ke portofolio website.

---

## 9. Analisis Usaha

Menu **Analisis Usaha** menampilkan dashboard Streamlit dari tim Data Science. Dashboard ini berisi analisis data penjualan, produk, dan pelanggan.

Jika muncul tulisan **"This app has gone to sleep"**, klik **"Yes, get this app back up!"** lalu tunggu beberapa saat. Gunakan tombol **Muat ulang** bila dashboard tidak muncul.

---

## 10. AI Consultant "Tanya Ken"

Pelanggan dapat membuka tombol **Tanya Ken** di website untuk bertanya tentang:

- Jenis bahan dan rekomendasi untuk produk tertentu.
- Sablon, bordir, dan size chart.
- Minimal order (MOQ), diskon jumlah, dan estimasi pengerjaan.
- Alur pemesanan, DP, dan layanan kain sendiri.

AI hanya menjawab topik konveksi. Pertanyaan di luar topik akan ditolak dengan sopan. Jika layanan AI sedang tidak tersedia, website menampilkan panduan pengganti dan tombol WhatsApp.

> AI memberikan **estimasi dan panduan**, bukan penawaran final. Owner tetap yang mengonfirmasi harga dan jadwal.

---

## 11. Aturan MOQ dan Diskon

| Kelompok produk | MOQ resmi |
| --- | --- |
| Kaos, polo, kemeja, hoodie, jaket, jersey | **12 pcs per desain** |
| Jas almamater / wearpack | **20 pcs per desain** |
| Totebag / goodiebag | **24 pcs per desain** |

- **Warna dan ukuran boleh dicampur** dalam satu desain.
- Diskon jumlah: 24–49 pcs **5%**, 50–99 pcs **10%**, 100–249 pcs **15%**, 250+ pcs **20%**.
- Pesanan di bawah MOQ dapat dilayani tanpa diskon volume, dengan biaya setup sesuai konfirmasi Owner.
- Semua angka di website adalah estimasi indikatif.

---

## 12. Alur Kerja Harian yang Disarankan

1. **Pagi:** buka Admin Panel, cek Dashboard dan pesanan berstatus **Menunggu Pembayaran**.
2. **Saat ada pesanan WhatsApp:** catat di menu **Pesanan** segera setelah detailnya jelas.
3. **Setelah pembayaran/DP masuk:** ubah status menjadi **Diproses**.
4. **Setelah barang dikirim:** ubah status menjadi **Dikirim**, lalu **Selesai** setelah pelanggan menerima.
5. **Secara berkala:** ekspor CSV sebagai cadangan dan tambahkan foto hasil produksi ke **Our Work**.
6. **Akhir pekan:** buka **Analisis Usaha** untuk melihat ringkasan performa.

---

## 13. Hal yang Perlu Diketahui

- Website **tidak memproses pembayaran**. Pembayaran dan DP dilakukan di luar website sesuai kesepakatan dengan Owner.
- Harga di website adalah **estimasi**, bukan penawaran final.
- Katalog produk dan bahan resmi dikelola oleh tim developer; Admin Panel menampilkannya sebagai referensi.
- Pesanan, draft produk, dan Our Work tersimpan di **browser admin**, bukan di server. Ekspor atau kirim data penting ke tim developer.
- AI membutuhkan koneksi internet dan konfigurasi API. Tanpa konfigurasi, AI memakai jawaban panduan cadangan.
- Jangan mengirim data pribadi pelanggan yang tidak diperlukan melalui AI Chat.

---

## 14. Jika Ada Masalah

| Masalah | Yang dapat dilakukan |
| --- | --- |
| Tidak bisa login | Periksa email/password. Hubungi developer bila akun belum dibuat atau password lupa. |
| Muncul "Backend tidak terhubung" | Pastikan server backend berjalan. Klik **Coba lagi**. Hubungi developer bila tetap gagal. |
| Data pesanan hilang | Data tersimpan per browser. Periksa apakah memakai browser/komputer yang sama. Gunakan cadangan CSV. |
| Halaman admin kosong | Muat ulang halaman. Pastikan alamat API di konfigurasi sudah benar. |
| Dashboard analitik tidak muncul | Klik **Muat ulang**, atau buka di tab baru. Jika Streamlit tidur, bangunkan sesuai petunjuk di halaman. |
| AI tidak menjawab | Periksa koneksi internet. Gunakan tombol WhatsApp untuk melanjutkan percakapan. |
| Lupa password | Hubungi developer; password tidak dapat diubah sendiri dari Admin Panel. |

---

## 15. Istilah Sederhana

| Istilah | Arti |
| --- | --- |
| **MOQ** | Minimal jumlah pesanan per desain. |
| **DP** | Uang muka, saat ini 50% dari estimasi total. |
| **Estimasi** | Perkiraan harga; bukan harga final. |
| **Katalog server** | Daftar produk resmi yang tampil di website. |
| **Draft** | Data yang belum dipublikasikan ke website. |
| **Backend** | Server yang mengirim data katalog, estimasi, dan AI ke website. |
| **localStorage** | Penyimpanan sementara di browser komputer. |
| **CSV** | File tabel yang dapat dibuka di Excel/Google Sheets. |

---

## 16. Kontak

Untuk perubahan katalog, pembuatan akun, masalah teknis, atau publikasi data ke website, hubungi tim developer **A26-CS086**. Untuk pertanyaan pelanggan, gunakan nomor WhatsApp resmi Ken Konveksi: **0813 3822 0515**.
