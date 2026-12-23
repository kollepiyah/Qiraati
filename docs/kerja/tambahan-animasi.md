# Tambahan tugas dari Boss

Berlaku untuk berkas yang sedang kamu kerjakan. Isi tugas semula tetap.

## Animasi (permintaan Boss)
Muat `aset/motion.js` (Motion 15, global `Motion`: `Motion.animate`, `Motion.stagger`, `Motion.inView`, `Motion.scroll`, `Motion.spring`) sebelum skrip halamanmu. Tanpa pustaka lain.
- Gerak harus menjelaskan apa yang berubah: lembar naik dari bawah, bulan bergeser ke arah yang dipilih, halaman mushaf berpindah searah usapan, garis bertitik digambar dari titik awal ke titik akhir.
- Garis bertitik yang tergambar adalah gerak khas aplikasi ini. Pakai di satu momen penting per layar, jangan di semua tempat.
- 150-300 ms untuk tanggapan sentuhan; satu momen pembuka boleh sampai 700 ms. Hanya transform dan opacity (garis: scaleX). Bisa disela, tidak menunda ketukan.
- Jangan membuat setiap bagian muncul dari bawah saat digulir. Teks Al-Qur'an dan gambar mushaf tidak diberi efek selain perpindahan halaman.
- `prefers-reduced-motion: reduce` mematikan semuanya (periksa lewat matchMedia, karena Motion tidak tunduk pada CSS), dan isi harus tetap terlihat bila animasi tidak berjalan.
