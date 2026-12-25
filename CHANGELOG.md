# Catatan perubahan iQiraati

Gaya nomornya sama dengan Ammu (Boss, 25 Des 2026): `v.MAJOR.MINOR.PATCH`, PATCH berhenti di 9 (sesudah `v.1.0.9` rilis berikutnya `v.1.1.0`), dan satu nomor untuk web, PWA, dan Android nanti. Nomor naik hanya kalau versi sebelumnya sudah tayang. Yang terbaru di atas.

## [v.1.0.2] — 2026-12-25 — Penyunting tanda waqaf: bertanya dulu, punya riwayat, dan tidak saling menimpa

**Belum tayang.** Tanpa migrasi; cukup `npm run deploy`.

**Menyunting dari layar baca**
- "Hapus Semua" bertanya dulu: tombolnya berubah menjadi "Yakin Hapus?" dan baru menghapus di ketukan kedua. Mengetuk yang lain membatalkannya.
- Setiap suntingan tercatat di Riwayat Terbitan panel, dengan nama penyuntingnya. Keadaan sebelum disunting ikut dicatat, jadi halaman yang telanjur dikosongkan bisa dikembalikan utuh.
- Kalau internet putus, tertulis "Belum tersimpan" beserta sebabnya, lalu dikirim lagi sendiri setelah tersambung, juga sesudah pindah layar. Selama masih ada yang tertunda, peramban menahan aplikasi ditutup. Kalau tetap ditutup, suntingan itu hilang.
- Edit tidak menyala bila isi terbaru halaman belum terbaca, supaya tidak menyunting di atas isi lama.

**Dua orang menyunting halaman yang sama**
- Dulu yang menyimpan belakangan menghapus kerja yang lain tanpa kabar. Sekarang tanda yang berbeda digabungkan, dan penyuntingnya diberi tahu.
- Tanda yang sama diubah berbeda: layar baca memakai yang lebih dulu tersimpan. Panel berhenti dulu dan menjelaskan; menekan Terbitkan sekali lagi berarti memang sengaja diganti.
- "Urungkan" hanya membatalkan suntingan sendiri.

**Panel**
- Menerbitkan beberapa halaman sekaligus mencatat riwayat semuanya. Dulu tidak satu pun masuk ke database.
- Riwayat bisa disaring per halaman.
- Kalimat "sampai ke Ammu paling lama sekitar 1 jam" diganti dengan keadaan sebenarnya: Ammu belum tersambung.

**HP guru tanpa internet**
- Halaman yang sudah dikosongkan tetap kosong. Dulu tanda bawaan aplikasi muncul lagi.

**Ketemu saat menguji**
- Tombol panah dan Cari di bilah atas mushaf memuat ulang seluruh aplikasi. Sekarang langsung berpindah.
- Pemberitahuan yang panjang di layar baca tampil lebih lama dan tidak menutup bilah sunting.

## [v.1.0.1] — 2026-12-25 — Tombol Kembali, buka tanpa internet, dan unduhan mushaf

Tiga syarat sebelum versi Android, semuanya di aplikasi guru (`/app`). **Tayang 25 Des**, tanpa migrasi.

**Tombol Kembali HP**
- Kembali menutup lembar, dialog, atau foto besar yang sedang terbuka dulu, baru meninggalkan layar. Yang bertumpuk ditutup satu per satu.
- Menutup lewat tombol atau latar tidak menyisakan langkah kosong, jadi Kembali berikutnya langsung ke layar sebelumnya.
- Kembali di formulir artikel menyimpan tulisannya sebagai draf. Kalau HP itu menolak menyimpan draf, formulirnya tetap terbuka dan memberi tahu.

**Dibuka tanpa internet**
- Cukup satu kunjungan. Dulu baru terbuka sesudah kunjungan kedua, karena halamannya belum ikut disimpan saat aplikasi dipasang.
- Alamat yang belum tersimpan mengantar ke Beranda aplikasi. Halaman `/admin` dan jawaban `/api` tidak pernah disimpan di HP.

**Unduhan mushaf (±50 MB)**
- Tidak muncul sendiri lagi. Yang tampil hanya tawaran kecil di bawah layar Al-Qur'an.
- Boleh ditutup selama mengunduh; unduhannya tetap berjalan, juga saat pindah layar. "Batalkan" menghentikannya.
- Yang terhenti dilanjutkan dari halaman terakhir, juga sesudah aplikasi ditutup. Halaman yang sudah ada tidak diunduh dua kali.
- Pesan gagalnya berbahasa Indonesia dan menyebut apa yang perlu dilakukan, dulu "Failed to fetch". Halaman mushaf dan tafsir yang gagal dimuat ikut memakainya.
- Status dan tombolnya sama di layar Al-Qur'an, Pengaturan Baca, dan Pengaturan.

**Ketemu saat menguji**
- Layar Al-Qur'an yang dibuka dari "Daftar Penanda Ayat" di Pengaturan tidak terkunci lagi di tab penanda.
- Pengaturan Baca di HP mendatar bisa digulir. Dulu bagian atasnya terpotong.
- Juz dan nama surah di kepala mushaf selalu milik halaman yang dibuka. Dulu halaman yang belum atau gagal dimuat tertulis "Juz 1" (contohnya halaman 300, seharusnya Juz 15) atau memakai label halaman sebelumnya. Daftar lompat ke juz dan surah juga tidak kosong lagi saat itu.

## [v.1.0.0] — 2026-12-25 — Aplikasi guru tanpa menu samping, isi dari database

Gelombang 1 dan 2 **tayang 25 Des** (build 14.13), sesudah migrasinya. Semula dicatat sebagai 0.2.0; Boss menetapkan nomornya 1.0.0.

**Aplikasi guru (`/app`)**
- Menu samping dihapus di semua ukuran layar. Delapan menu kini langsung di Beranda: Al-Qur'an, Jadwal Sholat, Kalender, Terjemah & Tafsir, Artikel, Dokumentasi, Situs Cabang, Pengaturan.
- Navbar bawah baru: Beranda di tengah, dengan lekuk naik dan tombol bulat tembaga yang mengalir ke tab aktif. Langsung pindah tanpa animasi bila HP disetel mengurangi gerak.
- Mushaf mendatar memenuhi lebar layar dan digulir ke bawah. Sebelumnya di tablet mendatar halaman hanya dua pertiga lebar layar. Tanda waqaf ikut membesar.
- Jarak atas dan bawah dirapikan untuk iPhone: bilah status diberi alas warna dan motif tema, semua lembar bawah dan dialog melewati garis Home tanpa menutup tombolnya.
- Warna bilah status mengikuti tema. Sebelumnya tertahan di warna layar pembuka karena kode berhenti sebelum tema terbaca.
- Kepala layar memakai motif bintang dan selebar layar di tablet dan laptop; isinya seragam di kolom 680px.
- Tautan kembali di Dokumentasi menuju Beranda.

**Web publik**
- Beranda desktop: paragraf "Dalam pandangan Islam…" pindah ke bawah foto Kyai supaya kolom kanan tidak kosong. Urutan di HP tidak berubah.

### Gelombang 2: perbaikan hasil audit

Butuh dua migrasi (`20261225130000` dan `20261225131000`) lewat `supabase db push` **sebelum** deploy. Kalau terbalik, situs menulis "Data belum bisa dimuat".

**Isi yang tampil ke pengunjung**
- Agenda, album, dan artikel hanya dari database. Isi contoh tidak lagi tampil di situs yang tayang; layar yang kosong atau gagal dimuat mengatakannya apa adanya. Sebabnya tabel punya RLS tetapi belum punya hak akses (`GRANT`), jadi pengunjung selalu mendapat contoh.
- Dua artikel panduan yang dulu hanya tersimpan di kode disalin ke database supaya tetap tampil dan bisa disunting.
- "Hari ini", agenda terdekat, dan kalender web publik memakai tanggal sebenarnya (WIB). Dulu berhenti di 24 Desember. Kalender publik bisa dibuka ke bulan mana pun.
- Alamat dan surel dengan domain yang belum terdaftar tidak tampil lagi. Keduanya muncul sendiri begitu diisi di panel.
- Jumlah foto album dihitung dari foto yang benar-benar terunggah.
- Tautan yang dibagikan ke WhatsApp membawa judul, ringkasan, dan gambar. Artikel dan album memakai sampulnya sendiri.
- Menu web publik di HP bisa digulir saat HP rebah, jadi tombol "Amanah" terjangkau.

**Panel dan penyuntingan di aplikasi**
- Beranda dan Profil tidak bisa mati lagi karena FAQ kosong atau nomor pilar kembar. Baris kosong dibuang saat disimpan.
- Hapus agenda, hapus album, dan Kembalikan Bawaan bertanya dulu.
- Simpan selalu ke database dulu. Kalau gagal, isian tetap di form dan alasannya ditulis merah; tidak ada lagi "berhasil disimpan" yang sebenarnya hanya di perangkat itu.
- Peramban memperingatkan bila tab panel ditutup saat ada suntingan atau draf waqaf yang belum disimpan.
- Terbit waqaf yang gagal tidak menghapus drafnya.
- Tulisan artikel di aplikasi tersimpan otomatis sebagai draf di HP itu dan muncul lagi saat dibuka. Tombol "Buang Draf" untuk mulai dari kosong.
- Qari yang dinonaktifkan di panel hilang dari aplikasi guru, urutannya ikut panel. Guru yang memakai qari itu pindah ke qari pertama.
- Menu Akun Amanah meminta akun sendiri didaftarkan lebih dulu, dan memberi tahu akun yang belum terdaftar bahwa suntingannya tidak akan tersimpan.

### Gelombang 3: nomor versi

**Tayang 25 Des** (build 14.29).

- Nomor versi tampil sebagai `v.1.0.0` di Pengaturan aplikasi (seksi Tentang iQiraati) dan di kartu masuk panel Amanah. Sumbernya satu, `package.json`, jadi tidak ada layar yang tertinggal di nomor lama.

## [v.0.1.0] — 2026-12-24 — Versi pertama

Tayang 24–25 Desember 2026.

Web publik, aplikasi guru (`/app`), dan panel Amanah Cabang (`/admin`) versi pertama.
