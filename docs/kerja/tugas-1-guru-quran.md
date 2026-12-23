# Tugas: mockup Beranda dan Al-Qur'an (sisi guru)

## Hasil
`docs/mockup/guru-quran.html` dan tangkapan layar `docs/kerja/guru-quran-*.png`.

## Isi
Pakai rangka `.tinjau` > `.jajaran` > `figure` > `.hp` dari dasar.css: beberapa layar HP berjajar, masing-masing interaktif.
1. **Beranda.** Tanggal hari ini (DATA.hariIni: Masehi, Hijriah, pasaran), "Lanjutkan membaca" (halaman mushaf terakhir), kegiatan terdekat dari DATA.kegiatan, jalan ke Al-Qur'an dan Kalender. Aplikasi ini hanya punya dua fitur, jadi jangan membuat kisi ikon menu. Buat susunan yang memang pas untuk dua hal itu.
2. **Indeks Al-Qur'an.** Tab Juz (bawaan), Surah, Manzil dari DATA.meta; teks Arab juz memakai `.quran`. Terakhir dibaca di atas. Penanda dan pencarian surah/nomor ayat berfungsi atas data meta. Sediakan keadaan pencarian tanpa hasil.
3. **Baca mushaf.** Halaman 24 (aset/halaman/024.webp) dengan tanda waqaf lewat `gambarTanda(wadah, DATA.tanda[24])`. Gambar memenuhi lebar layar, latar --kertas, keterangan surah/juz di atas dan nomor halaman di bawah. Bisa geser/ketuk ke halaman 25 lalu kembali. Arah mushaf: halaman berikutnya ada di KIRI. Ketuk layar memunculkan/menyembunyikan bilah alat.
4. **Lembar ayat** (muncul saat ayat dipilih di layar baca): putar murottal, ulangi, tafsir, tandai, salin, bagikan. Yang butuh internet diberi keterangan. Untuk mockup, tombol memberi umpan balik singkat yang jujur ("Contoh: murottal diputar di aplikasi jadi").
5. **Pengaturan baca:** tampilkan tanda waqaf (berfungsi pada layar baca), arti empat tanda dengan contoh garisnya (dari JENIS_TANDA), qari, tema terang/gelap mushaf (berfungsi), layar tetap menyala.
Navigasi bawah: Beranda, Al-Qur'an, Kalender, Pengaturan. Layar baca tanpa navigasi bawah.
Rujukan perilaku: Ammu `vue-app/src/views/publik/QuranIndeksView.vue`, `QuranBacaView.vue`, `components/publik/PengaturanQuran.vue`. Ikuti fungsinya, bukan warna tokanya.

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
