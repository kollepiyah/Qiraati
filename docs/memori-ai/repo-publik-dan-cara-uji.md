---
name: Repo publik & cara uji yang benar
description: Repo GitHub ini publik (celah keamanan jangan ditulis di berkas/commit), GRANT Supabase wajib eksplisit, dan jebakan uji yang menghasilkan angka palsu
---

# Repo publik & cara uji yang benar

- **Repo GitHub ini PUBLIK.** Temuan keamanan tidak ditulis di berkas repo, pesan commit, atau CHANGELOG; sampaikan langsung ke Boss.
- **Tabel baru Supabase butuh `GRANT` eksplisit** selain RLS, dalam migrasi yang sama. Tanda kurang `GRANT`: galat `42501 permission denied for table`. Contoh susunannya: `supabase/migrations/20261225130000_hak_akses_tabel.sql` (dijalankan Boss, selalu sebelum deploy).
- **Hasil audit lengkap:** `docs/AUDIT-25DES2026.md`. Coret poin yang sudah dibereskan di sana.

**Jebakan uji (pernah memberi hasil palsu)**
- Memutus internet lewat DevTools hanya memutus halaman, bukan service worker. Pasang juga ke target `service_worker`, kalau tidak uji luring selalu tampak lulus.
- Ketukan sebelum halaman siap (hidrasi) tidak berefek. Panel `/admin` tidak memakai elemen `<main>`, jadi jangan menunggu `main` sebagai tanda siap.
- Bilah pembaca mushaf tersembunyi; ketuk tengah halaman dulu sebelum mencari tombolnya.
- Panel mode pratinjau hanya muncul bila alamat Supabase kosong. Itu cara aman menguji panel tanpa menyentuh produksi.
