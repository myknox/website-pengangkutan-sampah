# WargaBersih — Website Pengelolaan & Pengangkutan Sampah Warga

Website statis berbasis HTML, CSS, dan JavaScript murni yang siap langsung di-hosting di **GitHub Pages** sehingga dapat diakses oleh semua orang melalui tautan publik tanpa `localhost`.

## Fitur Fungsional

1. **Aktor Pengguna & Manajemen Akses**
   - **Admin / RT**: Mengelola seluruh data warga, petugas, jadwal & rute, harga & verifikasi pembayaran, pengaduan, serta pengumuman.
   - **Petugas Pengangkut**: Melihat jadwal & rute blok yang ditugaskan, mencatat status pengangkutan (`Selesai`, `Tertunda`, `Tidak Terangkut`) per blok, serta mengunggah **foto bukti**.
   - **Warga**: Melihat jadwal & pengingat pengangkutan, mengecek status & foto bukti pengangkutan, membayar langganan (Transfer Bank / E-Wallet QRIS + upload bukti), mengajukan pengaduan (bug web atau kinerja petugas), mengelola profil/No. KK/Blok/No. Rumah, serta menerima pengumuman perubahan jadwal.

2. **Akun Demo Siap Pakai**
   Di halaman login tersedia tombol **Login Cepat (Mode Demo)** untuk langsung mencoba ketiga peran:
   - `admin` / sandi `123` (Admin / Ketua RT)
   - `petugas1` / sandi `123` (Petugas Pengangkut)
   - `warga1` / sandi `123` (Warga)

## Cara Online-kan di GitHub Pages (Tanpa Localhost)

1. Buat repository baru di GitHub (misalnya `website-pengangkutan-sampah`), pastikan visibilitasnya **Public**.
2. Upload seluruh file di folder ini (`index.html`, `styles.css`, `data.js`, `app.js`, `README.md`) ke branch `main`.
   - Bisa langsung lewat web GitHub (**Add file -> Upload files** -> drag & drop semua file -> **Commit changes**), atau lewat Git CLI jika sudah terpasang.
3. Buka menu **Settings** di repository GitHub Anda -> pilih **Pages** di sidebar kiri.
4. Pada bagian **Build and deployment**:
   - **Source**: pilih `Deploy from a branch`
   - **Branch**: pilih `main` dan folder `/ (root)`, lalu klik **Save**.
5. Tunggu 1–2 menit, lalu refresh halaman **Pages**. Tautan publik website Anda akan muncul (contoh: `https://username.github.io/website-pengangkutan-sampah/`), dan bisa langsung dibuka oleh semua warga tanpa `localhost`.
