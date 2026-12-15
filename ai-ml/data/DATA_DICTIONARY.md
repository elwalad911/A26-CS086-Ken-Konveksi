# Data Dictionary KenKonveksi

Dokumentasi tujuh CSV untuk katalog, kalkulator harga, transaksi historis, dan pengujian aplikasi. Setiap tabel mengikuti urutan kolom CSV final. Tipe menunjukkan cara membaca nilai saat impor. Kolom “Kosong” menghitung sel kosong pada versi ini. Nilai rupiah disimpan sebagai bilangan bulat.

## katalog.csv

Satu baris per produk. `id_produk` unik dan menjadi penghubung ke tabel lain. Terdapat 30 baris data.

| Kolom | Tipe | Arti | Contoh atau nilai kategori | Kosong |
|---|---|---|---|---:|
| `id_produk` | Teks | Kode unik produk. | `PR016` | 0 |
| `kategori` | Kategori | Kelompok produk. | `Celana`, `Jaket`, `Kemeja` | 0 |
| `bahan` | Teks | Nama bahan utama produk. | `Twill` | 0 |
| `model` | Teks | Nama model dalam katalog. Beberapa produk dapat memakai nama model yang sama. | `Boardshort` | 0 |
| `foto_produk` | URL | Tautan Google Drive ke foto produk. | `https://drive.google.com/file/d/1HRIUdh9UVpeqNQm3S-hqk665euaeUzcl/view?usp=drive_link` | 0 |

Sesudah kolom foto terdapat 10 kolom tanpa nama. Seluruh nilainya kosong dan dapat diabaikan saat impor.

## bahan.csv

Satu baris per jenis bahan. Terdapat 16 baris data.

| Kolom | Tipe | Arti | Contoh atau nilai kategori | Kosong |
|---|---|---|---|---:|
| `bahan` | Teks | Nama bahan sesuai penulisan katalog. | `American drill` | 0 |
| `jumlah_produk` | Integer | Jumlah produk katalog yang menggunakan bahan ini. | `3` | 0 |
| `id_produk` | Daftar ID (teks) | Daftar ID produk pengguna bahan. Pisahkan pada karakter pipa sebelum mencocokkan tiap ID ke katalog. | `PR027\|PR029\|PR031` | 0 |

## faq.csv

Satu baris per pasangan pertanyaan dan jawaban. Terdapat 8 baris data.

| Kolom | Tipe | Arti | Contoh atau nilai kategori | Kosong |
|---|---|---|---|---:|
| `topik` | Teks | Topik layanan yang dibahas. | `Minimum pesanan` | 0 |
| `pertanyaan` | Teks | Pertanyaan pelanggan yang diwakili oleh entri FAQ. | `Berapa minimum pesanan custom?` | 0 |
| `jawaban` | Teks | Jawaban acuan untuk pertanyaan tersebut. | `Minimum 12 pcs per warna. Ukuran boleh dicampur dalam satu warna.` | 0 |

## aturan_harga_tunggal.csv

Satu baris per aturan. Gunakan tabel ini sebagai acuan kalkulator. Terdapat 36 baris data.

| Kolom | Tipe | Arti | Contoh atau nilai kategori | Kosong |
|---|---|---|---|---:|
| `id_aturan` | Teks | Kode unik aturan harga. | `RL001` | 0 |
| `id_produk` | Teks | ID produk katalog atau GLOBAL untuk komponen lintas produk. | `GLOBAL` | 0 |
| `nama_komponen` | Teks | Nama produk atau komponen biaya yang dikenai aturan. | `Jasa Bordir (per pcs)` | 0 |
| `jenis_layanan` | Kategori | Jenis layanan yang diberi tarif. | `jasa_bordir`, `file_bordir`, `produksi`, `stok`, `ongkos_proses` | 0 |
| `penyedia_bahan` | Kategori | Pihak yang menyediakan kain. semua berlaku lintas penyedia, sedangkan tidak_tercatat berarti penyedia pada acuan tidak diketahui. | `semua`, `pelanggan`, `konveksi`, `tidak_tercatat` | 0 |
| `min_pcs` | Integer | Jumlah pcs terkecil yang tercakup, inklusif. Untuk produksi custom, periksa juga minimum per warna. | `1` | 0 |
| `max_pcs` | Integer | Jumlah pcs terbesar yang tercakup, inklusif. | `99999` | 0 |
| `tarif_min_rp` | Integer | Tarif terendah per satuan dalam rupiah. | `15000` | 0 |
| `tarif_maks_rp` | Integer | Tarif tertinggi per satuan dalam rupiah. Sama dengan batas bawah jika tarif tunggal. | `15000` | 0 |
| `satuan` | Kategori | Dasar pengenaan tarif per potong atau per desain berbeda. | `pcs`, `desain` | 0 |
| `status_aturan` | Kategori | Status yang menjelaskan dasar harga atau kebutuhan konfirmasi. Lihat daftar status di bawah. | `terkunci`, `perlu_konfirmasi`, `estimasi_faq`, `estimasi_simulasi`, `estimasi_pasar` | 0 |
| `keterangan` | Teks | Penjelasan penerapan aturan, asumsi, atau dasar estimasi. | `Kalikan dengan jumlah pcs yang dibordir.` | 0 |

## tarif_simulasi.csv

Satu baris per komponen tarif. Tabel ini menyajikan tarif yang sama dengan aturan harga tunggal dalam format ringkas. Untuk batas atas jumlah pesanan, gunakan tabel aturan. Terdapat 36 baris data.

| Kolom | Tipe | Arti | Contoh atau nilai kategori | Kosong |
|---|---|---|---|---:|
| `komponen` | Teks | Nama komponen biaya, sepadan dengan nama_komponen pada tabel aturan. | `Jasa Bordir (per pcs)` | 0 |
| `tarif_min_rp` | Integer | Batas bawah tarif per satuan dalam rupiah. | `15000` | 0 |
| `tarif_maks_rp` | Integer | Batas atas tarif per satuan dalam rupiah. | `15000` | 0 |
| `satuan` | Kategori | Dasar pengenaan tarif per potong atau per desain berbeda. | `pcs`, `desain` | 0 |
| `ketentuan` | Teks | Petunjuk penerapan tarif, sepadan dengan keterangan pada tabel aturan. | `Kalikan dengan jumlah pcs yang dibordir.` | 0 |
| `id_produk` | Teks | ID produk katalog atau GLOBAL untuk biaya lintas produk. | `GLOBAL` | 0 |
| `jenis_tarif` | Kategori | Jenis biaya, sepadan dengan jenis_layanan pada tabel aturan. | `jasa_bordir`, `file_bordir`, `produksi`, `stok`, `ongkos_proses` | 0 |
| `status_tarif` | Kategori | Status harga, sepadan dengan status_aturan pada tabel aturan. | `terkunci`, `perlu_konfirmasi`, `estimasi_faq`, `estimasi_simulasi`, `estimasi_pasar` | 0 |
| `penyedia_bahan` | Kategori | Pihak penyedia kain atau penanda cakupan aturan. | `semua`, `pelanggan`, `konveksi`, `tidak_tercatat` | 0 |
| `min_pcs` | Integer | Jumlah pcs terkecil yang tercakup, inklusif. | `1` | 0 |

## transaksi.csv

Satu baris per item nota. Satu pesanan dapat memiliki beberapa item. Nilai di sini merekam transaksi historis. Terdapat 43 baris data.

| Kolom | Tipe | Arti | Contoh atau nilai kategori | Kosong |
|---|---|---|---|---:|
| `id_pesanan` | Teks | Kode pesanan yang mengelompokkan item dari nota yang sama. | `PS001` | 0 |
| `id_item` | Teks | Kode unik untuk satu baris item dalam pesanan. | `PS001-01` | 0 |
| `periode` | Teks | Bulan transaksi dalam format YYYY-MM. | `2026-11` | 0 |
| `tanggal_nota` | Teks | Tanggal yang tercantum pada nota, umumnya DD/MM/YYYY. Perlakukan isian kosong atau tidak valid sebagai tanggal tidak diketahui. | `13/03/2026` | 27 |
| `id_produk` | Teks | ID produk katalog jika item dipetakan ke produk. Item jasa dapat kosong. | `PR001` | 5 |
| `nama_item` | Teks | Nama item sebagaimana tercatat dalam data transaksi. | `Bordir` | 0 |
| `jenis_item` | Kategori | Jenis item pada nota. Penulisan kategori historis berbeda dari kode layanan kalkulator. | `Bordir`, `Produksi`, `Stok`, `Ongkos proses` | 0 |
| `warna` | Teks | Warna produk yang dicatat pada item. | `Hitam` | 30 |
| `rincian_varian_pcs` | Teks | Rincian jumlah per varian ukuran atau warna dalam teks bebas. | `L (11), XL (10)` | 40 |
| `jumlah_pcs` | Integer | Jumlah potong pada item nota. | `200` | 0 |
| `harga_satuan_rp` | Integer | Harga historis satu potong untuk item tersebut dalam rupiah. | `2500` | 0 |
| `subtotal_rp` | Integer | Nilai total item yang tercatat pada nota dalam rupiah. | `500000` | 0 |
| `penyedia_bahan` | Kategori | Pihak penyedia kain jika dicatat. Isian kosong berarti informasi tidak tersedia. | `Pelanggan` | 27 |

Pada `PS007-04`, tanggal berisi karakter `x` diikuti satu tanda backtick. Saat mengolah tanggal, simpan nilai mentah jika diperlukan untuk audit.

## dummy_transaksi.csv

Satu baris per skenario pengujian. Kolom status dan biaya memuat hasil yang diharapkan. Terdapat 25 baris data.

| Kolom | Tipe | Arti | Contoh atau nilai kategori | Kosong |
|---|---|---|---|---:|
| `id_skenario` | Teks | Kode unik skenario. | `SC001` | 0 |
| `kategori_uji` | Teks | Kelompok perilaku yang diuji. | `Normal - Range Harga` | 0 |
| `skenario_input_pelanggan` | Teks | Contoh permintaan pelanggan sebagai masukan pengujian. | `Mau pesan kemeja polos lengan pendek bahan cotton poplin 20 pcs warna putih, bahan dari konveksi, tanpa bordir.` | 0 |
| `id_produk` | Teks | ID produk katalog yang diuji. | `PR017` | 0 |
| `nama_produk` | Teks | Nama produk yang digunakan dalam skenario. | `Kemeja Lengan Pendek – Cotton Poplin` | 0 |
| `jenis_layanan` | Kategori | Jenis layanan yang diminta. | `produksi`, `ongkos_proses`, `stok` | 0 |
| `penyedia_bahan` | Kategori | Pihak penyedia kain menurut skenario atau penanda bahwa penyedia tidak tercatat. | `konveksi`, `tidak_tercatat`, `pelanggan` | 0 |
| `jumlah_warna` | Integer | Banyaknya warna pesanan. Gunakan jumlah aktual tiap warna untuk menguji minimum. | `1` | 0 |
| `jumlah_pcs` | Integer | Jumlah total potong dalam skenario. | `20` | 0 |
| `pakai_bordir` | Kategori | Penanda apakah pesanan menggunakan bordir. | `Tidak`, `Ya` | 0 |
| `jumlah_desain_bordir` | Integer | Jumlah desain bordir berbeda untuk menghitung biaya pembuatan file. | `0` | 0 |
| `status_validasi_order` | Kategori | Hasil validasi yang diharapkan. Lihat daftar status di bawah. | `Valid`, `Ditolak_MOQ`, `Valid_Estimasi_Pasar`, `Valid_Estimasi_FAQ`, `Valid_Perlu_Konfirmasi` | 0 |
| `alasan_validasi` | Teks | Penjelasan hasil validasi skenario. | `Memenuhi MOQ 12 pcs/warna; menggunakan rentang tarif simulasi bahan konveksi.` | 0 |
| `harga_satuan_min_rp` | Integer | Harga dasar terendah per potong dalam rupiah. | `100000` | 0 |
| `harga_satuan_maks_rp` | Integer | Harga dasar tertinggi per potong dalam rupiah. | `110000` | 0 |
| `subtotal_produk_min_rp` | Integer | Jumlah pcs dikali harga satuan minimum, sebelum biaya bordir. | `2000000` | 0 |
| `subtotal_produk_maks_rp` | Integer | Jumlah pcs dikali harga satuan maksimum, sebelum biaya bordir. | `2200000` | 0 |
| `biaya_jasa_bordir_rp` | Integer | Biaya pengerjaan bordir untuk potong yang dibordir. | `0` | 0 |
| `biaya_file_bordir_rp` | Integer | Biaya pembuatan file untuk seluruh desain berbeda setelah aturan jumlah pcs diterapkan. | `0` | 0 |
| `total_estimasi_min_rp` | Integer | Subtotal produk minimum ditambah biaya jasa dan file bordir. | `2000000` | 0 |
| `total_estimasi_maks_rp` | Integer | Subtotal produk maksimum ditambah biaya jasa dan file bordir. | `2200000` | 0 |
| `catatan_ground_truth` | Teks | Catatan pemeriksaan hasil yang diharapkan dari aplikasi. | `Memakai tarif_min dan tarif_maks PR017 bahan konveksi.` | 0 |

## Arti status harga

| Status | Penggunaan |
|---|---|
| `terkunci` | Gunakan tarif atau rentang yang ditetapkan di tabel. |
| `perlu_konfirmasi` | Angka acuan tersedia. Periksa catatan karena ada rincian bahan atau transaksi yang perlu dikonfirmasi. |
| `estimasi_faq` | Rentang berasal dari FAQ, misalnya ongkos produksi celana dengan kain pelanggan. |
| `estimasi_simulasi` | Angka dipilih untuk simulasi, misalnya Rp130.000/pcs untuk windbreaker. |
| `estimasi_pasar` | Rentang diperkirakan dari harga pembanding untuk produk tanpa tarif dasar internal. |

## Membaca hasil pengujian

| Status pesanan | Hasil yang diharapkan |
|---|---|
| `Valid` | Pesanan memenuhi ketentuan skenario. |
| `Valid_Estimasi_FAQ` | Tampilkan estimasi berbasis rentang FAQ. |
| `Valid_Estimasi_Pasar` | Tampilkan rentang sebagai perkiraan harga pasar. |
| `Valid_Perlu_Konfirmasi` | Tampilkan angka acuan beserta rincian yang perlu dikonfirmasi. |
| `Ditolak_MOQ` | Jumlah pesanan di bawah minimum. Angka di kolom biaya hanya hasil hitung skenario. |

## Perhitungan kalkulator

- Pesanan produksi custom membutuhkan minimal 12 pcs **untuk setiap warna**. Ukuran boleh dicampur dalam satu warna. Pada pembelian stok, jumlah mengikuti ketersediaan.
- Pilih aturan berdasarkan produk, jenis layanan, penyedia bahan, dan batas jumlah pcs. Aturan GLOBAL memuat biaya tambahan.
- Biaya jasa bordir adalah Rp15.000 × jumlah potong yang dibordir. Dalam skenario uji dengan bordir, seluruh potong pesanan dibordir.
- Biaya file bordir adalah Rp35.000 × jumlah desain berbeda untuk pesanan sampai dengan 100 pcs. Mulai 101 pcs, biaya file menjadi Rp0. Jasa bordir per potong tetap dihitung.
- Hitung batas bawah dan atas secara terpisah. Masing-masing total adalah jumlah pcs × tarif dasar per pcs, ditambah biaya jasa bordir dan biaya file.
