<!-- BEGIN:aturan-kyai -->
# Aturan Kerja — iQiraati (Qiraati Cabang Sidoarjo)

Berkas ini **satu sumber aturan** untuk semua asisten AI (Claude Code, Antigravity/Gemini, dll.).
`CLAUDE.md` dan `GEMINI.md` hanya menunjuk ke sini. Gaya kerja umum Kyai (panggilan, bahasa,
Git, pembagian tugas) ada di aturan global masing-masing alat — ringkasnya diulang di bawah.

## Awal sesi (wajib)
1. Baca berkas ini, `docs/RENCANA.md`, `CHANGELOG.md` (kalau ada), dan HANDOVER terbaru di `docs/`.
2. Baca **`docs/memori-ai/MEMORY.md`** lalu berkas memori yang relevan dengan tugas — ini pelajaran
   sesi-sesi sebelumnya, jangan tanya ulang hal yang sudah tercatat di sana.
3. Urutan kebenaran: **CHANGELOG & kode** > `docs/memori-ai/` > dokumen lama. Bertentangan → cek kode.

## Ringkas gaya kerja
- Sapa pengguna **"Boss"** (sejak 3 Des 2026; tata bahasa sama, hanya sapaannya — "Kyai" di catatan lama = orang yang sama). Pengguna memanggil asisten AI **"Sherry"**.
- Semua percakapan, komentar kode, commit, CHANGELOG, memori: **Bahasa Indonesia**.
- Buka jawaban dengan hasilnya. Jujur soal status: sebut yang **belum di-push / di-deploy / dicoba di HP**.
- Edit bedah + verifikasi (baca ulang / grep / build / tes). Cari akar masalah. Perubahan besar → laporkan temuan dulu.
- Aturan bisnis di satu sumber (fungsi pure + tes), jangan disalin ke banyak layar.
- Jangan pernah menulis ke data produksi saat menguji.
- Kyai sendiri yang menjalankan: `supabase db push`, deploy (`npm run deploy`), rebuild APK/AAB, rilis. Beri perintah persisnya.
- Commit otomatis tiap tugas selesai (hanya berkas tugas itu), trailer **`Authorized-By: Bakafrawi Project`**.
  Push ke origin **ditanyakan dulu**. Jangan ikutkan berkas rahasia (`.env*`, keystore, `key.properties`, service-account).

## Aturan khusus project ini
- Repo `D:\Aplikasi Project\Ammu` dan `D:\Aplikasi Project\Almanshur Web` hanya boleh **DIBACA** dari pekerjaan di sini, kecuali Boss meminta.
- Teks Al-Qur'an tidak pernah diketik ulang atau dibuat sendiri: hanya dari gambar mushaf dan data Ammu.
- Empat warna tanda waqaf (merah `#EF4444`, biru `#4285F4`, hijau `#84CC16`, kuning `#EAB308`) bersifat sakral dan tidak dipakai untuk arti lain.
- Istilah baku wajib: nama aplikasi & header **`iQiraati`** (`Cabang Sidoarjo`), mushaf **`Al-Qur'an Waqaf Ibtida'`**, peran cabang selalu **`amanah`** / **`Amanah Cabang`** (**jangan pernah pakai kata "pengurus" atau "kepengurusan"** di teks tampilan), dan kalender hanya memuat **`Agenda Umum`** & **`Agenda Korcam`** tanpa hari libur nasional.
- Build & deploy memakai SvelteKit 3.7 + `@sveltejs/adapter-cloudflare` v10 + `cloudflare.config.ts` (`npm run deploy` = `vite build && cf deploy`). Pakai `#lib/*`, `$app/env`, `$app/state`, dan hindari `{@const}`.
- **Nomor versi bergaya Ammu** (Boss 25 Des 2026): tampil `v.1.0.0`, PATCH berhenti di 9 (sesudah `v.1.0.9` → `v.1.1.0`), satu nomor untuk web, PWA, dan Android (`versionName` sama, `versionCode` naik satu tiap rilis). Dinaikkan hanya di `package.json`; layar membacanya lewat `src/lib/utils/versi.ts`. Judul di CHANGELOG: `## [v.1.0.0] — 2026-12-25 — judul`.

## Menyimpan pelajaran baru
Pelajaran yang tak terlihat dari kode → satu berkas di `docs/memori-ai/` (frontmatter `name`,
`description`) + satu baris di `docs/memori-ai/MEMORY.md`. Jangan menyimpan kunci/rahasia.
<!-- END:aturan-kyai -->
