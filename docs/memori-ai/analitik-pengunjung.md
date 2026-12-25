# Analitik Pengunjung & Pengaturan Teks Penuh (24 Des 2026)

- **Analitik Pengunjung (seragam `almanshur.id`):**
  - Utilitas murni: `src/lib/utils/kunjungan.ts` + tes `src/lib/utils/kunjungan.test.ts` (anti-bot, 1 pengunjung unik per hari WIB, asal perujuk, validasi origin `qiraatisidoarjo.com` + `localhost`).
  - Endpoint: `src/routes/api/kunjungan/+server.ts` (`POST` catat, `GET` ringkas untuk lencana footer `#lencanaPengunjungFooter`, `GET ?rinci=1` untuk tab **Analitik Pengunjung** di `/admin`).
  - Saat ini berjalan di **mode pratinjau lokal** (penyimpan memori proses server dev) karena proyek Supabase Qiraati belum dibuat. Skema tabel + RPC siap pakai disimpan di `docs/sql-analitik-kunjungan.sql`.
  - Sesi admin diabaikan dari hitungan lewat kunci `localStorage` `qiraati_sidoarjo_admin_aktif` (disetel saat masuk `/admin`, dihapus saat keluar).
- **Versi Pengaturan:** `PENGATURAN_BAWAAN.versi` kini `'8'` (`src/lib/data/pengaturan.ts`; versi lama dinaikkan otomatis saat dibaca), memuat `halaman_lain` (Kalender, Dokumentasi, Artikel, Kebijakan Privasi), semua judul/label halaman `/profil`, tulisan bergerak (`pita_berjalan`), menu navigasi, dan teks komponen footer/beranda agar 100% bisa disunting dari `/admin`.
