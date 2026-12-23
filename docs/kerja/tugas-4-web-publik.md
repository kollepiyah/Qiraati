# Tugas: mockup Web publik cabang

## Hasil
`docs/mockup/web-publik.html` dan tangkapan layar `docs/kerja/web-publik-*.png`.

## Isi
Situs publik sungguhan, BUKAN jajaran bingkai HP (abaikan .tinjau/.hp): responsif dari 390px sampai laptop. Satu berkas; pindah halaman lewat hash (#/, #/profil, #/dokumentasi, #/artikel, #/kalender) dengan tombol kembali peramban tetap bekerja dan judul dokumen ikut berganti. Pembaca: guru, wali santri, dan masyarakat Sidoarjo.
1. **Beranda.** Pembuka memakai benda paling khas dari dunia ini: potongan mushaf (aset/halaman/024.webp) dengan garis tanda waqaf yang tergambar satu per satu memakai DATA.tanda[24]. Jangan memakai pola angka besar dan statistik. Lalu: kegiatan terdekat, dokumentasi terbaru, artikel terbaru, dan ajakan memasang aplikasi guru. Beri tiap bagian susunan yang sesuai isinya, jangan tiga baris kartu yang sama.
2. **Profil.** Tentang cabang, susunan pengurus, kontak. Semua isinya contoh dan ditandai begitu.
3. **Dokumentasi kegiatan.** Album foto, lalu isi album dengan penampil foto (keyboard, geser, Escape). Belum ada foto asli: pakai bidang warna polos dari variabel dasar.css bertuliskan "Foto contoh" dengan rasio yang beragam. Jangan mengambil foto dari internet atau membuat gambar orang.
4. **Artikel.** Daftar dan halaman baca yang nyaman (panjang baris maksimal 70 huruf). Isi artikel contoh membahas hal praktis seperti cara memakai kalender atau persiapan pelatihan. JANGAN menulis ayat, hadis, hukum agama, atau kutipan tokoh.
5. **Kalender.** Agenda dari DATA.kegiatan dan DATA.libur: daftar per bulan dengan rincian; kegiatan beberapa hari memakai garis bertitik (.rentang). Kalender kisi lengkap dengan Hijriah dan pasaran ada di aplikasi guru.
6. **Ajakan aplikasi.** Al-Qur'an hanya tersedia di aplikasi (PWA dan Android), tidak bisa dibaca di web publik. Jelaskan manfaatnya dan cara memasang di Android dan iPhone. Play Store belum ada: tulis "Segera di Play Store", bukan tautan palsu.
Sertakan keadaan kosong untuk dokumentasi dan artikel (bisa dilihat lewat `?kosong=1`). Tautan kecil "Masuk admin" di kaki halaman menuju admin.html; aplikasi guru menuju guru-quran.html.

## Animasi (permintaan Boss)
Muat `aset/motion.js` (Motion 15, global `Motion`: `Motion.animate`, `Motion.stagger`, `Motion.inView`, `Motion.scroll`, `Motion.spring`) sebelum skrip halamanmu. Tanpa pustaka lain.
- Gerak harus menjelaskan apa yang berubah: lembar naik dari bawah, bulan bergeser ke arah yang dipilih, halaman mushaf berpindah searah usapan, garis bertitik digambar dari titik awal ke titik akhir.
- Garis bertitik yang tergambar adalah gerak khas aplikasi ini. Pakai di satu momen penting per layar, jangan di semua tempat.
- 150-300 ms untuk tanggapan sentuhan; satu momen pembuka boleh sampai 700 ms. Hanya transform dan opacity (garis: scaleX). Bisa disela, tidak menunda ketukan.
- Jangan membuat setiap bagian muncul dari bawah saat digulir. Teks Al-Qur'an dan gambar mushaf tidak diberi efek selain perpindahan halaman.
- `prefers-reduced-motion: reduce` mematikan semuanya (periksa lewat matchMedia, karena Motion tidak tunduk pada CSS), dan isi harus tetap terlihat bila animasi tidak berjalan.

## Konteks
Aplikasi baru untuk guru Qiraati se-cabang Sidoarjo. Guru memakai tanpa login; pengurus cabang mengelola lewat halaman admin. Tahap ini HANYA mockup HTML untuk disetujui pemilik ("Boss"). Baca dulu: `AGENTS.md`, `docs/RENCANA.md`, `docs/mockup/dasar.css`, `docs/mockup/dasar.js`, dan bentuk isi `docs/mockup/aset/data.js` (window.DATA).

## Aturan kerja
- Folder kerja: `D:\Aplikasi Project\Qiraati`. Kamu HANYA boleh membuat/mengubah berkas yang disebut di "Hasil". Jangan ubah dasar.css, dasar.js, aset/, atau berkas worker lain. Bila dasar.css kurang sesuatu, tulis gaya itu di `<style>` halamanmu memakai variabel yang ada dan laporkan.
- `D:\Aplikasi Project\Ammu` boleh DIBACA sebagai rujukan, tidak boleh diubah.
- Jangan commit, push, deploy, memasang paket, atau menghubungi database/server. Tanpa CDN: semua aset lokal.
- Halaman harus jalan dibuka langsung lewat file:// (pakai `<script src>`, jangan fetch atau ES module).
- HTML + CSS + JS polos, satu berkas, muat `dasar.css`, `aset/data.js`, `dasar.js`.

## Aturan desain
- Warna, huruf, dan radius hanya dari variabel dasar.css. Empat warna tanda waqaf tidak dipakai untuk arti lain. Libur memakai --libur.
- Garis bertitik (.rentang) adalah satu-satunya hiasan khas dan hanya untuk rentang atau posisi. Selebihnya tenang dan rapi.
- Hindari: kartu seragam bertumpuk dengan bayangan abu, gradasi hiasan, label HURUF KAPITAL renggang, teks digabung titik tengah (A · B · C), panah pada tombol, emoji. Pakai daftar bergaris pemisah tipis bila isinya memang daftar.
- Ikon: SVG garis sederhana sebaris (stroke currentColor, tebal 1.75), konsisten.
- Teks antarmuka minimal 14px (kecuali isi sel kalender dan label tanda waqaf), sasaran sentuh minimal 44px, kontras teks minimal 4.5:1, fokus keyboard terlihat, semua tombol ikon ber-aria-label, dialog bisa ditutup dengan Escape.
- Bahasa Indonesia sederhana, kata kerja langsung ("Simpan kegiatan"), huruf besar hanya di awal kalimat. Sebagian guru berusia lanjut.
- Nama aplikasi belum ada: tulis "Nama aplikasi" apa adanya. Jangan mengarang nama, logo, orang, nomor telepon, atau alamat sungguhan. Data rekaan diberi tanda "contoh".
- JANGAN mengetik atau mengarang teks Al-Qur'an. Ayat hanya dari gambar mushaf atau dari window.DATA.meta.
- Semua kontrol yang terlihat harus berfungsi di mockup, atau tidak usah ditampilkan.

## Bukti selesai
Buka halamanmu di peramban pada lebar 390px dan 1280px, periksa sendiri: tidak ada gulir mendatar di badan halaman, tidak ada galat konsol, semua kontrol bekerja. Simpan tangkapan layar ke `docs/kerja/`. Di laporan akhir sebutkan: berkas, layar dan keadaan yang ada, apa yang diuji beserta hasilnya, apa yang TIDAK sempat diuji, dan pilihan desain yang perlu diputuskan Boss.
