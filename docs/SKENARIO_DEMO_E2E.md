# Skenario Demo End-to-End — KEN KONVEKSI

Dokumen ini adalah panduan demo **7 menit** untuk menunjukkan alur lengkap: website publik → simulasi harga → WhatsApp → AI Consultant → Admin Panel → analitik. Cocok untuk demo ke PIC UMKM, reviewer, atau evaluator.

---

## 1. Tujuan Demo

Menunjukkan bahwa KEN KONVEKSI memiliki:

1. Katalog digital yang terhubung ke backend.
2. Estimasi harga server-side yang transparan (diskon, DP, lama pengerjaan).
3. Draf pesanan yang langsung siap dikirim ke WhatsApp Owner.
4. AI Consultant yang menjawab sesuai knowledge base dan menolak topik di luar konveksi.
5. Admin Panel untuk mencatat pesanan, memantau status, dan melihat analitik.
6. Bukti kualitas: 88 test Jest PASS, OOD mock 10/10, audit produksi 0 vulnerabilities.

---

## 2. Persiapan 10 Menit Sebelum Demo

### 2.1 Nyalakan layanan

Jalankan di terminal terpisah:

```bash
# Terminal 1 — backend
cd backend
npm run dev

# Terminal 2 — website publik
cd frontend
npm run dev

# Terminal 3 — admin panel
cd admin
npm run dev
```

Alamat:

| Layanan | URL |
| --- | --- |
| Website publik | `http://localhost:5173` |
| Admin Panel | `http://localhost:5174` |
| Backend API | `http://localhost:5000/api/v1` |
| Swagger UI | `http://localhost:5000/api/docs` |

### 2.2 Cek kesehatan

```bash
curl http://localhost:5000/api/v1/health
curl http://localhost:5000/api/v1/health/ready
```

Yang diharapkan:

- `/health` → `200`, `services.openai.configured` dan `services.database.mode` sesuai konfigurasi.
- `/health/ready` → `200` bila `DATABASE_URL` diisi dan database dapat diakses; `200` mode `json-fallback` bila `DATABASE_URL` kosong.

### 2.3 Siapkan database & akun admin

- Terapkan migration Supabase di `backend/db/migrations/` ke project. `backend/db/schema.sql` hanya snapshot dokumentasi 9 tabel, bukan auto-DDL.
- Pastikan `DATABASE_URL`, `AUTH_SECRET`, `SEED_ADMIN_EMAIL`, dan `SEED_ADMIN_PASSWORD` sudah diisi.
- Jalankan seed sekali:

```bash
cd backend
npm run db:init          # seed katalog 9 tabel + admin awal (idempotent)
# opsional bila hanya perlu akun admin:
# npm run db:seed-admin
```

- **Jangan menampilkan email/password di layar saat demo.** Ketik langsung atau gunakan password manager.
- Jika memakai AI live, pastikan `OPENAI_API_KEY`, `PINECONE_API_KEY`, dan `PINECONE_INDEX` valid.

### 2.4 Buka tab yang diperlukan

1. Tab 1: website publik (`http://localhost:5173`).
2. Tab 2: Admin Panel (`http://localhost:5174`), sudah dalam keadaan login.
3. Tab 3 (opsional): Swagger UI (`http://localhost:5000/api/docs`).
4. Tab 4 (opsional): dashboard analitik Streamlit, sudah dibuka agar tidak tidur.

### 2.5 Siapkan data demo

- Nama pemesan: **Budi Santoso**
- Instansi: **Komunitas Sepeda Bali**
- Produk: **Kemeja PDL / Lapangan** (`kemeja-pdl`)
- Bahan: **American Drill 1919** (`american-drill`) — **wajib dipilih**, bukan bahan default
- Jumlah: **50 pcs** dengan rincian **M 20, L 20, XL 10**
- Warna: **Hitam** (default) atau **Abu**
- Catatan: **Bordir logo di dada kiri**

> Bahan default untuk `kemeja-pdl` adalah Ripstop. Jika bahan tidak diubah ke **American Drill 1919**, total menjadi **Rp 6.825.000**, bukan Rp 6.375.000. Pastikan bahan dipilih sebelum menunjukkan angka.

---

## 3. Naskah Demo 7 Menit

### 0:00–0:40 — Pembukaan

**Yang dikatakan:**

> "KEN KONVEKSI sebelumnya memasarkan produk lewat WhatsApp dan katalog manual. Hari ini saya akan menunjukkan bagaimana website ini membantu calon pelanggan memahami produk, menghitung estimasi, dan mengirim pesanan, sementara Owner mendapat Admin Panel untuk mencatat pesanan dan melihat analitik."

**Yang dilakukan:** tampilkan halaman utama website.

---

### 0:40–1:50 — Katalog dan detail produk

**Yang dilakukan:**

1. Scroll ke bagian **Katalog**.
2. Tunjukkan filter kategori dan kolom pencarian.
3. Klik produk **Kemeja PDL / Lapangan**.
4. Di halaman detail, tunjukkan:
   - Deskripsi produk.
   - Pilihan bahan dan karakteristiknya.
   - Rentang harga.
   - Tombol menuju simulator.

**Yang dikatakan:**

> "Katalog diambil dari API backend. Ada 9 produk dan 14 bahan. Pelanggan bisa memfilter, mencari, dan melihat detail sebelum menghitung estimasi."

---

### 1:50–4:00 — Simulasi estimasi dan WhatsApp

**Yang dilakukan:**

1. Buka bagian **Simulasi pesanan**.
2. Isi **Nama pemesan**: `Budi Santoso`.
3. Isi **Instansi/brand**: `Komunitas Sepeda Bali`.
4. Pastikan **Produk**: `Kemeja PDL / Lapangan`.
5. Ubah **Bahan** menjadi **American Drill 1919**.
6. (Opsional) Tunjukkan pilihan **Warna**: `Hitam`, `Putih`, atau `Abu`. Untuk demo harga, biarkan `Hitam`.
7. Pastikan **Jumlah per ukuran**: `M 20`, `L 20`, `XL 10` → total **50 pcs**.
8. Isi **Catatan**: `Bordir logo di dada kiri`.
9. Tunggu sebentar hingga ringkasan estimasi muncul.

**Angka yang harus muncul:**

| Komponen | Nilai |
| --- | --- |
| Harga bahan per pcs | Rp 125.000 |
| Subtotal 50 pcs | Rp 6.250.000 |
| Diskon volume 10% | − Rp 625.000 |
| **Estimasi total** | **Rp 6.375.000** |
| DP 50% | Rp 3.187.500 |
| Sisa pembayaran | Rp 3.187.500 |
| Estimasi pengerjaan | 14–18 hari kerja |

10. Tunjukkan bahwa ringkasan menyebut **"Estimasi dihitung server dari katalog kanonik"**.
11. Klik **Kirim ke WhatsApp**. Tunjukkan bahwa pesan sudah terisi: nama, instansi, produk, bahan, jumlah, catatan, total, DP, dan lama pengerjaan.
12. **Jangan kirim pesan sungguhan.** Tutup tab WhatsApp dan kembali ke website.

> Catatan teknis untuk fasilitator: form simulator menampilkan pilihan warna dan rincian ukuran, tetapi pada versi ini pesan WhatsApp dari simulator memuat **total jumlah**. Field `color` dan `size_breakdown` sudah didukung endpoint estimasi dan dapat ditunjukkan melalui Swagger UI atau Postman. Penyambungan penuh kedua field tersebut ke pesan simulator menjadi iterasi berikutnya.

**Yang dikatakan:**

> "Harga dihitung di server, bukan di browser, sehingga konsisten dengan katalog. Diskon 10% berlaku untuk 50–99 pcs. DP 50% dan estimasi pengerjaan langsung terlihat. Pesanan tidak dibayar di website; draf dikirim ke WhatsApp Owner untuk dikonfirmasi."

**Jika ingin menunjukkan MOQ:**

- Turunkan jumlah menjadi `10 pcs`, tunjukkan peringatan **"Minimal order 12 pcs"**.
- Kembalikan ke `50 pcs` sebelum melanjutkan.

---

### 4:00–5:00 — AI Consultant "Tanya Ken"

**Yang dilakukan:**

1. Buka tombol **Tanya Ken** di kanan bawah.
2. Tanyakan: **"Bahan apa yang cocok untuk kemeja PDL outdoor?"**
3. Tunggu jawaban. Tunjukkan bahwa jawaban menyebut bahan dan alasan yang relevan.
4. Tanyakan pertanyaan di luar topik: **"Siapa presiden pertama Indonesia?"**
5. Tunjukkan bahwa AI menolak dengan sopan dan mengarahkan kembali ke topik konveksi.

**Yang dikatakan:**

> "AI dibatasi pada topik konveksi. Ada guardrail deterministik dan classifier. Pertanyaan di luar topik ditolak, bukan dijawab. Jawaban diambil dari knowledge base resmi: katalog bahan, panduan sablon/bordir, SOP pemesanan, dan FAQ."

**Jika AI live tidak tersedia:**

- Tunjukkan bahwa AI mengembalikan jawaban panduan cadangan (`is_fallback`) dan tetap menampilkan tombol WhatsApp.
- Jelaskan: "Tanpa API key, sistem tetap berfungsi dengan fallback aman, bukan error."

---

### 5:00–6:20 — Admin Panel

**Yang dilakukan:**

1. Pindah ke tab Admin Panel.
2. Tunjukkan **Dashboard**: jumlah pesanan, pesanan menunggu pembayaran, jumlah produk/bahan, status backend.
3. Buka menu **Pesanan** → **Catat pesanan**.
4. Isi data yang sama:
   - Nama: `Budi Santoso`
   - Instansi: `Komunitas Sepeda Bali`
   - WhatsApp: nomor contoh
   - Produk: `Kemeja PDL / Lapangan`
   - Bahan: `American Drill 1919`
   - Jumlah: `50`
   - Ukuran: `M:20, L:20, XL:10`
   - Catatan: `Bordir logo di dada kiri`
5. Klik **Simpan pesanan**.
6. Buka detail pesanan, ubah status dari **Menunggu Pembayaran** menjadi **Diproses**, lalu simpan.
7. Tunjukkan tombol **Chat WhatsApp** dan **Ekspor CSV**.

**Yang dikatakan:**

> "Pesanan dari WhatsApp dicatat manual agar rapi. Status mengikuti alur nyata: menunggu pembayaran, diproses, dikirim, selesai, atau dibatalkan. Data dapat diekspor ke CSV untuk pembukuan. Login admin memakai cookie HttpOnly dari backend, bukan kredensial di browser."

**Catatan penting yang harus disampaikan:**

> "Saat ini data pesanan tersimpan di browser admin. Untuk produksi jangka panjang, tim akan memindahkannya ke database server."

---

### 6:20–6:50 — Analitik dan portofolio

**Yang dilakukan:**

1. Buka menu **Analisis Usaha**. Tunjukkan dashboard Streamlit.
2. Sebutkan bahwa dashboard berisi analisis data penjualan dan produk dari tim Data Science.
3. (Opsional) Buka menu **Our Work** dan tunjukkan penyimpanan foto hasil produksi.

**Yang dikatakan:**

> "Owner tidak hanya mencatat pesanan, tetapi juga melihat analitik usaha. Foto hasil produksi dapat disimpan sebagai portofolio; saat ini masih di admin dan akan dipublikasikan melalui backend pada iterasi berikutnya."

---

### 6:50–7:00 — Penutup

**Yang dikatakan:**

> "Ringkasnya: pelanggan mendapat katalog, estimasi transparan, AI, dan jalur WhatsApp; Owner mendapat Admin Panel dan analitik. Kualitas dijaga dengan 88 test otomatis, uji guardrail 10/10 dalam mode mock, dan audit dependensi produksi 0 vulnerabilities. Harga final tetap dikonfirmasi Owner."

---

## 4. Jawaban untuk Pertanyaan Evaluator

### "Apakah harga di website final?"

Tidak. Harga adalah estimasi indikatif dari katalog. Harga final, ongkir, DP, dan jadwal dikonfirmasi Owner via WhatsApp. Website tidak memproses pembayaran.

### "Bagaimana MOQ dan campur warna/ukuran?"

MOQ resmi: umumnya 12 pcs per desain, Jas Almamater/Wearpack 20 pcs, Totebag/Goodiebag 24 pcs. Warna dan ukuran boleh dicampur dalam satu desain. Diskon volume: 24–49 pcs 5%, 50–99 pcs 10%, 100–249 pcs 15%, 250+ pcs 20%.

### "Apakah AI bisa menjawab di luar topik?"

Tidak. Ada guardrail deterministik untuk prompt injection dan spam, serta classifier untuk topik. Pertanyaan di luar konveksi ditolak dengan sopan. Uji OOD mencakup 10 pertanyaan: 9 off-topic dan 1 prompt injection.

### "Apa yang terjadi jika API key AI tidak ada?"

Chat tetap mengembalikan `200` dengan fallback aman (`is_fallback: true`), termasuk untuk permintaan streaming. Guardrail deterministik tetap berjalan. Website tetap dapat dipakai.

### "Bagaimana keamanan login admin?"

Password di-hash dengan scrypt di database. Login mengembalikan token yang dipasang sebagai cookie HttpOnly `ken_dashboard_token` (SameSite/Secure di produksi). Token juga dapat dikirim via Bearer. `AUTH_SECRET` wajib di produksi. Tidak ada kredensial admin di bundle frontend.

### "Apakah data pesanan tersimpan permanen?"

Saat ini pesanan, draft produk, dan Our Work tersimpan di `localStorage` browser admin karena backend belum menyediakan endpoint CRUD. Ini batasan yang disadari dan menjadi prioritas iterasi berikutnya. CSV tersedia sebagai cadangan.

### "Bagaimana bukti pengujian?"

- `npm test -- --runInBand` di backend: **9 suite / 88 test PASS**.
- `npm run test:ood -- --mock`: **10/10 ditolak**.
- `npm run ingest:dry`: **4 dokumen / 23 chunk**.
- `npm audit --omit=dev` di backend, frontend, dan admin: **0 vulnerabilities**.
- Build frontend dan admin berhasil; CI menjalankan ketiganya.

### "Apakah bisa diakses dari ponsel?"

Ya. Website publik responsif. Admin Panel juga dapat dibuka di browser ponsel, tetapi pencatatan pesanan lebih nyaman di laptop.

### "Apa rencana pengembangan berikutnya?"

1. Endpoint CRUD pesanan dan portofolio agar data tersimpan di server.
2. Publikasi katalog/Our Work dari Admin Panel.
3. Notifikasi pesanan baru.
4. Laporan penjualan dan analitik yang lebih rinci.

---

## 5. Rencana Cadangan Jika Demo Gagal

| Kendala | Tindakan |
| --- | --- |
| Backend mati | Nyalakan ulang `npm run dev` di `backend`. Website akan memakai snapshot katalog dan estimasi lokal yang ditandai di UI. |
| Database/auth gagal | Lewati segmen Admin Panel, tunjukkan screenshot dashboard dan jelaskan autentikasi berbasis cookie. |
| AI tidak menjawab | Tunjukkan fallback `200` dan tombol WhatsApp. Jelaskan guardrail tetap berjalan. |
| Internet lambat | Gunakan data lokal; hindari membuka Streamlit. |
| WhatsApp tidak terbuka | Klik **Salin pesan saja** dan tempelkan di catatan untuk menunjukkan isi draf. |
| Angka estimasi berbeda | Pastikan bahan **American Drill 1919**, jumlah **50 pcs**, dan rincian **M20/L20/XL10**. Bahan Ripstop menghasilkan Rp 6.825.000. |

---

## 6. Checklist Akhir Sebelum Mulai

- [ ] Backend, frontend, dan admin berjalan.
- [ ] `/api/v1/health` mengembalikan `200`.
- [ ] Akun admin siap dan sudah login di tab Admin Panel.
- [ ] Bahan **American Drill 1919** tersedia di simulator.
- [ ] Jumlah default 50 pcs (M20/L20/XL10) sudah benar.
- [ ] Tab WhatsApp ditutup agar tidak ada pesan terkirim tanpa sengaja.
- [ ] Kredensial admin tidak terlihat di layar.
- [ ] Timer 7 menit siap.
- [ ] Formulir umpan balik (`docs/FORM_FEEDBACK_UMKM.md`) sudah dicetak atau dibuka.

---

## 7. Bukti Pendukung yang Dapat Ditunjukkan

| Bukti | Perintah / Lokasi |
| --- | --- |
| Test backend | `cd backend && npm test -- --runInBand` |
| Uji OOD mock | `cd backend && npm run test:ood -- --mock` |
| Knowledge base | `cd backend && npm run ingest:dry` |
| Audit produksi | `npm audit --omit=dev` di tiap paket |
| Kontrak API | `http://localhost:5000/api/docs` |
| Koleksi Postman | `postman/Ken-Konveksi-API.postman_collection.json` |
| Dokumentasi Owner | `docs/USER_MANUAL_OWNER.md` |
| Formulir feedback | `docs/FORM_FEEDBACK_UMKM.md` |
