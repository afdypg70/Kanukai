# KanuKai

Website penghubung customer dengan pengrajin furniture untuk pembuatan custom dan perawatan kayu. Dibuat dengan HTML, CSS, JavaScript, Service Worker, dan Supabase (Database, Storage, Realtime).

## Isi project

- `index.html` : beranda, filter kota/kayu/urutan, daftar pengrajin & portofolio, pencarian lanjutan
- `pembuatan.html` / `perawatan.html` : form pesanan (3 langkah)
- `customer.html` : negosiasi, pembatalan pesanan, upload bukti pembayaran Escrow, pantau foto progres, sengketa/refund, ulasan
- `pengrajin.html` : orderan masuk, negosiasi, update progres + unggah foto dokumentasi, manajemen profil & portofolio layanan
- `admin.html` : verifikasi pengrajin, konfirmasi bukti pembayaran Escrow, mediasi sengketa/refund, pantau pesanan & pengguna
- `sw.js` : Service Worker dengan cache versioning (`kanukai-v2`), network-first auto-update, dan listener Web Push (`push` & `notificationclick`)
- `supabase/` : skrip opsional migrasi SQL (`schema_updates.sql`) & Edge Function VAPID Web Push (`functions/send-web-push/index.ts`)

## Alur singkat

1. Customer isi form pesanan, lalu pesanan masuk ke ruang negosiasi (atau batalkan sebelum pembayaran).
2. Pengrajin terverifikasi mengirim penawaran harga dan estimasi waktu.
3. Customer dan pengrajin bisa terima, tolak, atau nego harga (maksimal 3x per pihak).
4. Setelah deal, customer mengunggah bukti pembayaran Escrow untuk diverifikasi oleh Admin.
5. Setelah diverifikasi Admin, pengrajin memperbarui progres pengerjaan (5 tahap) beserta foto dokumentasi.
6. Jika ada kendala setelah pembayaran Escrow, customer dapat mengajukan komplain/refund untuk dimediasi Admin.

## Akun demo

| Peran | Email | Password |
|---|---|---|
| Customer | fakhri@kanukai.com | customer123 |
| Pengrajin | afdy@kanukai.com | pengrajin123 |
| Pengrajin | gara@kanukai.com | pengrajin123 |
| Pengrajin | naufal@kanukai.com | pengrajin123 |
| Pengrajin (belum diverifikasi) | dimas@kanukai.com | pengrajin123 |
| Admin | admin@kanukai.com | admin123 |
