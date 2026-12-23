# Tugas: mockup halaman Admin cabang

## Hasil
`docs/mockup/admin.html` dan tangkapan layar `docs/kerja/admin-*.png`.

## Isi
Satu aplikasi admin interaktif, BUKAN jajaran bingkai HP: responsif penuh dari 390px (HP) sampai laptop. Di laptop navigasi di kiri; di HP navigasi yang ringkas. Pola rujukan: Bakafrawi.com/admin (`D:\Aplikasi Project\Bakafrawi Site\src\components\admin\`, hanya dibaca). Data berubah di memori halaman saja; muat ulang = kembali ke awal.
1. **Masuk:** email dan sandi, keadaan salah sandi, lupa sandi. Untuk mockup, sandi "contoh" berhasil dan selain itu gagal; tulis petunjuk itu di halaman.
2. **Kalender:** daftar kegiatan (akan datang / sudah lewat), tambah, ubah, hapus dengan konfirmasi. Isian: judul, tanggal mulai, tanggal selesai, jam, tempat, peserta, catatan, jenis (kegiatan/libur). Validasi: judul wajib, tanggal selesai tidak boleh sebelum mulai. Simpan langsung tampil untuk guru; katakan begitu.
3. **Tanda waqaf (bagian terpenting):** pilih halaman, gambar mushaf hal. 24 dengan `gambarTanda` dan kotak kata dari DATA.kotakKata[24] (array baris berisi [x1,y1,x2,y2] dalam persen). Ketuk satu kata, atau kata awal lalu kata akhir pada baris yang sama → pratinjau garis → pilih salah satu dari empat jenis (JENIS_TANDA) → terpasang. y garis = tepi bawah kotak baris dikurangi ±0.8. Ketuk garis yang ada → ganti jenis atau hapus. Urungkan dan ulangi. Perubahan menjadi DRAF: tampilkan jumlah perubahan dan ringkasannya (ditambah/diganti/dihapus) sebelum **Terbitkan**. Katakan jelas bahwa menerbitkan akan sampai ke semua guru dan juga ke Ammu. Peringatkan bila pindah menu dengan draf belum diterbitkan. Halaman selain 24 boleh ditampilkan (aset/halaman: 001, 002, 003, 025, 139) dalam keadaan "belum ada tanda". Harus nyaman di HP: bilah alat di bawah, tidak menutupi baris yang disunting.
   **Riwayat:** siapa, kapan, halaman berapa, apa yang berubah, tombol kembalikan (menjadi draf baru, bukan langsung terbit).
4. **Pengaturan:** identitas (nama aplikasi, logo, warna, kontak cabang), daftar qari, koreksi Hijriah (-2 s.d. +2 hari dengan pratinjau tanggal hari ini).
5. **Akun admin:** daftar, undang lewat email, cabut akses dengan konfirmasi. Semua admin punya hak yang sama. Pakai nama rekaan seperti "Admin contoh 1".
Rujukan editor waqaf: Ammu `vue-app/src/views/publik/QuranBacaView.vue` (mode edit) dan `src/utils/quranWaqaf.js`.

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
