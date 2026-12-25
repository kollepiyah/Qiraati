---
name: Database sumber kebenaran & uji tanpa produksi
description: Aturan simpan (database dulu), isi contoh hanya di pratinjau, jebakan RLS/$effect/kunci daftar, pratinjau tautan WhatsApp, dan cara menguji dengan database tiruan (25 Des 2026)
---

# Database sumber kebenaran & uji tanpa produksi

**Menyimpan**
- Urutannya selalu: `siapkanTulisAmanah()` (`src/lib/supabase/client.ts`) → tulis ke database → baru ubah store dan `localStorage`. Gagal = form tetap terbuka dengan alasannya. Dulu salinan lokal diubah lebih dulu, jadi Amanah melihat "berhasil" padahal pengunjung tidak menerima apa-apa.
- RLS memblokir `UPDATE`/`DELETE` **tanpa galat**: jawabannya sukses dengan 0 baris. Karena itu selalu `.select('id')` lalu `galatTanpaBaris(res)`.
- Nol baris saat membaca `amanah_cabang` belum tentu tabelnya kosong, bisa karena RLS. Tanyakan ke fungsi `adalah_amanah_aktif()`.

**Isi contoh**
- `konten.ts` hanya untuk mode pratinjau (alamat Supabase kosong). Di situs yang tersambung database, layar kosong memakai `situs.teksKosong(...)`.
- Entri yang dulu "disimpan" lewat panel sebelum hak akses dibuka hanya ada di peramban penyuntingnya, tidak pernah sampai ke database.

**Jebakan Svelte dan Workers**
- `$effect` pengisi form hanya boleh bergantung pada `terbuka`; isinya dibungkus `untrack`. Kalau tidak, data yang datang belakangan menimpa ketikan.
- Daftar yang isinya bisa disunting dari panel (FAQ, pilar, misi) jangan dikunci dengan teks atau nomornya. Dua baris sama = halaman mati 500.
- `new Date()` di tingkat modul pada Cloudflare Workers bukan waktu sebenarnya. Hitung "hari ini" di dalam komponen dengan `tanggalWibIso()`.

**Pratinjau tautan (WhatsApp, Telegram)**
- Perayapnya tidak menjalankan JavaScript, jadi judul dan gambar harus sudah ada di HTML. Artikel dan album dibaca di `+page.ts` lewat `bacaPublik.ts`; tag-nya disusun satu fungsi, `susunMetaBagikan`.
- Pakai `fetch` milik `load` dengan kepala `apikey` saja. Kepala lain membuat SvelteKit tidak mengenali jawaban server, lalu peramban menarik data yang sama dua kali.

**Mengisi data asli dari komputer sendiri**
- Pakai hasil build: `npx vite preview --port 5200 --strictPort`, lalu buka `/admin`. Jangan `npm run dev`. Folder kerja sesi AI lain ada di `.claude/worktrees/` dan ikut dipantau Vite; begitu sesi itu menulis `tsconfig.json`, halaman dimuat ulang paksa dan ketikan yang belum disimpan hilang (diuji 25 Des 2026).

**Menguji simpan data tanpa menyentuh produksi**
- Buat server HTTP kecil yang meniru REST/Auth/Storage Supabase di atas PGlite, jalankan **berkas migrasi asli** di dalamnya, lalu build dengan alamat Supabase `http://127.0.0.1:<port>` dan kunci palsu. Hak akses dan RLS yang diuji jadi yang sesungguhnya.
- Beri tombol untuk menolak tulisan, memutus sambungan, dan mengosongkan tabel, supaya pesan gagalnya ikut teruji.
- **Sesudahnya build ulang dengan `.env` asli**, dan pastikan `127.0.0.1` tidak tersisa di `.svelte-kit/output`.
- supabase-js mengulang bacaan yang gagal sampai ±7,5 detik; pesan "belum bisa dimuat" baru muncul sesudah itu.
