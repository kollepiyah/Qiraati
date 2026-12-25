# Audit iQiraati — 25 Desember 2026

Cakupan: web publik, aplikasi guru `/app`, panel `/admin`, kesiapan Android.

**Status 25 Desember 2026:** beres dan sudah tayang di `v.1.0.0`: poin **1–5, 7–11, 14–16** (poin 5 kecuali sitemap); di `v.1.0.1`: poin **19–21**. Beres di kode (`v.1.0.2`), belum tayang: poin **12, 13, 17, 18**. Masih terbuka: 6, 22–32, dan sitemap.

Tanda: **[uji]** = dibuktikan dengan percobaan. **[kode]** = terbaca dari kode, belum dicoba. **✔** = sudah diperbaiki dan diuji ulang.
Repo ini publik, jadi temuan keamanan **tidak ditulis di sini**; rinciannya sudah disampaikan langsung ke Boss.

## A. Terlihat oleh cabang sekarang

1. ✔ **[uji] Isi situs yang tayang masih contoh bawaan.** Tabel di database menolak dibaca publik (galat 42501: migrasi memasang RLS tetapi tidak ada `GRANT`). Agenda dan album yang tampil adalah contoh, bukan kegiatan sungguhan. Suntingan Amanah hampir pasti juga tidak sampai ke pengunjung.
2. ✔ **[uji] "Hari ini" di web publik tertahan di 24 Desember 2026.** Sumbernya `HARI_REFERENSI` di `src/lib/data/konten.ts`, dipakai beranda, kalender, dan panel. Kalender publik hanya memuat November 2026 sampai Maret 2027. Di `/app` tanggalnya benar.
3. ✔ **[uji] `qiraatisidoarjo.com` belum terdaftar**, padahal alamat dan surel `sekretariat@qiraatisidoarjo.com` tampil di semua halaman publik.
4. ✔ **[uji] Album menampilkan "Foto belum diunggah"** sementara lencananya menyebut "4 foto" atau "3 foto".
5. ✔ **[uji] Tautan yang dibagikan ke WhatsApp tidak punya gambar dan judul sendiri** (tidak ada tag Open Graph, keterangan semua halaman sama). `/sitemap.xml` masih 404.
6. **[uji] Gambar artikel terlalu berat:** satu artikel memuat tiga gambar 2,2 sampai 2,4 MB, padahal tampil selebar HP.
7. ✔ **[uji] Menu web publik di HP mendatar:** tombol "Amanah" terpotong dan tidak bisa digulir.

## B. Sebelum Amanah mengisi data sungguhan

8. ✔ **[uji] Beranda publik bisa mati total ("500 Internal Error").** Terjadi bila dua pertanyaan FAQ kosong tersimpan, atau pilar pertama dihapus lalu ditambah pilar baru (nomornya kembar). Profil ikut mati untuk kasus pilar. Sebabnya daftar memakai nomor atau teks sebagai kunci; ganti dengan id tetap dan tolak isian kosong.
9. ✔ **[uji] Hapus agenda dan hapus album di panel langsung terjadi** sekali ketuk tanpa konfirmasi. Hapus artikel sudah memakai konfirmasi. **[kode]** "Kembalikan Bawaan" juga langsung mengganti seluruh pengaturan.
10. ✔ **[uji] Menulis artikel di `/app` lalu menekan "Tutup" menghapus tulisan** tanpa peringatan dan tanpa draf. Panel `/admin` sudah punya draf otomatis.
11. ✔ **[uji] Menutup tab panel saat ada perubahan belum disimpan** tidak memberi peringatan.
12. ✔ **[uji] "Hapus Semua" tanda waqaf di pembaca** langsung menghapus tanpa konfirmasi. Tombol Urungkan ada, tetapi hanya selama penyunting terbuka.
13. ✔ **[uji] Dua penyunting waqaf dengan aturan berbeda.** Panel memakai draf → terbitkan + riwayat. Pembaca menyimpan langsung setiap 250 ms tanpa riwayat. Keduanya tidak memeriksa suntingan orang lain.
14. ✔ **[kode] Gagal menerbitkan waqaf atau menyimpan artikel dapat menghilangkan pekerjaan**, karena salinan lokal ditandai selesai sebelum server menjawab.
15. ✔ **[kode] Sesi login yang kedaluwarsa tetap menampilkan "berhasil disimpan"**, padahal hanya tersimpan di perangkat itu.
16. ✔ **[uji] Setelan Qari tidak berpengaruh:** qari yang dinonaktifkan di panel tetap muncul di aplikasi guru.
17. ✔ **[uji] Panel menulis "sampai ke Ammu paling lama sekitar 1 jam"**, tetapi di Ammu belum ada kode yang mengambil data dari sini. Yang diperbaiki kalimatnya; sambungan ke Ammu belum dibuat.
18. ✔ **[uji] Halaman waqaf yang dikosongkan bisa muncul lagi tandanya** sebentar atau saat tanpa internet (40 halaman salinan Ammu: 2–31 dan 132–141).

## C. Sebelum versi Android

19. ✔ **[uji] Tombol Kembali HP meninggalkan layar** saat lembar atau dialog terbuka, bukan menutup lembarnya. Ammu sudah memakai riwayat langkah (`useLangkahRiwayat`).
20. ✔ **[uji] Tanpa internet setelah kunjungan pertama, aplikasi tidak terbuka.** Baru aman setelah kunjungan kedua karena service worker tidak menyimpan halaman `/app` saat dipasang.
21. ✔ **[uji] Dialog unduh Al-Qur'an (±50 MB) muncul sendiri**, tidak bisa ditutup selama mengunduh, dan kegagalannya berbahasa Inggris ("Failed to fetch").
22. **[uji] Setiap layar membaca enam tabel database** (12 sampai 16 permintaan, ±20 KB terkompresi dengan data rekaan). Setelah data terbuka, pakai cache agar kuota gratis tidak cepat habis.
23. **[uji] Kode penyunting artikel ikut terunduh oleh pembaca** (405 KB, layar lain 262 KB).
24. Belum ada proyek Android. Akun developer Play Store sudah ada. ID aplikasi, izin nama dan logo Qiraati, tashih, dan lainnya menyusul (keputusan Boss 25 Des 2026).

## D. Kerapian

25. **[uji] Tombol kecil di HP (di bawah 44 px):** beranda publik 35, kalender 25, dokumentasi 24, artikel 22, profil 19, Pengaturan `/app` 12. Sebagian besar tautan kaki halaman. Banyak huruf 9 sampai 11 px.
26. **[uji] Isian panel:** menu Profil punya 104 isian tanpa label yang dikenali pembaca layar. Huruf isian di bawah 16 px membuat iPhone memperbesar layar sendiri.
27. **[uji] Kotak "Foto sampul" berwarna putih** di formulir `/app` bertema gelap.
28. Pembaca memakai kotak centang, Pengaturan memakai sakelar. Kotak pencarian berbeda ukuran.
29. Istilah pengembang masih terlihat: "Supabase", "Unduh JSON", "Bookmark".
30. Logika kembar di beberapa berkas (jenis tanda, daftar qari, kategori album, slug). Dua berkas lebih dari 2.000 baris (`admin/+page.svelte` dan pembaca mushaf).
31. Belum ada tes untuk penyimpanan data dan formulir. Dari service worker baru aturannya yang bertes.
32. **[uji] Kartu artikel tanpa sampul menyisakan ruang kosong** di beranda desktop bila bersebelahan dengan kartu bersampul.

## Sudah beres (v.1.0.0, tayang 25 Desember 2026)

Gelombang 1: paragraf beranda desktop, menu samping `/app` dihapus, navbar berlekuk, mushaf mendatar selebar layar, jarak atas dan bawah iPhone, warna bilah status mengikuti tema. Gelombang 2: poin bertanda ✔ di atas, kecuali 19–21 (`v.1.0.1`, tayang 25 Des) serta 12, 13, 17, dan 18 (`v.1.0.2`, belum tayang). Rinciannya di `CHANGELOG.md`.

## Yang sudah baik

- 19 layar × 12 ukuran (320 sampai 1920 px, tegak dan mendatar): 228 pengukuran, tidak ada yang melebar atau terpotong, tanpa galat.
- Panel admin 12 menu × 4 ukuran: semua terbuka, tidak ada yang melebar.
- Simpan, gagal simpan, hapus, terbit waqaf, dan unggah gambar diuji ujung ke ujung dengan database tiruan di komputer sendiri (data rekaan, migrasi asli).
- Teks mushaf tampil 1,7 detik di Wi-Fi dan 5,5 detik di HP lambat; halaman berikutnya 0,9 detik.
- Jadwal sholat, tanggal Hijriah, pasaran, pencarian, tombol Kembali, simpanan tanpa internet, dan unduhan mushaf punya tes.

## Pembanding

- **Ammu:** pola tablet, mushaf mendatar, jarak aman, dan riwayat langkah untuk tombol Kembali sudah diikuti. Kecepatan tidak dibandingkan karena web Ammu meminta login.
- **Lek Kopi:** halaman depannya 927 KB, `/app` 887 KB, jadi setara. Tombol kecil Lek Kopi 13 dari 25, `/app` 2 dari 20. Proyek `android-native` (Kotlin + Compose, `minSdk 24`, `targetSdk 36`) bisa jadi kerangka Android iQiraati, termasuk `enableEdgeToEdge`.

## Belum diuji

iPhone dan Android sungguhan, pembaca layar, unduhan 50 MB yang sesungguhnya sampai selesai (alurnya sudah diuji dengan sumber tiruan), dan simpan data dengan akun Amanah asli.
