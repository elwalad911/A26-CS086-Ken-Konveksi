# Laporan Temuan Data & Rekomendasi Bisnis (Validasi Katalog & Estimator Harga)

**Proyek:** Digitalisasi Katalog Portofolio & Pemesanan Custom – Ken Konveksi  
**Tugas:** G-04 – Validasi Aturan Diskon Kuantitas, Rumus Estimasi Harga, serta Temuan & Rekomendasi DS  
**Disusun oleh:** I Gede Wastu Namsa Raditya 
**Target Integrasi:** Katalog Produk, Estimator Harga (Backend, & AI Chatbot)

---

## 1. Ringkasan Eksekutif
Berdasarkan audit terhadap 30 varian produk katalog (`PR001`–`PR033`), 43 baris histori transaksi (`PS001`–`PS013`), aturan FAQ, serta pengujian 30 skenario sintetis (`SC001`–`SC030`), ditemukan bahwa kalkulasi estimasi harga Ken Konveksi bersifat **deterministik berbasis aturan (*rule-based*)** dengan beberapa pengecualian (*edge cases*). Dokumen ini merangkum rumus estimasi tervalidasi, temuan anomali data, serta rekomendasi teknis dan bisnis yang perlu diterapkan pada sistem katalog dan estimator.

---

## 2. Validasi Rumus Estimasi Harga & Aturan Diskon Kuantitas
Aturan berikut menjadi acuan bersama antara tim Data Science dan Backend (Wildan) agar output estimator web dan AI Chatbot konsisten 100%:

### A. Validasi Minimum Order Quantity (MOQ)
* **Produksi Custom (`produksi`):** Wajib minimal **12 pcs per warna** (ukuran boleh campur).
  * Rumus validasi: `(jumlah_pcs / jumlah_warna) >= 12`. Jika kurang, sistem menolak/mengarahkan pelanggan menggenapkan ke 12 pcs per warna (`Ditolak_MOQ`).
  * Berlaku baik untuk bahan dari `konveksi` maupun bahan dari `pelanggan`.
* **Pembelian Stok (`stok`) & Ongkos Proses (`ongkos_proses`):** Tidak terikat MOQ 12 pcs.

### B. Aturan Diskon Kuantitas (*Tier Pricing*)
* **Produk dengan Tier Kuantitas:** Saat ini terkonfirmasi pada **`PR009` (Jaket Windbreaker – Parachute)** bahan konveksi:
  * `< 35 pcs`: **Rp130.000/pcs**
  * `>= 35 pcs`: **Rp120.000/pcs** (hemat Rp10.000/pcs)
* **Promo Kuantitas Bordir (Gratis Biaya File):**
  * `<= 100 pcs`: Dikenakan biaya pembuatan file bordir **Rp35.000 × `jumlah_desain_bordir`**.
  * `>= 101 pcs`: **Gratis biaya file bordir (Rp0)**, berapapun jumlah desainnya.

### C. Rumus Total Estimasi
```text
Subtotal Produk (Min)  = jumlah_pcs × harga_satuan_min
Subtotal Produk (Maks) = jumlah_pcs × harga_satuan_maks

Biaya Jasa Bordir:
- Jika pakai_bordir = Ya    → jumlah_pcs × Rp15.000
- Jika pakai_bordir = Tidak → Rp0

Biaya File Bordir:
- Jika pakai_bordir = Ya dan jumlah_pcs <= 100  → jumlah_desain_bordir × Rp35.000
- Jika pakai_bordir = Tidak atau jumlah_pcs >= 101 → Rp0 (Gratis)

Total Estimasi (Min)  = Subtotal Produk (Min) + Biaya Jasa Bordir + Biaya File Bordir
Total Estimasi (Maks) = Subtotal Produk (Maks) + Biaya Jasa Bordir + Biaya File Bordir
---

## 3. Temuan Utama dari Audit Data (DS Findings)
1. **Produk Tanpa Tarif Dasar (`Eskalasi_Admin`):**  
   Tiga produk di katalog (**`PR028`** Kemeja Summer Linen, **`PR029`** Kemeja PDH American Drill, dan **`PR031`** Kemeja Seragam Hotel) belum memiliki tarif dasar terkunci. Jika pelanggan memilih produk ini, estimator tidak boleh mengarang harga.
2. **Produk dengan Variasi/Konfirmasi Bahan (`Valid_Perlu_Konfirmasi`):**  
   Produk **`PR006`** (Celana Jorts Fleece), **`PR007`** (Boardshort Kargo Twill), dan **`PR022`** (Boardshort Kargo Nylon) memiliki catatan kecocokan varian kain di histori nota yang perlu dikonfirmasi ulang ke admin.
3. **Ketidaksinkronan Tarif `PR023`:**  
   Pada simulasi awal, `PR023` (Kemeja Lengan Pendek Drill) memakai rentang Rp100.000–Rp110.000, sedangkan pada catatan transaksi historis (`PS012-01`) tercatat **Rp135.000/pcs**. Perlu penguncian tarif final di database Backend.
4. **Produk Tanpa Tarif Spesifik dengan Acuan FAQ (`Valid_Estimasi_FAQ`):**  
   Produk **`PR033`** (Celana Chinos Twill – bahan pelanggan) belum memiliki nota historis spesifik, namun dapat menggunakan rentang estimasi FAQ celana (**Rp75.000–Rp95.000/pcs**).
5. **Anomali Format Data Historis:**  
   Pada tabel transaksi mentah ditemukan pemotongan 3 digit nol pada kolom harga/subtotal akibat format pemisah ribuan Excel/Sheets (contoh: `75` seharusnya `75000`, `2.5` seharusnya `2500`) serta typo tanggal (`x'` pada `PS007-04`).

---

## 4. Rekomendasi Bisnis & Teknis untuk Katalog / Estimator

1. **Estimator (Backend) – Validasi MOQ per Warna**
   - **Rekomendasi:** Terapkan validasi MOQ per warna (`qty / warna >= 12`), bukan hanya total `qty >= 12`.
   - **Dampak:** Mencegah kesalahan estimasi pada order multi-warna (misalnya 20 pcs dibagi 2 warna = 10 pcs/warna harus ditolak).

2. **Estimator (Backend) – Pemisahan Jenis Layanan & Penyedia Bahan**
   - **Rekomendasi:** Pisahkan logika `jenis_layanan` (`produksi`, `stok`, `ongkos_proses`) dan `penyedia_bahan` (`konveksi`, `pelanggan`).
   - **Dampak:** Menghindari salah tarif karena tarif bahan pelanggan jauh lebih rendah dibandingkan bahan dari konveksi.

3. **Estimator & UI – Notifikasi Promo Gratis File Bordir**
   - **Rekomendasi:** Tampilkan banner atau notifikasi promo bordir otomatis saat input `jumlah_pcs` mendekati 101 pcs (misalnya rentang 85–100 pcs).
   - **Dampak:** Mendorong *upselling* kuantitas pesanan agar pelanggan mendapatkan gratis biaya file bordir.

4. **Katalog & Chatbot – Penanganan Produk Tanpa Tarif Dasar**
   - **Rekomendasi:** Untuk produk `PR028`, `PR029`, dan `PR031`, tampilkan label *"Harga by Request – Hubungi Admin"* dan hanya hitung komponen bordir jika diminta.
   - **Dampak:** Mencegah halusinasi harga pada AI Chatbot dan menjaga akurasi penawaran.

5. **Katalog & UI – Badge Konfirmasi Bahan**
   - **Rekomendasi:** Tambahkan badge *"Estimasi Awal – Perlu Konfirmasi Bahan"* untuk produk `PR006`, `PR007`, `PR022`, dan `PR033`.
   - **Dampak:** Mengelola ekspektasi pelanggan sebelum masuk ke tahap DP atau produksi.

6. **Data Engineering – Standarisasi Tipe Data Numerik**
   - **Rekomendasi:** Wajibkan tipe data integer murni (tanpa titik atau koma ribuan) pada seluruh pipeline CSV/JSON ke Backend.
   - **Dampak:** Mencegah error kalkulasi 1.000× lipat saat data di-ingest ke database.

---

## 5. Checklist Sinkronisasi dengan Wildan (Backend)

- [ ] Konfirmasi kesesuaian rumus `Total Estimasi` serta batas `<= 100` vs `>= 101` pcs untuk biaya file bordir di endpoint estimator.
- [ ] Konfirmasi penerapan tier harga `PR009` (`< 35` vs `>= 35` pcs) dan penetapan tarif final `PR023` (Rp135.000 vs rentang Rp100.000–Rp110.000).
- [ ] Konfirmasi *handling* status `Ditolak_MOQ` dan `Eskalasi_Admin` agar selaras dengan 30 skenario uji di `ai-ml/data/simulasi_pesanan_sintetis.csv`.
