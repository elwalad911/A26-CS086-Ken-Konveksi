# Metodologi Pembuatan Dataset Sintetis Pesanan (`simulasi_pesanan_sintetis.csv`)

Dokumen ini menjelaskan proses perancangan, aturan bisnis, dan pelabelan *ground truth* untuk dataset sintetis simulasi pesanan Ken Konveksi (`ai-ml/data/simulasi_pesanan_sintetis.csv`). Dataset ini digunakan sebagai acuan uji (*evaluation benchmark*) bagi fitur estimasi harga dan validasi pesanan pada Backend maupun AI Chatbot.

## 1. Sumber Data Acuan
Seluruh skenario dan tarif pada dataset ini disusun berdasarkan data hasil survei lapangan dan konsolidasi aturan Ken Konveksi:
- **Katalog Produk:** 30 varian produk (Celana, Jaket, Kemeja) dengan ID `PR001`–`PR033`.
- **Histori Transaksi:** 43 baris catatan nota transaksi historis sebagai acuan tarif produksi, ongkos proses, dan stok.
- **Tarif Simulasi & FAQ:** Ketentuan layanan custom, pembelian stok, penyedia bahan, dan biaya bordir.

## 2. Aturan Bisnis & Rumus Pelabelan (*Ground Truth*)
Setiap baris pada dataset memiliki label eksplisit `sumber_data = sintetis` dan dihitung secara deterministik dengan aturan berikut:

1. **Validasi Minimum Order Quantity (MOQ):**
   - **Produksi Custom (`produksi`):** Minimal **12 pcs per warna** (ukuran boleh campur). Jika `(jumlah_pcs / jumlah_warna) < 12`, status dilabeli `Ditolak_MOQ`.
   - **Pembelian Stok (`stok`) & Ongkos Proses Parsial (`ongkos_proses`):** Tidak terikat MOQ 12 pcs.
2. **Tarif Dasar Produk:**
   - Dibedakan berdasarkan kombinasi `id_produk`, `jenis_layanan` (`produksi`/`stok`/`ongkos_proses`), `penyedia_bahan` (`konveksi`/`pelanggan`), dan tier kuantitas (contoh: `PR009` Jaket Windbreaker `< 35 pcs` Rp130.000 vs `>= 35 pcs` Rp120.000).
   - Produk dengan tarif belum tersedia (`PR028`, `PR029`, `PR031`) dilabeli `Eskalasi_Admin` dengan harga satuan Rp0 agar sistem tidak mengarang harga.
   - Produk dengan catatan verifikasi bahan (`PR006`, `PR007`, `PR022`) dilabeli `Valid_Perlu_Konfirmasi`.
   - Produk celana tanpa tarif spesifik (`PR033` bahan pelanggan) mengacu rentang FAQ Rp75.000–Rp95.000 (`Valid_Estimasi_FAQ`).
3. **Biaya Bordir:**
   - **Jasa Bordir:** `jumlah_pcs × Rp15.000` (jika `pakai_bordir = Ya`).
   - **Pembuatan File Bordir:** `jumlah_desain_bordir × Rp35.000` untuk total pesanan `<= 100 pcs`, dan **Rp0 (Gratis)** untuk total pesanan `>= 101 pcs`.
4. **Total Estimasi:**
   - `total_estimasi_min_rp = (jumlah_pcs × harga_satuan_min_rp) + biaya_jasa_bordir_rp + biaya_file_bordir_rp`
   - `total_estimasi_maks_rp = (jumlah_pcs × harga_satuan_maks_rp) + biaya_jasa_bordir_rp + biaya_file_bordir_rp`

## 3. Distribusi Skenario Uji (30 Skenario: `SC001`–`SC030`)
| Status Validasi | Jumlah | Cakupan Kasus Uji |
| :--- | :---: | :--- |
| `Valid` | 19 | Pesanan normal (rentang & tetap), bordir 1 & multi-desain, *boundary test* 100 vs 101 pcs, tier grosir `<35` vs `>=35` pcs, bahan pelanggan, ongkos proses, dan pembelian stok `<12` pcs. |
| `Ditolak_MOQ` | 4 | Pesanan custom `<12` pcs (1 warna), rata-rata `<12` pcs/warna (multi-warna), dan bahan pelanggan `<12` pcs. |
| `Eskalasi_Admin` | 3 | Produk tanpa tarif (`PR028`, `PR029`, `PR031`), baik tanpa bordir maupun dengan estimasi parsial bordir. |
| `Valid_Perlu_Konfirmasi` | 3 | Produk yang memerlukan konfirmasi ulang varian kain ke admin (`PR006`, `PR007`, `PR022`). |
| `Valid_Estimasi_FAQ` | 1 | Fallback rentang ongkos produksi celana dari FAQ (`PR033`). |
