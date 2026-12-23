# Tambahan tugas dari Boss untuk mockup admin

Isi tugas semula tetap, dengan editor waqaf tetap yang terpenting. Aplikasi ini kini juga punya web publik (beranda, profil, dokumentasi kegiatan, artikel, kalender), jadi admin perlu mengisinya. Tambahkan menu:
- **Artikel:** daftar (draf / terbit), tulis dan ubah (judul, ringkasan, isi, foto utama, tanggal), pratinjau, terbitkan, tarik kembali, hapus dengan konfirmasi.
- **Dokumentasi:** album kegiatan (judul, tanggal, keterangan, foto-foto), unggah banyak foto sekaligus lewat pemilih berkas dengan pratinjau lokal, teks keterangan tiap foto, pilih sampul, hapus. Album bisa ditautkan ke kegiatan di kalender. Ingatkan admin untuk memastikan izin sebelum memasang foto anak.
- **Profil dan beranda web:** teks profil cabang, susunan pengurus (nama, jabatan), kontak, kalimat pembuka beranda.
Kelompokkan navigasi supaya tetap mudah: isi web, aplikasi guru (kalender, waqaf, qari, Hijriah), dan pengelolaan (akun, identitas). Kalender dipakai bersama web dan aplikasi; tulis itu di layarnya.

## Animasi (permintaan Boss)
Muat `aset/motion.js` (Motion 15, global `Motion`: `Motion.animate`, `Motion.stagger`, `Motion.inView`, `Motion.scroll`, `Motion.spring`) sebelum skrip halamanmu. Tanpa pustaka lain.
- Gerak harus menjelaskan apa yang berubah: lembar naik dari bawah, bulan bergeser ke arah yang dipilih, halaman mushaf berpindah searah usapan, garis bertitik digambar dari titik awal ke titik akhir.
- Garis bertitik yang tergambar adalah gerak khas aplikasi ini. Pakai di satu momen penting per layar, jangan di semua tempat.
- 150-300 ms untuk tanggapan sentuhan; satu momen pembuka boleh sampai 700 ms. Hanya transform dan opacity (garis: scaleX). Bisa disela, tidak menunda ketukan.
- Jangan membuat setiap bagian muncul dari bawah saat digulir. Teks Al-Qur'an dan gambar mushaf tidak diberi efek selain perpindahan halaman.
- `prefers-reduced-motion: reduce` mematikan semuanya (periksa lewat matchMedia, karena Motion tidak tunduk pada CSS), dan isi harus tetap terlihat bila animasi tidak berjalan.
