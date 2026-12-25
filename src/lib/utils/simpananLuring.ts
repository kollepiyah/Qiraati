// Aturan service worker: apa yang tidak pernah disimpan, halaman yang disiapkan sejak pemasangan, dan
// salinan mana yang dibuka saat tanpa internet. Yang menyentuh jaringan ada di src/service-worker.ts.

/**
 * Alamat yang isinya tak terhitung cukup diwakili satu halaman: isinya disusun ulang di ponsel sesuai alamat
 * yang dibuka. Slug artikel tidak pernah berupa garis bawah, jadi "_" selalu halaman tanpa isi.
 */
const KERANGKA = [
	{ pola: /^\/app\/quran\/[^/]+$/, alamat: '/app/quran/1' },
	{ pola: /^\/app\/artikel\/[^/]+$/, alamat: '/app/artikel/_' }
];

/** Disimpan saat pemasangan, supaya satu kunjungan sudah cukup untuk membuka aplikasi tanpa internet. */
export const HALAMAN_INTI = [
	'/app',
	'/app/quran',
	'/app/sholat',
	'/app/kalender',
	'/app/tafsir',
	'/app/artikel',
	'/app/dokumentasi',
	'/app/pengaturan',
	...KERANGKA.map((k) => k.alamat)
];

/** Panel Amanah Cabang, API, dan data halaman selalu langsung ke jaringan. */
export function tidakBolehDisimpan(jalur: string): boolean {
	return /^\/(admin|api)(\/|$)/.test(jalur) || jalur.endsWith('/__data.json');
}

/**
 * Salinan yang dicoba saat jaringan gagal, mulai dari yang paling cocok. HTML membawa layarnya sendiri, jadi
 * halaman lain tidak boleh dipakai sebagai pengganti: alamatnya benar tetapi isinya layar yang salah.
 */
export function salinanHalaman(jalur: string): string[] {
	const alamat = jalur.replace(/\/+$/, '') || '/';
	const kerangka = KERANGKA.find((k) => k.pola.test(alamat))?.alamat;
	return kerangka && kerangka !== alamat ? [alamat, kerangka] : [alamat];
}
