// Aturan tombol Kembali HP: tiap lapisan yang terbuka (lembar, dialog, foto besar) memakai satu langkah
// riwayat peramban, jadi Kembali menutup lapisan teratas dulu, baru meninggalkan layar.
// Di sini hanya hitungannya; yang menyentuh riwayat ada di stores/langkahKembali.svelte.ts.

export interface TumpukanLapisan {
	/** Lapisan yang sedang terbuka, dari paling bawah ke paling atas. */
	readonly lapisan: readonly number[];
	/** Berapa lapisan, dihitung dari bawah, yang sudah punya langkah riwayat sendiri. */
	readonly terikat: number;
}

export type AksiRiwayat =
	| { jenis: 'diam' }
	| { jenis: 'catat'; kedalaman: number }
	| { jenis: 'mundur'; langkah: number };

export const TUMPUKAN_KOSONG: TumpukanLapisan = { lapisan: [], terikat: 0 };

/** Jumlah langkah lapisan pada entri riwayat yang sedang ditempati; isi yang tidak dikenal dihitung 0. */
export function kedalamanTercatat(keadaan: { lapisan?: unknown } | null | undefined): number {
	const n = keadaan?.lapisan;
	return typeof n === 'number' && Number.isInteger(n) && n > 0 ? n : 0;
}

export function bukaLapisan(t: TumpukanLapisan, id: number): TumpukanLapisan {
	return t.lapisan.includes(id) ? t : { ...t, lapisan: [...t.lapisan, id] };
}

/** Lapisan hilang dari layar. Langkah riwayatnya belum tentu ikut hilang: lapisan pengganti boleh memakainya. */
export function tutupLapisan(t: TumpukanLapisan, id: number): TumpukanLapisan {
	const urutan = t.lapisan.indexOf(id);
	if (urutan < 0) return t;
	return {
		lapisan: t.lapisan.filter((x) => x !== id),
		terikat: urutan < t.terikat ? t.terikat - 1 : t.terikat
	};
}

/**
 * Riwayat baru saja berpindah ke `kedalaman`. Lapisan yang langkahnya ditinggalkan harus ditutup, mulai dari
 * yang teratas; lapisan yang belum sempat tercatat tidak ikut tertutup.
 */
export function ikutiRiwayat(
	t: TumpukanLapisan,
	kedalaman: number
): { tumpukan: TumpukanLapisan; ditutup: number[] } {
	return {
		tumpukan: { ...t, terikat: Math.min(t.lapisan.length, kedalaman) },
		ditutup: t.lapisan.slice(kedalaman, t.terikat).reverse()
	};
}

/** Satu tindakan berikutnya supaya riwayat cocok dengan lapisan yang terbuka. */
export function aksiRiwayat(t: TumpukanLapisan, kedalaman: number): AksiRiwayat {
	const selisih = t.lapisan.length - kedalaman;
	if (selisih > 0) return { jenis: 'catat', kedalaman: kedalaman + 1 };
	if (selisih < 0) return { jenis: 'mundur', langkah: -selisih };
	return { jenis: 'diam' };
}
