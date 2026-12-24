# Catatan SvelteKit 3.7 & Cloudflare Adapter v10 (24 Des 2026)

- **Tidak memakai `svelte.config.js`:** Konfigurasi SvelteKit (`adapter: adapter()`) dipasang langsung di `vite.config.ts` pada `sveltekit({...})`.
- **Impor internal memakai `#lib/*` (bukan `$lib/*`):** Di SvelteKit 3.7 `$lib` dihapus dan diganti subpath imports di `package.json`: `"imports": { "#lib/*": ["./src/lib/*", "./src/lib/*.ts"] }`.
- **Modul lingkungan memakai `$app/env` (bukan `$app/environment`):** Gunakan `import { browser } from '$app/env';`. State halaman memakai `import { page } from '$app/state';`.
- **Svelte 5.63 runes:** Hindari `{@const}` di template (sudah deprecated); pakai `$derived` atau fungsi pembantu di `<script>`.
- **Cloudflare adapter v10 + `@cloudflare/vite-plugin`:** Jangan tambahkan `wrangler.jsonc` tanpa `cloudflare.config.ts`.
- **Animasi scroll GSAP (`src/lib/utils/animasi.ts`):** Jangan pakai `gsap.from(..., { opacity: 0 })` di elemen bawah fold karena bisa meninggalkan bagian kosong sebelum digulir; pakai `ScrollTrigger.create({ onEnter })` dengan `fromTo` dari `opacity: 0.72 -> 1` dan `clearProps`.
