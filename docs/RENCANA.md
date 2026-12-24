# Rencana (diperbarui Boss 24 Des 2026)

- **Nama aplikasi:** Qiraati - Informasi Qiraati Cabang Sidoarjo
- **Rencana domain:** `qiraatisidoarjo.com`
- **Pengguna:** guru Qiraati se-cabang Sidoarjo, tanpa akun login. **Admin:** pengurus cabang, masuk lewat `/admin`.

## Tiga pintu
- **Web publik** (`/`): konsep portal modern seperti `almanshur.id` dalam tema **Qahwa** (beranda, profil, dokumentasi kegiatan, artikel, kalender, kontak, dan ajakan pasang aplikasi).
  - **Tanpa pratinjau Al-Qur'an** di halaman web publik.
  - Tetap ada tombol **Buka Aplikasi** yang mengarah ke pemasangan aplikasi di ponsel.
  - **Tanpa bahasa developer** (seperti "PWA", "cache", dll.) di seluruh tampilan publik maupun aplikasi guru — gunakan bahasa awam yang ramah guru dan masyarakat.
  - **Footer** menyamai struktur `almanshur.id` (4 kolom: identitas/logo/sosmed/Google Maps, layanan/kegiatan, tautan cepat, kontak resmi; baris bawah hak cipta, kebijakan privasi, jumlah pengunjung, dan logo *Dikembangkan bersama Bakafrawi Project*).
- **Aplikasi guru** (`/app` dan Android): Al-Qur'an, kalender lengkap, dan fitur berikutnya.
- **Admin** (`/admin`): pola pengelolaan seperti `Almanshur Web` tetapi lebih rapi — bisa menyunting **seluruh isi tulisan, foto, dan sakelar bagian web publik** (dengan riwayat cadangan dan pelindung konflik versi), selain kalender, dokumentasi, artikel, tanda waqaf, qari, koreksi Hijriah, dan akun admin.
- Kalender ada di dua tempat dari satu sumber data: agenda ringkas di web publik, kalender lengkap di aplikasi guru.

## Versi pertama
1. **Web publik + pengaturan admin** (semua isi tulisan web dapat diedit dari admin, sampai rapi).
2. **Aplikasi guru** (dipasang di layar utama HP & Android):
   - **Al-Qur'an** seperti di Ammu: mushaf 15 baris 604 halaman, indeks Juz/Surah/Manzil, cari ayat, penanda, terakhir dibaca, murottal, tafsir, tanda Waqaf/Washal/Ibtida'.
   - **Kalender kegiatan** cabang: Masehi, Hijriah, pasaran, libur nasional, tetap terbaca saat tanpa internet.
3. **Admin lengkap:** seluruh isi web, artikel, dokumentasi, kalender, tanda waqaf, identitas, qari, koreksi Hijriah, akun admin.

## Tanda waqaf: cabang sumbernya, Ammu mengikuti
- Semua admin cabang boleh menyunting. Alur: draf → terbitkan, dengan riwayat yang bisa dikembalikan.
- Isi awal disalin dari Ammu (445 tanda di 40 halaman per 23 Des 2026; sebagian berformat lama yang tidak tergambar).
- Boss tetap bisa menyunting di Ammu. Suntingan itu hanya tampil di Ammu.
- Ammu mengambil PERUBAHAN baru cabang per tanda, bukan menimpa sehalaman:
  tempat kosong → ditambah; tempat sama tetapi berbeda → cabang yang dipakai; cabang menghapus tanda asal cabang → ikut terhapus; tanda Boss yang tidak disentuh cabang → tetap.
- Kedua aplikasi wajib memakai gambar halaman yang sama persis (posisi tanda = persen dari gambar).
- Kunci database Ammu tidak pernah disimpan di aplikasi ini.

## Teknologi (dikunci Boss 24 Des 2026)
- **Web publik, aplikasi guru di peramban, dan admin:** **SvelteKit 5** + `@sveltejs/adapter-cloudflare` (Cloudflare Workers) + Tailwind CSS + **Motion & GSAP** (animasi GPU ringan di semua perangkat).
- **Android:** Kotlin (Jetpack Compose, animasi bawaannya).
- **Data & login admin:** Supabase terpisah.

## Urutan
1. Kunci desain & motif bintang (menunggu gambar contoh Boss).
2. Bangun **Web publik** + struktur **pengaturan admin** (edit semua tulisan web) sampai rapi.
3. Lanjut ke **Aplikasi guru** (Al-Qur'an + Kalender lengkap) dan **Admin penuh** (termasuk editor tanda waqaf).
4. Uji HP → web (`qiraatisidoarjo.com`) → Play Store.
5. Sambungan sinkronisasi tanda waqaf ke Ammu.

## Belum beres sebelum tayang
ID aplikasi Android, izin nama/logo Qiraati, tashih LPMQ dan izin sumber mushaf, slot proyek gratis Supabase.

## Catatan dari mockup
- Tanggal Hijriah mockup maju 1 hari dari tangkapan layar Ammu (23 Des 2026 = 14 Rajab di mockup, 13 Rajab di Ammu). Dugaan: Ammu memakai koreksi Hijriah -1, mockup 0. Pastikan nilai awal koreksi bersama cabang.
- Kegiatan beberapa hari yang berjam diekspor ke .ics sebagai acara seharian, jamnya di keterangan.
