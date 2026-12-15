# KanuKai

Platform web penghubung pelanggan (*customer*) dengan pengrajin furnitur untuk layanan pembuatan kustom (*custom*) dan perawatan kayu. Dibangun menggunakan HTML, CSS, JavaScript, Service Worker (PWA), serta Supabase (Database, Storage, dan Realtime).

## Isi Proyek

- `index.html`: Halaman beranda, filter kota/jenis kayu/urutan, daftar pengrajin beserta portofolio, dan pencarian lanjutan.
- `pembuatan.html` / `perawatan.html`: Formulir pemesanan layanan pembuatan furnitur kustom dan perawatan kayu (3 langkah).
- `customer.html`: Dasbor pelanggan untuk negosiasi harga, pembatalan pesanan, unggah bukti pembayaran *escrow*, pemantauan foto progres, pengajuan sengketa/pengembalian dana (*refund*), dan ulasan.
- `pengrajin.html`: Dasbor pengrajin untuk mengelola pesanan masuk, negosiasi harga, pembaruan progres (5 tahap) beserta foto dokumentasi, manajemen profil, dan portofolio layanan.
- `admin.html`: Panel admin untuk verifikasi akun pengrajin, konfirmasi bukti pembayaran *escrow*, mediasi sengketa/pengembalian dana, serta pemantauan pesanan dan pengguna.
- `js/`: Modul logika aplikasi (konfigurasi klien Supabase, autentikasi, sinkronisasi *realtime*, negosiasi, kalkulasi estimasi harga, dan manajemen peran).
- `css/`: Lembar gaya (*stylesheet*) antarmuka pengguna dan tata letak responsif.
- `sw.js`: *Service Worker* untuk *caching* aset, pembaruan otomatis (*network-first*), dan pendengar notifikasi *Web Push* (`push` & `notificationclick`).
- `supabase/`: Skrip migrasi basis data SQL (`schema_updates.sql`) dan *Edge Function* pengiriman *Web Push* (`functions/send-web-push/index.ts`).

## Cara Menjalankan Aplikasi

1. Ekstrak seluruh isi arsip proyek ke dalam satu folder.
2. Buka folder proyek menggunakan Visual Studio Code.
3. Jalankan aplikasi melalui ekstensi **Live Server** (klik kanan pada `index.html` lalu pilih **Open with Live Server**) atau server HTTP lokal lainnya agar fitur *Service Worker* dan modul berjalan normal.
4. Pastikan perangkat terhubung ke internet untuk mengakses layanan basis data dan penyimpanan Supabase.

## Alur Singkat Sistem

1. Pelanggan mengisi formulir pemesanan, lalu pesanan masuk ke ruang negosiasi (atau dapat dibatalkan sebelum pembayaran).
2. Pengrajin terverifikasi mengirimkan penawaran harga beserta estimasi waktu pengerjaan.
3. Pelanggan dan pengrajin dapat menerima, menolak, atau melakukan tawar-menawar harga (maksimal 3 kali per pihak).
4. Setelah kesepakatan harga tercapai (*deal*), pelanggan mengunggah bukti pembayaran *escrow* untuk diverifikasi oleh Admin.
5. Setelah pembayaran diverifikasi Admin, pengrajin memperbarui progres pengerjaan (5 tahap) disertai foto dokumentasi.
6. Apabila terjadi kendala setelah pembayaran *escrow*, pelanggan dapat mengajukan komplain atau pengembalian dana (*refund*) untuk dimediasi oleh Admin.

## Akun Demo

| Peran | Email | Password |
| Customer | fakhri@kanukai.com | customer123 |
| Pengrajin | afdy@kanukai.com | pengrajin123 |
| Pengrajin | gara@kanukai.com | pengrajin123 |
| Pengrajin | naufal@kanukai.com | pengrajin123 |
| Pengrajin (belum diverifikasi) | dimas@kanukai.com | pengrajin123 |
| Admin | admin@kanukai.com | admin123 |