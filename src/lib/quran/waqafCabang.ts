// Tanda waqaf terbitan cabang. Layar baca dan panel membaca serta menyimpan lewat berkas ini, supaya isi
// database, riwayat, dan salinan di perangkat tidak berjalan sendiri-sendiri.

import type { SupabaseClient } from '@supabase/supabase-js';
import type { TandaWaqaf } from '#lib/data/waqafBawaan';
import { ambilSupabase, siapkanTulisAmanah } from '#lib/supabase/client';
import {
	pesanGalatSupabase,
	waqafRiwayatKeBaris,
	type BarisWaqafHalamanDb
} from '#lib/supabase/pemetaan';
import { AntreanWaqaf } from '#lib/utils/antreanWaqaf';
import {
	simpanHalamanWaqaf,
	sudahTergantikan,
	type BarisHalaman,
	type DasarWaqaf,
	type HasilSimpan,
	type KirimanMenggantung,
	type PermintaanSimpan,
	type PintuWaqaf
} from '#lib/utils/simpanWaqaf';
import {
	bersihkanDaftarTanda,
	isiHalamanSama,
	muatRiwayatWaqafLokal,
	muatWaqafTerbitLokal,
	normalisasiHalaman,
	simpanHalamanTerbitLokal,
	simpanRiwayatWaqafLokal,
	sisipkanRiwayat
} from '#lib/utils/waqafAdmin';

const BATAS_BACA_MS = 8_000;
const BATAS_TULIS_MS = 15_000;
const LAMBAT = 'Sambungan internet terlalu lambat. Coba lagi saat sinyalnya lebih baik.';
const KOLOM_PUBLIK = 'tanda, diperbarui_pada';
/** Nama penyunting hanya boleh dibaca akun amanah */
const KOLOM_AMANAH = 'tanda, diperbarui_pada, diperbarui_oleh';

/** Isi terbaru yang dibaca atau disimpan selama aplikasi terbuka */
const segar = new Map<number, DasarWaqaf>();
/** Layar baca dan panel dicatat terpisah: kiriman yang satu bukan dasar bagi suntingan yang lain */
const menggantung: Record<PermintaanSimpan['saatBentrok'], KirimanMenggantung> = {
	ikutiTerbaru: new Map(),
	berhenti: new Map()
};

/** `AbortSignal.timeout` belum ada di ponsel lama, jadi pembatalnya dibuat sendiri. */
async function denganBatas<T extends { error: unknown }>(
	batasMs: number,
	kirim: (sinyal: AbortSignal) => PromiseLike<T>
): Promise<T> {
	const pembatal = new AbortController();
	const timer = setTimeout(() => pembatal.abort(), batasMs);
	try {
		const hasil = await kirim(pembatal.signal);
		if (!hasil.error) return hasil;
		throw new Error(
			pembatal.signal.aborted
				? LAMBAT
				: pesanGalatSupabase(hasil.error, 'Layanan data belum menjawab. Coba lagi.')
		);
	} finally {
		clearTimeout(timer);
	}
}

async function bacaBaris(
	sb: SupabaseClient,
	halaman: number,
	kolom: string
): Promise<BarisHalaman | null> {
	const { data } = await denganBatas(BATAS_BACA_MS, (sinyal) =>
		sb
			.from('waqaf_halaman')
			.select(kolom)
			.eq('halaman', halaman)
			.abortSignal(sinyal)
			.maybeSingle<BarisWaqafHalamanDb>()
	);
	return barisKeHalaman(data);
}

export function barisKeHalaman(baris: BarisWaqafHalamanDb | null): BarisHalaman | null {
	if (!baris) return null;
	return {
		tanda: bersihkanDaftarTanda(baris.tanda as TandaWaqaf[]),
		versi: baris.diperbarui_pada ?? '',
		oleh: baris.diperbarui_oleh ?? ''
	};
}

function pintuDatabase(sb: SupabaseClient): PintuWaqaf {
	return {
		baca: (halaman) => bacaBaris(sb, halaman, KOLOM_AMANAH),

		async ubah(halaman, versiLama, isi) {
			const { data } = await denganBatas(BATAS_TULIS_MS, (sinyal) =>
				sb
					.from('waqaf_halaman')
					.update({ tanda: isi.tanda, diperbarui_pada: isi.versi, diperbarui_oleh: isi.oleh })
					.eq('halaman', halaman)
					.eq('diperbarui_pada', versiLama)
					.select('diperbarui_pada')
					.abortSignal(sinyal)
			);
			return data?.[0]?.diperbarui_pada ?? null;
		},

		async buat(halaman, isi) {
			// Baris kembar dilewati tanpa galat: hasilnya kosong, tanda orang lain sudah lebih dulu membuatnya
			const { data } = await denganBatas(BATAS_TULIS_MS, (sinyal) =>
				sb
					.from('waqaf_halaman')
					.upsert(
						{
							halaman,
							tanda: isi.tanda,
							diperbarui_pada: isi.versi,
							diperbarui_oleh: isi.oleh
						},
						{ onConflict: 'halaman', ignoreDuplicates: true }
					)
					.select('diperbarui_pada')
					.abortSignal(sinyal)
			);
			return data?.[0]?.diperbarui_pada ?? null;
		},

		async riwayatTerakhir(halaman) {
			const { data } = await denganBatas(BATAS_BACA_MS, (sinyal) =>
				sb
					.from('waqaf_riwayat')
					.select('snapshot')
					.eq('halaman', halaman)
					.order('dibuat_pada', { ascending: false })
					.limit(1)
					.abortSignal(sinyal)
			);
			return data?.length ? bersihkanDaftarTanda(data[0]!.snapshot) : null;
		},

		async catat(daftar) {
			await denganBatas(BATAS_TULIS_MS, (sinyal) =>
				sb
					.from('waqaf_riwayat')
					.upsert(
						daftar.map(({ entri, pada }) => ({ ...waqafRiwayatKeBaris(entri), dibuat_pada: pada })),
						{ onConflict: 'id' }
					)
					.abortSignal(sinyal)
			);
		}
	};
}

/** Mode pratinjau tanpa database: hanya ada perangkat ini, jadi versinya tidak pernah berbeda. */
const VERSI_PRATINJAU = new Date(0).toISOString();
const pintuPratinjau: PintuWaqaf = {
	baca: async (halaman) => ({
		tanda: muatWaqafTerbitLokal()[String(halaman)] ?? [],
		versi: VERSI_PRATINJAU,
		oleh: ''
	}),
	ubah: async () => VERSI_PRATINJAU,
	buat: async () => VERSI_PRATINJAU,
	riwayatTerakhir: async (halaman) =>
		muatRiwayatWaqafLokal().find((r) => r.halaman === halaman)?.snapshot ?? null,
	catat: async (daftar) => {
		const entri = daftar.map((d) => d.entri).reverse();
		simpanRiwayatWaqafLokal(sisipkanRiwayat(muatRiwayatWaqafLokal(), entri));
	}
};

function ingat(halaman: number, dasar: DasarWaqaf): DasarWaqaf {
	const lama = segar.get(halaman);
	if (lama && sudahTergantikan(dasar, lama)) return lama;
	segar.set(halaman, dasar);
	if (!isiHalamanSama(muatWaqafTerbitLokal()[String(halaman)], dasar.tanda)) {
		simpanHalamanTerbitLokal(halaman, dasar.tanda);
	}
	return dasar;
}

/** Salinan di perangkat baru diperbarui panel atau tab lain: isi yang diingat di sini mungkin sudah lama. */
export function lupakanWaqafSegar(): void {
	segar.clear();
}

/** Tampil seketika dari ingatan atau salinan di perangkat, sebelum database menjawab. */
export function ambilWaqafCepat(halaman: number): TandaWaqaf[] {
	const p = normalisasiHalaman(halaman);
	return segar.get(p)?.tanda ?? muatWaqafTerbitLokal()[String(p)] ?? [];
}

export function waqafSudahSegar(halaman: number): boolean {
	return segar.has(normalisasiHalaman(halaman)) || !ambilSupabase();
}

/**
 * Tanda satu halaman langsung dari database. Untuk membaca, sambungan yang putus cukup diganti salinan di
 * perangkat; untuk menyunting galatnya dilempar, karena dasar suntingan harus isi yang benar-benar terbaru.
 */
export async function muatWaqafHalamanSegar(
	halaman: number,
	{ untukSunting = false } = {}
): Promise<DasarWaqaf> {
	const p = normalisasiHalaman(halaman);
	const diingat = segar.get(p);
	if (diingat && !untukSunting) return diingat;
	try {
		const sb = ambilSupabase();
		const baris = sb
			? await bacaBaris(sb, p, untukSunting ? KOLOM_AMANAH : KOLOM_PUBLIK)
			: await pintuPratinjau.baca(p);
		return ingat(p, baris ?? { tanda: muatWaqafTerbitLokal()[String(p)] ?? [], versi: null });
	} catch (err) {
		if (untukSunting) throw err;
		return { tanda: ambilWaqafCepat(p) };
	}
}

export async function simpanWaqafHalaman(minta: PermintaanSimpan): Promise<HasilSimpan> {
	const akses = await siapkanTulisAmanah();
	if (akses.jenis === 'galat') return akses;
	const pintu = akses.jenis === 'siap' ? pintuDatabase(akses.sb) : pintuPratinjau;
	const hasil = await simpanHalamanWaqaf(minta, pintu, menggantung[minta.saatBentrok]);
	if (hasil.jenis !== 'galat') ingat(normalisasiHalaman(minta.halaman), hasil.dasar);
	return hasil;
}

const kirimSekarang = () => antreanWaqaf.kirimSekarang();
const cegahTutup = (e: BeforeUnloadEvent) => {
	e.preventDefault();
	// Peramban lama hanya mengenal cara ini
	e.returnValue = '';
};

/** Penjaganya dipasang hanya selama ada yang tertunda: `beforeunload` menetap memperlambat tombol Kembali. */
export const antreanWaqaf = new AntreanWaqaf(simpanWaqafHalaman, (ada) => {
	if (ada) {
		window.addEventListener('beforeunload', cegahTutup);
		window.addEventListener('online', kirimSekarang);
		document.addEventListener('visibilitychange', kirimSekarang);
	} else {
		window.removeEventListener('beforeunload', cegahTutup);
		window.removeEventListener('online', kirimSekarang);
		document.removeEventListener('visibilitychange', kirimSekarang);
	}
});
