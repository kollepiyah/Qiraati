// Aturan unduhan mushaf (±50 MB): tahap, label tombol, keterangan, dan kalimat gagal.
// Satu sumber untuk layar Al-Qur'an, lembar Pengaturan Baca, dan layar Pengaturan.

export type TahapUnduhan = 'memeriksa' | 'belum' | 'mengunduh' | 'terhenti' | 'siap';

export interface KeadaanUnduhan {
	dicek: boolean;
	berjalan: boolean;
	siap: boolean;
	pernahDimulai: boolean;
}

/**
 * "Terhenti" hanya untuk unduhan yang pernah diminta. Halaman yang tersimpan karena dibaca satu-satu
 * tidak dihitung, supaya tombolnya tidak berbunyi "Lanjutkan" pada orang yang belum pernah mengunduh.
 */
export function tahapUnduhan(k: KeadaanUnduhan): TahapUnduhan {
	if (k.berjalan) return 'mengunduh';
	if (!k.dicek) return 'memeriksa';
	if (k.siap) return 'siap';
	return k.pernahDimulai ? 'terhenti' : 'belum';
}

export function labelTombolUnduh(tahap: TahapUnduhan): string {
	if (tahap === 'mengunduh') return 'Batalkan';
	if (tahap === 'terhenti') return 'Lanjutkan';
	return tahap === 'siap' ? 'Perbarui' : 'Unduh';
}

export function keteranganUnduhan(
	tahap: TahapUnduhan,
	{ jumlahGambar, persen }: { jumlahGambar: number; persen: number }
): string {
	if (tahap === 'mengunduh') return `Mengunduh… ${persen}%`;
	if (tahap === 'memeriksa') return 'Memeriksa…';
	if (tahap === 'siap') return 'Tersimpan di HP, bisa dibaca tanpa internet';
	return jumlahGambar > 0 ? `${jumlahGambar} / 604 halaman tersimpan` : 'Belum diunduh ke HP';
}

/** Tawaran kecil di bawah layar Al-Qur'an. Dialognya sendiri hanya terbuka kalau tawaran ini diketuk. */
export function tawaranUnduhan(
	tahap: TahapUnduhan,
	persen: number
): { teks: string; tombol: string } | null {
	if (tahap === 'belum') return { teks: "Unduh Data Al-Qur'an", tombol: 'Unduh' };
	if (tahap === 'terhenti') return { teks: "Unduhan Al-Qur'an belum selesai", tombol: 'Lanjutkan' };
	if (tahap === 'mengunduh') return { teks: `Mengunduh Al-Qur'an… ${persen}%`, tombol: 'Lihat' };
	return null;
}

/** Galat yang kalimatnya memang ditulis untuk pembaca. Pesan galat lain tidak boleh tampil di layar. */
export class GalatTampil extends Error {}

const POLA_JARINGAN = /failed to fetch|load failed|network|internet connection/i;

/** Tiap peramban punya bunyi sendiri: "Failed to fetch" (Chrome), "NetworkError…" (Firefox), "Load failed" (Safari). */
export function galatJaringan(galat: unknown): boolean {
	if (!galat || typeof galat !== 'object') return false;
	const g = galat as { name?: unknown; message?: unknown; cause?: unknown };
	return POLA_JARINGAN.test(`${g.name ?? ''} ${g.message ?? ''}`) || galatJaringan(g.cause);
}

/** Kalimat gagal untuk satu data yang diminta, misalnya satu halaman atau tafsir satu surah. */
export function pesanGagalAmbil(apa: string, galat: unknown): string {
	return galatJaringan(galat)
		? `${apa} belum dapat dimuat. Periksa sambungan internet Anda, lalu coba lagi.`
		: `${apa} belum dapat dimuat. Coba lagi beberapa saat.`;
}

/** Kalimat gagal untuk unduhan mushaf lengkap. */
export function pesanGagalUnduh(galat: unknown): string {
	if (galatJaringan(galat)) {
		return 'Unduhan terhenti karena internet terputus. Periksa sambungan Anda, lalu coba lagi.';
	}
	if (galat instanceof GalatTampil) return galat.message;
	return 'Unduhan terhenti. Coba lagi beberapa saat.';
}
