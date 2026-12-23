# Rencana (disetujui Boss 23 Des 2026)

**Pengguna:** guru Qiraati se-cabang Sidoarjo, tanpa akun login. **Admin:** pengurus cabang, masuk lewat `/admin`.

## Versi pertama
1. **Al-Qur'an** seperti di Ammu: mushaf 15 baris 604 halaman, indeks Juz/Surah/Manzil, cari ayat, penanda, terakhir dibaca, murottal, tafsir, tanda Waqaf/Washal/Ibtida'.
2. **Kalender kegiatan** cabang: Masehi, Hijriah, pasaran, libur nasional.
3. **Admin** (pola Bakafrawi.com/admin): kalender, tanda waqaf, identitas, qari, koreksi Hijriah, akun admin.

## Tanda waqaf: cabang sumbernya, Ammu mengikuti
- Semua admin cabang boleh menyunting. Alur: draf → terbitkan, dengan riwayat yang bisa dikembalikan.
- Isi awal disalin dari Ammu (445 tanda di 40 halaman per 23 Des 2026; sebagian berformat lama yang tidak tergambar).
- Boss tetap bisa menyunting di Ammu. Suntingan itu hanya tampil di Ammu.
- Ammu mengambil PERUBAHAN baru cabang per tanda, bukan menimpa sehalaman:
  tempat kosong → ditambah; tempat sama tetapi berbeda → cabang yang dipakai; cabang menghapus tanda asal cabang → ikut terhapus; tanda Boss yang tidak disentuh cabang → tetap.
- Kedua aplikasi wajib memakai gambar halaman yang sama persis (posisi tanda = persen dari gambar).
- Kunci database Ammu tidak pernah disimpan di aplikasi ini.

## Teknologi
Vue + Capacitor Android. Cloudflare untuk web dan server kecil; Supabase terpisah untuk data dan login admin.

## Urutan
1. Mockup → persetujuan Boss. 2. Al-Qur'an. 3. Kalender dan admin. 4. Uji HP → web → Play Store. 5. Sambungan ke Ammu.

## Belum beres sebelum tayang
Nama dan ID aplikasi, izin nama/logo Qiraati, tashih LPMQ dan izin sumber mushaf, slot proyek gratis Supabase.
