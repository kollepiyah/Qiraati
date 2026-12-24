# Arah desain (dikunci Boss 24 Des 2026)

- **Paket Katalog Bakafrawi:** **Qahwa** — krem hangat (`#f7f2ea`), midnight gelap (`#1a2332`), aksen tembaga/emas (`#c58f5c`, teks tembaga gelap `#7d4e21` di atas terang) serasi dengan logo Qiraati cokelat-emas (`docs/mockup/aset/logo.png`). Aman dari 4 warna tanda waqaf (merah, biru, hijau, kuning) dan hijau toska Ammu.
- **Tipografi:** Judul serif **Fraunces** (normal + true italic untuk kata sorotan), isi & antarmuka **Figtree** (angka nol tanpa coretan, `tabular-nums` untuk tanggal/jam), Arab umum **Scheherazade New**, Al-Qur'an **LPMQ Isep Misbah**.
- **Struktur web publik:** Konsep portal modern mengikuti `almanshur.id` (selang-seling gelap midnight dan terang krem/putih, navbar pill mengambang, pita berjalan, tab agenda/dokumentasi, footer 4 kolom + baris bawah Bakafrawi), **tanpa pratinjau Al-Qur'an di web publik**, tetap ada tombol **Buka Aplikasi** yang mengarah ke pemasangan aplikasi di HP.
- **Motif latar:** Ganti pola kotak/berlian menjadi **efek bintang 8 sudut seperti logo Qiraati** (menunggu gambar contoh dari Boss).
- **Ciri khas tanda rentang:** Garis bertitik `●──●` dari tanda waqaf, hanya untuk menyatakan rentang (kegiatan beberapa hari) atau posisi.
- **Bahasa antarmuka:** Bebas istilah teknis/dev (jangan tulis "PWA", "cache", dll.) di web publik maupun aplikasi guru; gunakan bahasa awam yang akrab bagi guru dan masyarakat.
- **Tombol & proporsi:** Hirarki ukuran tombol dirapikan agar seimbang dan nyaman disentuh di semua ukuran layar.
- **Stack & animasi:** **SvelteKit 5** + `@sveltejs/adapter-cloudflare`, animasi **Motion + GSAP** (kaya namun ringan 60fps di semua perangkat: GPU `transform`/`opacity` saja, nol idle loop, efek spotlight/tilt hanya di desktop, patuh `prefers-reduced-motion`). Android tetap **Kotlin (Jetpack Compose)** (rujukan di Lek Kopi App `android-native`).
- **Catatan sejarah desain:** Sebelum 24 Des 2026 sempat diuji mockup ungu manggis `#542344` + Vue; keputusan 24 Des menggantinya ke paket Qahwa + SvelteKit 5 + Motion & GSAP.
