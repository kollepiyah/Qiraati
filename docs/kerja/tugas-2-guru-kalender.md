# Tugas: mockup Kalender kegiatan (sisi guru)

## Hasil
`docs/mockup/guru-kalender.html` dan tangkapan layar `docs/kerja/guru-kalender-*.png`.

## Isi
Pakai rangka `.tinjau` > `.jajaran` > `figure` > `.hp` dari dasar.css untuk tampilan HP, ditambah satu tampilan lebar (laptop) di bawahnya.
1. **Kalender bulan.** Kisi 7 kolom mulai Minggu; tiap sel: tanggal Masehi besar, tanggal Hijriah (angka Arab) kecil, pasaran. Data per tanggal ada di DATA.hari (1 Nov 2026 s.d. 31 Mar 2027); hBulan berbasis 1 terhadap DATA.bulanHijri. Hari ini = DATA.hariIni. Pindah bulan berfungsi dan berhenti rapi di batas data. Judul memuat rentang bulan Hijriah. Minggu dan libur memakai --libur; Jumat tidak perlu diwarnai hijau karena hijau milik tanda washal.
2. **Ciri khas:** kegiatan beberapa hari digambar sebagai garis bertitik (.rentang) yang membentang melintasi tanggalnya di dalam kisi, dan tersambung benar bila berganti minggu. Kegiatan satu hari cukup satu titik. Uji dengan "Tashih calon guru" (28–30 Des 2026) dan "Pelatihan waqaf dan ibtida'" (16–17 Jan 2027, melewati pergantian minggu).
3. **Daftar kegiatan bulan itu** di bawah kisi, urut tanggal, kegiatan dan libur bisa dibedakan tanpa mengandalkan warna saja.
4. **Rincian** saat tanggal atau kegiatan diketuk: judul, tanggal, jam, tempat, peserta, catatan; tombol bagikan (teks siap kirim WhatsApp, salin ke papan klip) dan tambah ke kalender HP (unduh .ics yang sah). Tanggal tanpa kegiatan tetap menampilkan Masehi, Hijriah, pasaran.
5. **Keadaan khusus**, tampilkan sebagai layar tersendiri: bulan tanpa kegiatan; sedang offline (data terakhir tetap tampil, disebut kapan terakhir diperbarui); gagal memuat pertama kali (dengan tombol coba lagi).
Navigasi bawah: Beranda, Al-Qur'an, Kalender (aktif), Pengaturan.
Rujukan perilaku: Ammu `vue-app/src/views/KalenderKegiatanView.vue`. Jangan bawa konsep lembaga/shift pondok.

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
