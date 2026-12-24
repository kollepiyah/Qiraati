# Kontrak Data Waqaf & Qari Antar Layar (24 Des 2026)

- **Empat warna sakral metode Ibu Sa'ad (identik dengan Ammu):**
  - `waqaf`: Merah `#EF4444` (label kiri `Waqaf`)
  - `waqaf_ibtida`: Biru `#4285F4` (label kiri `Waqaf`, tombol `Waqaf + Ibtida'`)
  - `washal`: Hijau `#84CC16` (label kanan `Washal`)
  - `ibtida`: Kuning `#EAB308` (label kanan `Ibtida'`)
- **Kunci penyimpanan lokal sementara (sebelum Supabase tersambung):**
  - `qiraati_sidoarjo_waqaf_v1` (`Record<string, TandaWaqaf[]>`, halaman `"1"`..`"604"`, koordinat persen `x1, x2, y`)
  - `qiraati_sidoarjo_waqaf_riwayat_v1` (riwayat terbitan & rollback editor admin)
  - `qiraati_sidoarjo_qari_v1` (daftar qari aktif murottal)
- **Sumber gambar mushaf resmi (sama persis dengan Ammu v3):** `https://ammu.almanshur.id/data/quran/pages/{001..604}.webp?v=3`, menyatu ke kertas terang memakai `mix-blend-mode: multiply`.
