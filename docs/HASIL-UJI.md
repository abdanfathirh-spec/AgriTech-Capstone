# Hasil verifikasi AgriTech

Pengujian memakai database terpisah, dua akun petani sementara dan identitas admin pengujian. Data demo lokal pengguna tidak disalin.

| Pemeriksaan | Hasil |
|---|---|
| Instalasi bersih dari package-lock dan build Vite | Lulus |
| Daftar dan login dua petani; pembatasan data lintas pemilik | Lulus melalui API dan MongoDB 7 |
| Tambah, edit, kalender, hapus tanaman dan larangan menghapus lahan berisi tanaman | Lulus melalui API |
| Jurnal air, kelembapan, hara, irigasi dan gejala, baca kembali hasil tersimpan | Lulus |
| Produk, pesanan dua unit, percobaan ulang pesanan yang sama, stok dan riwayat per petani | Lulus |
| Tambah stok serta verifikasi profil oleh admin | Lulus |
| Konsultasi, konfirmasi, penyelesaian dan privasi permintaan | Lulus |
| Topik forum dan balasan dari akun lain | Lulus |
| Navigasi masuk, tambah lahan/tanaman, jurnal, ekspor CSV dan forum | Lulus melalui Chromium |
| Halaman dashboard pada lebar 390 piksel | Lulus pemeriksaan luapan horizontal |
| Cuaca dengan kota dan koordinat; pemetaan kondisi serta prakiraan | Lulus dengan respons uji. Ulangi melalui OpenWeather dengan key lokal untuk bukti live |
| Penolakan koordinat salah dan key kosong | Lulus melalui API |

## Bukti tampilan

![Halaman masuk](bukti/01-masuk.png)

![Dashboard data uji](bukti/02-dashboard.png)

![Jurnal dan ringkasan](bukti/03-jurnal.png)

## Uji yang dapat diulang

Jalankan npm ci, npm run build dan node --test tests/weather.test.mjs dari folder proyek. Ikuti alur demonstrasi di README untuk menguji layanan nyata dan izin lokasi perangkat. Gunakan database khusus demo jika akan mencoba penghapusan.
