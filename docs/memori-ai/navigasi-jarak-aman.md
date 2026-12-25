---
name: Navigasi, jarak aman iOS & bilah status
description: Keputusan Boss 25 Des 2026 untuk tampilan /app (dan Android nanti) serta aturan CSS supaya tidak terpotong di PWA iOS
---

# Navigasi, jarak aman iOS & bilah status

**Keputusan Boss (25 Des 2026)**
- `/app` dan Android **tanpa menu samping**; 8 menu langsung di Beranda + navbar bawah berlekuk, Beranda di tengah.
- Web publik desktop: paragraf "Dalam pandangan Islam…" di **bawah foto Kyai**; di HP urutannya tetap.
- Mushaf **mendatar = selebar layar**, boleh digulir ke bawah. Laptop dengan tetikus tetap satu halaman utuh setinggi layar.
- Bilah status Android natif meniru Ammu: ikut tema dan motif (rinciannya di `docs/RENCANA.md`).

**Aturan jarak aman (`src/app.css`)** — belum dicoba di iPhone sungguhan
- Warna bilah status iOS 26 = latar `<body>`; celah di dasar layar = latar `<html>`. Satu sumber: `--latar-atas` dan `--latar-bawah`, lalu `samakanWarnaStatusBar()` menyalinnya ke `theme-color`. Jangan menulis `theme-color` langsung di layar.
- Tulisan bilah status PWA selalu putih di iOS lama, jadi layar berkepala terang diberi alas `.app-bilah-status`.
- WebKit mengukur `100dvh` dan `fixed inset-0` lebih pendek setinggi garis Home. Lapisan penuh memakai `.app-lapis` (dialog yang di tengah pada layar lebar ditambah `.app-lapis-tengah`), dan isi lembar diberi `padding-bottom: calc(… + var(--aman-lembar))`. Tombol latar di dalamnya `absolute inset-0`, bukan `fixed`.
- `--app-dok` = tinggi ruang bawah yang terpakai (navbar atau garis Home). Pakai untuk jarak isi dan pesan singkat, jangan angka tetap.
- `.app-kanvas` = gradien + motif bintang (dijangkarkan ke tengah atas layar supaya bersambung); `.app-kepala` = kepala layar; `.app-pita` = pita selebar layar dengan isi di kolom 680px.
- Ukuran tanda waqaf memakai satuan `cqw`, ikut membesar saat halaman selebar layar. Lebar potongan gambar mushaf tidak boleh diubah (posisi tanda = persen gambar).

**Cara menguji tanpa menyentuh produksi**
- `npm run build` menanam alamat Supabase asli. Untuk uji, kosongkan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` lewat `process.env`, lalu `vite.createBuilder({root}, null)` + `buildApp()` (`vite.build()` saja tidak membangun apa-apa). `vite preview` harus dinyalakan ulang setiap habis build.
- Server dev lambat pada muat pertama; pengukuran layar lebih benar di build.
