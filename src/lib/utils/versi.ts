// Satu sumber nomor versi untuk seluruh layar: `version` di package.json, disuntik lewat vite.config.ts.
// Gaya tulisnya sama dengan Ammu, yaitu `v.1.0.0`.

declare const __APP_VERSION__: string | undefined;

/** `1.0.0` menjadi `v.1.0.0`. Kosong bila nomornya tidak ada, supaya tidak tampil "v." yang menggantung. */
export function tulisVersi(nomor: string | undefined): string {
	const bersih = String(nomor ?? '').trim();
	return bersih ? `v.${bersih}` : '';
}

// Lewat `typeof` karena vitest memakai setelan sendiri yang tidak menyuntikkan nomor ini
export const VERSI_APLIKASI = tulisVersi(
	typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : undefined
);
