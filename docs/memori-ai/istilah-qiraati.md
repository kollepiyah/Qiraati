# Istilah Baku & Keputusan Konten Qiraati Cabang Sidoarjo (24 Des 2026)

- **Kode Induk Cabang:** `01.04` (Koordinator Pendidikan Al-Qur'an Metode Qiraati Cabang Sidoarjo, di bawah Koordinator Pusat Semarang).
- **Empat Amanah Cabang (bukan ketua/bendahara):**
  1. `Amanah Tashih`
  2. `Amanah Buku`
  3. `Amanah Metodologi`
  4. `Amanah Sekretaris`
- **Lima Pilar Program Qiraati:**
  1. `TPQ Pagi` (bersama TPQ Sore/Reguler)
  2. `Pra PTPT` (Pra Pasca TPQ Program Tahfizh, tadarrus bin-nazhar 5 level: ½ sampai 3 juz sekali duduk)
  3. `PTPT` (Pasca TPQ Program Tahfizh, 30 juz bil-ghaib pola lajo tanpa harus mondok)
  4. `PPPH` (Pasca PTPT Program Hadits)
  5. `PKBM` (Pusat Kegiatan Belajar Masyarakat, pendidikan kesetaraan pendamping)
- **Penopang mutu guru:** `LPD` (Lembaga Pembinaan Dewasa) sebagai wadah pembinaan calon guru sebelum Pra Tashih Korcam, Tashih Cabang, dan penerimaan Syahadah Qiraati, dilanjutkan `MMQ` (Majelis Mu'allimil Qur'an).
- **Istilah kegiatan resmi:** `MMQ`, `LPD`, `Pra Tashih`, `Tashih Calon Guru`, `Syahadah Qiraati`, `Imtas` (Imtihan Akhir Santri periode Muharram & Rajab), `Seremonial PTPT`, `Haflah Khataman`, dan `Qiraati 5 Jilid`. Hindari istilah generik seperti `wilayah timur/barat` atau istilah teknis seperti `Web Publik`, `kisi`, `server`, `PWA`, `cache`.
- **Nama aplikasi & header resmi (Boss 24 Des 2026):** **`i-Qiraati`** dengan sub-judul **`Cabang Sidoarjo`** (`manifest.webmanifest`, `Navbar`, dan `/app`).
- **Istilah mushaf waqaf (Boss 24 Des 2026):** Selalu gunakan **`Al-Qur'an Waqaf Ibtida'`** sebagai pengganti istilah `tanda waqaf cabang` di seluruh teks UI publik, aplikasi `i-Qiraati`, dan panel admin.
- **Struktur Beranda & Agenda (Boss 24 Des 2026):**
  - Hero: eyebrow `Qiraati 5 Jilid Cabang Sidoarjo`, tanpa tautan `Kenali Lima Pilar Qiraati`, label kartu kalender `Kalender Qiraati Cabang Sidoarjo`, kartu nama Kiai menempel rapi di tepi pudar bawah foto.
  - Bawah Pita Berjalan: langsung **`Tentang Qiraati`** → **Lima Pilar Program Qiraati** + LPD (tanpa blok Profil Cabang & 4 Amanah di Beranda; halaman `/profil` tetap tersedia di menu atas).
  - Banner Sambutan (`Koordinator Cabang Qiraati Sidoarjo`): tanpa tulisan Bismillah dan tanpa tautan baca profil lengkap.
  - Seksi **`Informasi` — `Agenda & Dokumentasi`** serta seluruh kalender (`/kalender`, `/app/kalender`, `/admin`): hanya memuat **`Agenda Umum`** dan **`Agenda Korcam`** (seperti khataman, MMQ Korcam, seremonial PTPT) — **tidak mencantumkan hari libur nasional**.
- **15 Korcam Sidoarjo (Disertasi Dr. Yusuf Muhajir Ilallah 2024, Tabel 3.4 hlm. 156):** Waru (`01.04.01`) sampai Tarik (`01.04.15`), dengan gabungan Krian & Balongbendo, Krembung & Porong, serta Tanggulangin & Jabon.
- **Arahan Header & Footer:** Tombol `Buka Aplikasi` dihapus dari header (`Navbar.svelte`), scrollbar kanan disembunyikan (`app.css`), dan logo Bakafrawi di footer memakai versi transparan tanpa teks `Powered by` (seragam dengan `almanshur.id`).
- **Istilah Peran Cabang (Boss 24 Des 2026):** Jangan pernah memakai kata `"pengurus"` atau `"kepengurusan"` di teks tampilan UI; selalu gunakan **`"amanah"`** / **`"Amanah Cabang"`**.
- **Nama Resmi Empat Amanah Cabang Sidoarjo & Frasa Pilihan Boss (24 Des 2026):**
  - Amanah Tashih: `Ustadzah Hj. Siti Rufaidah`
  - Amanah Buku: `Ustadzah Hj. Hanif Mufidah`
  - Amanah Metodologi: `Ustadzah Hj. Mas'adah`
  - Amanah Sekretaris: `Ustadz Anas Bachtiar`
  - Frasa pilihan Boss: `Pondok Laju`, `LPD & Imtas Calon Guru`, `Muthola'ah Waqaf Ibtida' & Pelayanan Buku`, dan semboyan `"Menjaga amanah guru, berkhidmah tanpa ragu"`.
- **Nama hari & susunan Beranda aplikasi (Boss 24 Des 2026):** Seluruh nama hari di situs, aplikasi, dan kalender wajib memakai **`Ahad`** (jangan pernah pakai `Minggu`/`Min`). Di Beranda aplikasi `i-Qiraati`, urutan konten: kepala setengah bintang Qiraati (logo tunggal + lokasi otomatis ala Ammu tanpa tombol Ganti + jadwal sholat tanpa notifikasi adzan) → **4 ikon 3D ala `IkonIbadah` Ammu (`Al-Qur'an`, `Jadwal Sholat`, `Kalender`, `Terjemah & Tafsir`)** → pencarian → kartu `Lanjutkan Membaca` → **`Agenda Terdekat`** (tersaring otomatis sesuai Korcam lokasi) → **`Artikel & Kajian`**. Tampilan **Kalender** mengikuti kisi tipis ala Ammu HP (`kisi-nu`, `Ahad`, tanpa libur nasional) dan **Terjemah & Tafsir** mengikuti pola 3 tab NU Online (`Terjemah`, `Tafsir Tahlili`, `Tafsir Wajiz`, sumber Kemenag RI).
