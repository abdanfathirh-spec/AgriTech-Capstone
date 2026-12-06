# AgriTech | Panduan capstone

Aplikasi React/Vite, Express dan MongoDB untuk mencatat lahan, tanaman, kegiatan, kondisi lapangan, pesanan dan layanan. Petani menggunakan dashboard pribadi. Admin memverifikasi akun, menambah produk dan stok, serta menanggapi permintaan layanan.

## Mulai di Windows

1. Ekstrak ke folder baru. Buka folder yang berisi package.json di VS Code. Gunakan Node.js 22+ dan MongoDB lokal atau Atlas.
2. Dari terminal jalankan `npm ci`.
3. Untuk melanjutkan database yang sudah ada, salin file .env di laptop dari folder proyek lama ke folder baru. Untuk instalasi baru, salin .env.example menjadi .env, isi MONGODB_URI, JWT_SECRET dan OPENWEATHER_API_KEY. Buat nilai JWT_SECRET acak dengan `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Simpan nilai hanya di .env.
4. Hentikan backend lama jika sedang memakai port 3001. Jalankan `npm run server` dan, pada terminal kedua, `npm run dev`. Buka alamat Local dari Vite (biasanya http://localhost:5173).
5. Gunakan akun lokal yang sudah ada. Untuk database baru, daftar sebagai petani di halaman masuk. Untuk membuat admin awal jalankan `node --env-file=.env Backend/buatAdmin.js` sekali; simpan password dari terminal secara pribadi.
6. Jalankan `npm run build` untuk build produksi. Untuk mencoba hasil build saat backend aktif, gunakan `npm exec vite -- preview Frontend`.

## Alur demonstrasi

| Peran | Aksi | Hasil yang bisa ditunjukkan |
|---|---|---|
| Petani | Tambah lahan, tambah tanaman, edit nama dan tahap, isi kalender | Tanaman tertaut ke lahan, tanggal panen sesudah tanggal tanam |
| Petani | Isi jurnal, catat air, pupuk, panen, hasil uji hara dan gejala hama | Riwayat per lahan, tindak lanjut untuk gejala yang dilaporkan dan ringkasan sumber daya |
| Petani | Pilih lahan, masukkan asumsi hasil (kg/ha), unduh CSV | Proyeksi berdasarkan luas dan asumsi petani; CSV berisi catatan aktual |
| Petani | Cari kota atau gunakan lokasi perangkat | Cuaca aktual, tekanan, deskripsi dan prakiraan beberapa interval berikut bila layanan tersedia |
| Admin dan petani | Tambah produk, pesan dari akun petani, buka Pesanan saya | Stok berkurang, harga per unit dan total tercatat. Akun lain memiliki riwayat tersendiri |
| Petani dan admin | Ajukan konsultasi atau sewa, konfirmasi dan isi tanggapan, selesaikan layanan | Pemohon melihat status dan tanggapan pengelola |
| Petani | Tulis topik dan balas pada forum | Percakapan bersama antar pengguna terdaftar |
| Admin | Verifikasi tanda profil dan tambah stok | Status profil dan persediaan tersimpan; pendaftaran tetap mengizinkan akses petani |
| Petani | Hapus tanaman uji lalu lahan uji kosong | Lahan yang masih berisi tanaman terlindungi |

## Implementasi dan batas demo

- Data kegiatan disimpan pada dokumen Farm. Lahan lama dapat langsung menambah jurnal. Menghapus lahan kosong juga menghapus jurnal yang melekat padanya; ekspor CSV lebih dahulu jika riwayat diperlukan.
- Data tanah, hama dan hasil panen diinput petani. Peringatan menindaklanjuti pengamatan; proyeksi memakai asumsi hasil per hektare. Konsultasi ditanggapi admin/pengelola. Pemesanan mencatat transaksi demo.
- Antarmuka berbahasa Indonesia. Integrasi sensor, diagnosis otomatis, sistem multibahasa dan pembayaran daring belum tersedia.
- Izin lokasi diminta saat pengguna menekan tombol lokasi. Akses cuaca nyata perlu koneksi internet dan key yang aktif. Data petani dan password tidak termasuk dalam ZIP.
