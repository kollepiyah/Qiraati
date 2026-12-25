---
name: Tombol Kembali, buka tanpa internet & unduhan mushaf
description: Satu pembantu tombol Kembali untuk semua lapisan /app, aturan simpanan service worker, satu keadaan unduhan mushaf, dan cara mengujinya (25 Des 2026)
---

# Tombol Kembali, buka tanpa internet & unduhan mushaf

**Tombol Kembali** (`src/lib/stores/langkahKembali.svelte.ts`, hitungannya di `utils/langkahKembali.ts`)
- Lapisan baru apa pun (lembar, dialog, foto besar, sub-layar di dalam lembar) wajib memanggil `tutupDenganKembali(() => buka, () => (buka = false))` saat komponen dibuat. Jangan menyentuh `history` atau `goto(…, { shallow })` sendiri.
- `tutup` boleh menolak. Contohnya formulir artikel: kalau drafnya gagal disimpan, formulir tetap terbuka.
- Mengganti alamat selagi ada lapisan terbuka: `gantiAlamat(url)`, bukan `goto(url, { replace: true })`. Kalau tidak, yang terganti langkah lapisannya, lalu Kembali mendarat di alamat lama dengan isi layar yang baru.
- Menutup lapisan lewat Kembali membuat objek `page.url` baru walau isinya sama. `$effect` harus membaca teksnya (`$derived(page.url.searchParams.get('ayat'))`), bukan `page.url`.
- `$effect` yang membaca dan menulis state yang sama pernah mengunci tab layar Al-Qur'an. Bagian yang menulis dibungkus `untrack`.

**Tanpa internet** (`utils/simpananLuring.ts` dan `service-worker.ts`)
- Layar `/app` baru harus masuk `HALAMAN_INTI`; tesnya gagal kalau terlupa. Alamat berparameter cukup satu kerangka (`/app/quran/1`, `/app/artikel/_`).
- HTML SvelteKit membawa layarnya sendiri. HTML `/app` yang disajikan untuk alamat lain menampilkan layar yang salah, jadi yang tidak punya salinan dialihkan ke `/app`.
- Mencari di simpanan butuh `ignoreVary`. Server yang mengirim `Vary: Origin` membuat skrip dan huruf dianggap tidak tersimpan.

**Label di pembaca mushaf**
- Selama halaman baru dimuat, `pageData` masih milik halaman sebelumnya. Yang tampil di bawah nomor halaman harus memeriksa `pageData.p === halaman`.
- Juz diambil lewat `juzHalaman()`. Kosong kalau indeksnya belum ada; jangan diberi nilai cadangan 1, karena pembaca mengiranya benar.

**Unduhan mushaf** (`stores/unduhanMushaf.svelte.ts`, aturannya di `utils/unduhanMushaf.ts`)
- Satu keadaan untuk layar Al-Qur'an, Pengaturan Baca, dan Pengaturan. Layar tidak memanggil `unduhSemuaDataQuran` langsung.
- Catatan `qiraati_quran_simpan_penuh_v1`: tidak ada = belum pernah diminta, `0` = dimulai, `1` = tuntas. Dari sini "Unduh" dibedakan dari "Lanjutkan".
- Hanya pesan `GalatTampil` yang boleh sampai ke pembaca. Pesan bawaan peramban ("Failed to fetch", "Load failed") diganti lewat `pesanGagalAmbil` / `pesanGagalUnduh`.

**Cara menguji**
- Kembali: kirim tombol tetikus "back" lewat CDP, itu tombol Kembali peramban sungguhan. Layarnya harus dibuka dengan ketukan sungguhan juga, sebab Chrome melompati langkah yang dibuat tanpa ketukan pengguna. Periksa pula posisi riwayat supaya langkah kosong ketahuan.
- Tanpa internet: matikan servernya, bukan hanya sambungan di DevTools. Mode pratinjau saja tidak cukup, sebab isi contohnya ada di kode dan selalu tampil. Ulangi dengan database tiruan untuk memastikan agenda dan artikel asli terbaca dari salinan di HP.
- Mematikan server belum memutus sumber mushaf (penyimpanan Ammu). Untuk luring penuh, matikan server **dan** sambungan peramban.
- Pembaruan versi: pasang hasil build lama dulu, lalu nyalakan yang baru di port yang sama. Simpanan `qiraati-app-*` lama harus hilang, `qiraati-quran-halaman-v1` harus tetap ada.
- Pembaca mushaf tampil polos sampai layarnya diketuk, dan halamannya digambar sebagai latar, bukan `<img>`. Ketuk dulu sebelum mencari tombol, dan periksa halamannya lewat foto.
- Unduhan: tiru sumber mushaf lewat CDP `Fetch` dengan gambar rekaan. 50 MB tidak ditarik berulang dari Ammu dan tidak ada teks Al-Qur'an yang diketik.
- Tema bawaan aplikasi gelap, tidak mengikuti sistem. Untuk melihat tema terang, setel pilihan temanya di aplikasi.
- Lembar yang tinggi harus punya `max-h-[82dvh] overflow-y-auto`; tanpa itu bagian atasnya terpotong di HP mendatar.
