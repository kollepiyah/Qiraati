---
name: PWA iQiraati, Edit In-App & Waqaf Ammu
description: Keputusan desain PWA /app, login username opsional Amanah Cabang, edit langsung di dalam app, splash screen ikon app, dan salinan 40 halaman waqaf Ammu (25 Des 2026)
---

# PWA iQiraati, Edit In-App & Waqaf Ammu

- **Penamaan & Ikon:** Nama aplikasi resmi diseragamkan menjadi **`iQiraati`** (tanpa tanda hubung `-`). Ikon aplikasi memakai Opsi 3A (logo Qiraati semi-3D cokelat di `/img/app-icon-512.png`, `/img/app-icon-192.png`, `/img/app-icon-maskable-512.png`).
- **Splash Screen (`src/app.html`):** Memakai ikon app (`/img/app-icon-512.png`) dengan latar pola bintang 8 sudut Qiraati inline SVG dan durasi tahan ~1,35 dtk + fade 0,4 dtk (~1,75 dtk). Jalur gambar splash WAJIB absolut (`/img/...`, bukan `%sveltekit.assets%` relatif) agar tidak 404 saat pengguna membuka rute dalam seperti `/app/quran/3`.
- **Konsep Beranda `/app`:** Publik tetap mengakses seluruh `/app` **tanpa login**. Beranda memuat SEMUA menu (8 ikon 3D, sejak 25 Des 2026 menggantikan menu samping; lihat [navigasi dan jarak aman](navigasi-jarak-aman.md)), lokasi otomatis/manual ala Ammu (tanpa tulisan "Ganti" dan tanpa notifikasi adzan), perhitungan sholat & Hijriah Almanak Falakiyah NU, dan selalu memakai istilah **`Ahad`** (bukan Minggu).
- **Edit Harian Langsung di Dalam `/app`:** Untuk PWA/Android, Amanah Cabang tidak perlu pindah ke `/admin`. Login opsional memakai **username polos** (`@iqiraati.local`) langsung lewat modal ringkas di `/app/pengaturan` (`src/lib/stores/amanahApp.svelte.ts`), lalu kontrol edit otomatis terbuka di:
  1. `/app/quran/[halaman]` — editor Waqaf Ibtida' klik kotak kata PDF (`boxes-juz-XX.json` dari Ammu) dengan rumus `yBottom - 1.05 + offsetY`, geser Naik/Turun, 4 warna sakral, Undo/Redo, dan simpan otomatis ke Supabase `waqaf_halaman`.
  2. `/app/kalender` — tambah/edit/hapus `Agenda Umum` & `Agenda Korcam` (tanpa libur nasional) + koreksi Hijriah.
  3. `/app/artikel` & `/app/artikel/[slug]` — tulis/edit/hapus artikel Tiptap (termasuk lihat draf) + unggah foto ke bucket `media-qiraati`.
  4. `/app/dokumentasi` — galeri album & tambah/edit/hapus album serta unggah banyak foto sekaligus.
- **Ringkas UI:** Layar `/app/pengaturan` dan form login dijaga ringkas tanpa caption panjang dan tanpa menyebut istilah `"tema Qahwa"` atau `"Tanpa Login"`.
- **Kesetaraan Al-Qur'an dengan Ammu:** Layar indeks `/app/quran` mengikuti `QuranIndeksView` Ammu tanpa lencana `"Tersimpan"`, sedangkan `/app/quran/[halaman]` mengikuti `QuranBacaView` Ammu (render 2D `<canvas>`, safe-area iOS, tap toggle kontrol, tekan lama menu ayat).
- **Salinan Waqaf Ammu:** 40 halaman (hal. `2–31` dan `132–141`, total 434 tanda koordinat valid) hasil editan Boss di Ammu sudah disalin ke `src/lib/data/waqafAmmu.json` (sebagai dasar `WAQAF_BAWAAN`) dan migrasi SQL idempoten `supabase/migrations/20261225090000_salin_waqaf_ammu.sql`.
