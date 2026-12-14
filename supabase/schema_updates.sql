-- Opsional: migrasi kolom native untuk tabel Supabase KanuKai.
-- Aplikasi sudah kompatibel penuh dengan skema dasar melalui JSONB & metadata,
-- namun menjalankan SQL ini akan menambahkan kolom native & mengaktifkan Realtime penuh.

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS telepon text DEFAULT '',
  ADD COLUMN IF NOT EXISTS alamat text DEFAULT '',
  ADD COLUMN IF NOT EXISTS foto_profil text DEFAULT '',
  ADD COLUMN IF NOT EXISTS spesialisasi_kayu jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS harga_min numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS harga_max numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS portofolio jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS push_sub jsonb DEFAULT NULL;

-- Pastikan publikasi Supabase Realtime aktif untuk tabel users, pesanan, dan notifikasi
ALTER PUBLICATION supabase_realtime ADD TABLE public.users;
ALTER PUBLICATION supabase_realtime ADD TABLE public.pesanan;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifikasi;
