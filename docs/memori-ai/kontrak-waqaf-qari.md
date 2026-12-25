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
- **Aturan simpan (v.1.0.2):** layar baca dan panel sama-sama lewat `quran/waqafCabang.ts` → `utils/simpanWaqaf.ts`. Jangan menulis `waqaf_halaman` dari tempat lain.
  - Tulisan bersyarat pada `diperbarui_pada`. Nol baris berubah = ada yang lebih dulu menyimpan (baca ulang, gabungkan), atau ditolak hak akses bila versinya ternyata masih sama.
  - Peramban bisa mengirim ulang permintaan tanpa memberi tahu. Baris yang versi dan isinya sama dengan kiriman sendiri dianggap milik sendiri, bukan bentrok.
  - Satu rangkaian sunting = satu baris `waqaf_riwayat`. Keadaan yang tergantikan dicatat dengan id `awal-<halaman>-<versi>`.
- **`[]` berarti memang dikosongkan**, bukan "tidak ada data". Peta di perangkat menyimpannya apa adanya; tanda bawaan hanya untuk HP yang belum pernah menerima peta cabang.
- **Jangan `stopPropagation` pada klik di elemen yang memuat tautan.** SvelteKit mendengarkan klik di akar; yang terhenti menjadi muat ulang penuh. Saring di penerimanya (lihat `onKetukLayar`).
- **Uji:** sesudah masuk akun, tunggu ±1 detik sebelum pindah alamat; lembar masuk menutup lewat `history.back()`.
