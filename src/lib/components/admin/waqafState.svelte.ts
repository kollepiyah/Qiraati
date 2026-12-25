// Keadaan bersama penyunting tanda waqaf di /admin. Draf hidup di sini supaya tidak hilang saat amanah
// berpindah menu; menerbitkannya lewat waqafCabang.ts, aturan yang sama dengan penyunting di layar baca.

import { browser } from '$app/env';
import {
	WAQAF_BAWAAN,
	type JenisWaqaf,
	type PetaWaqaf,
	type RiwayatWaqafItem,
	type TandaWaqaf
} from '#lib/data/waqafBawaan';
import { barisKeHalaman, lupakanWaqafSegar, simpanWaqafHalaman } from '#lib/quran/waqafCabang';
import { ambilSupabase, supabaseTersedia } from '#lib/supabase/client';
import {
	waqafRiwayatDariBaris,
	type BarisWaqafHalamanDb,
	type BarisWaqafRiwayatDb
} from '#lib/supabase/pemetaan';
import type { HasilTerbit } from '#lib/utils/pesanWaqaf';
import { mulaiRangkaian, sudahTergantikan, type DasarWaqaf } from '#lib/utils/simpanWaqaf';
import {
	bersihkanTandaWaqaf,
	dorongTumpukanUndo,
	gabungkanSuntingan,
	geserTumpukan,
	hitungDiffSemuaHalaman,
	hitungDiffWaqafHalaman,
	isiHalamanSama,
	lakukanRedo,
	lakukanUndo,
	muatRiwayatWaqafLokal,
	muatWaqafTerbitLokal,
	normalisasiHalaman,
	pulihkanSnapshotRiwayat,
	ringkasTeksDiff,
	simpanWaqafTerbitLokal,
	sisipkanRiwayat,
	tandaiVersiTerbit
} from '#lib/utils/waqafAdmin';

const HALAMAN_SEKALIGUS = 5;
const MAKS_RIWAYAT = 80;
const CATATAN_BAWAAN = 'Diterbitkan dari panel Amanah Cabang.';

class WaqafAdminStore {
	halaman = $state<number>(24);
	terbit = $state<PetaWaqaf>(structuredClone(WAQAF_BAWAAN));
	draf = $state<PetaWaqaf>(structuredClone(WAQAF_BAWAAN));
	riwayat = $state<RiwayatWaqafItem[]>([]);
	statusRiwayat = $state<'memuat' | 'siap' | 'galat'>('memuat');
	/** null = riwayat semua halaman */
	saringRiwayat = $state<number | null>(null);
	undoMap = $state<Record<string, TandaWaqaf[][]>>({});
	redoMap = $state<Record<string, TandaWaqaf[][]>>({});
	sudahMuat = $state<boolean>(false);
	sudahMuatSupabase = $state<boolean>(false);
	/** Penanda versi isi `terbit` tiap halaman; tidak ada = belum pernah dibaca dari database */
	private versi: Record<string, Pick<DasarWaqaf, 'versi' | 'oleh'>> = {};
	private giliranRiwayat = 0;

	muatDariPeramban(): void {
		if (!browser || this.sudahMuat) return;
		const awal = muatWaqafTerbitLokal();
		this.terbit = structuredClone(awal);
		this.draf = structuredClone(awal);
		if (!supabaseTersedia()) {
			this.riwayat = tandaiVersiTerbit(muatRiwayatWaqafLokal(), awal);
			this.statusRiwayat = 'siap';
		}
		this.sudahMuat = true;
	}

	async muatDariSupabase(paksa = false, saring = this.saringRiwayat): Promise<void> {
		if (!browser) return;
		if (this.sudahMuatSupabase && !paksa) return;
		const sb = ambilSupabase();
		if (!sb) return;

		const [{ data }] = await Promise.all([
			sb.from('waqaf_halaman').select('halaman, tanda, diperbarui_pada, diperbarui_oleh'),
			this.muatRiwayat(saring)
		]);
		if (data && data.length > 0) {
			this.pasangTerbitan(data as BarisWaqafHalamanDb[]);
			this.sudahMuatSupabase = true;
		}
	}

	/**
	 * Isi terbaru masuk ke bawah draf. Halaman yang drafnya menyentuh tanda yang sama tetap di dasar lama,
	 * supaya bentroknya diketahui dan dikabarkan saat diterbitkan.
	 */
	private pasangTerbitan(baris: BarisWaqafHalamanDb[]): void {
		const terbit = $state.snapshot(this.terbit);
		const draf = $state.snapshot(this.draf);
		const undo = $state.snapshot(this.undoMap);
		const redo = $state.snapshot(this.redoMap);
		const terbaru = new Map(baris.map((b) => [String(b.halaman), barisKeHalaman(b)]));
		const salinan: PetaWaqaf = {};

		for (const k of new Set([...Object.keys(terbit), ...Object.keys(draf), ...terbaru.keys()])) {
			const lama = terbit[k] ?? [];
			const baru: DasarWaqaf = terbaru.get(k) ?? { tanda: [], versi: null };
			salinan[k] = lama;
			if (sudahTergantikan(baru, { tanda: lama, ...this.versi[k] })) continue;
			salinan[k] = baru.tanda;
			const gabung = gabungkanSuntingan(lama, draf[k] ?? lama, baru.tanda, 'saya');
			if (gabung.bentrok.length > 0) continue;
			if (!isiHalamanSama(lama, baru.tanda)) {
				if (undo[k]) undo[k] = geserTumpukan(undo[k], lama, baru.tanda);
				if (redo[k]) redo[k] = geserTumpukan(redo[k], lama, baru.tanda);
			}
			terbit[k] = baru.tanda;
			draf[k] = gabung.tanda;
			this.versi[k] = { versi: baru.versi, oleh: baru.oleh };
		}

		this.terbit = terbit;
		this.draf = draf;
		this.undoMap = undo;
		this.redoMap = redo;
		this.riwayat = tandaiVersiTerbit($state.snapshot(this.riwayat), terbit);
		simpanWaqafTerbitLokal(salinan);
		lupakanWaqafSegar();
	}

	/** Daftar umum hanya memuat versi-versi terbaru; versi lama satu halaman dicari lewat saringan halamannya. */
	async muatRiwayat(halaman: number | null): Promise<void> {
		const sb = ambilSupabase();
		if (sb && halaman !== this.saringRiwayat) this.riwayat = [];
		this.saringRiwayat = halaman;
		if (!sb) return;

		this.statusRiwayat = 'memuat';
		const giliran = ++this.giliranRiwayat;
		let kueri = sb.from('waqaf_riwayat').select('*');
		if (halaman !== null) kueri = kueri.eq('halaman', halaman);
		const { data, error } = await kueri
			.order('dibuat_pada', { ascending: false })
			.limit(MAKS_RIWAYAT);
		if (giliran !== this.giliranRiwayat) return;
		if (error) {
			this.statusRiwayat = 'galat';
			return;
		}
		const daftar = (data as BarisWaqafRiwayatDb[]).map(waqafRiwayatDariBaris);
		this.riwayat = tandaiVersiTerbit(daftar, $state.snapshot(this.terbit));
		this.statusRiwayat = 'siap';
	}

	ambilDaftarDraf(hal: number): TandaWaqaf[] {
		const k = String(normalisasiHalaman(hal));
		return this.draf[k] ?? this.terbit[k] ?? [];
	}

	ambilDaftarTerbit(hal: number): TandaWaqaf[] {
		const k = String(normalisasiHalaman(hal));
		return this.terbit[k] ?? [];
	}

	ringkasanSemuaDraf() {
		return hitungDiffSemuaHalaman(
			$state.snapshot(this.terbit),
			$state.snapshot(this.draf)
		);
	}

	diffHalaman(hal: number) {
		const k = String(normalisasiHalaman(hal));
		return hitungDiffWaqafHalaman(
			$state.snapshot(this.terbit[k] ?? []),
			$state.snapshot(this.draf[k] ?? [])
		);
	}

	bisaUndo(hal: number): boolean {
		const k = String(normalisasiHalaman(hal));
		return (this.undoMap[k]?.length ?? 0) > 0;
	}

	bisaRedo(hal: number): boolean {
		const k = String(normalisasiHalaman(hal));
		return (this.redoMap[k]?.length ?? 0) > 0;
	}

	terapkanDaftarBaru(hal: number, daftarBaru: TandaWaqaf[]): void {
		const k = String(normalisasiHalaman(hal));
		const sebelum = structuredClone($state.snapshot(this.ambilDaftarDraf(hal)));
		const undoLama = $state.snapshot(this.undoMap[k] ?? []);
		this.undoMap = {
			...this.undoMap,
			[k]: dorongTumpukanUndo(undoLama, sebelum)
		};
		this.redoMap = {
			...this.redoMap,
			[k]: []
		};
		this.draf = {
			...this.draf,
			[k]: structuredClone(daftarBaru)
		};
	}

	tambahTanda(
		hal: number,
		masukan: { jenis: JenisWaqaf; x1: number; x2: number; y: number }
	): TandaWaqaf | null {
		const idBaru = `${masukan.jenis}-${Math.round(masukan.x1 * 10)}-${Math.round(masukan.y * 10)}-${Date.now().toString(36)}`;
		const bersih = bersihkanTandaWaqaf({ ...masukan, id: idBaru });
		if (!bersih) return null;
		const kini = structuredClone($state.snapshot(this.ambilDaftarDraf(hal)));
		this.terapkanDaftarBaru(hal, [...kini, bersih]);
		return bersih;
	}

	ubahTanda(
		hal: number,
		idTanda: string,
		pembaruan: Partial<Pick<TandaWaqaf, 'jenis' | 'x1' | 'x2' | 'y'>>
	): void {
		const kini = structuredClone($state.snapshot(this.ambilDaftarDraf(hal)));
		const hasil = kini
			.map((t) => (t.id === idTanda ? bersihkanTandaWaqaf({ ...t, ...pembaruan, id: t.id }) : t))
			.filter((t): t is TandaWaqaf => t !== null);
		this.terapkanDaftarBaru(hal, hasil);
	}

	hapusTanda(hal: number, idTanda: string): void {
		const kini = structuredClone($state.snapshot(this.ambilDaftarDraf(hal)));
		this.terapkanDaftarBaru(
			hal,
			kini.filter((t) => t.id !== idTanda)
		);
	}

	undo(hal: number): boolean {
		const k = String(normalisasiHalaman(hal));
		const res = lakukanUndo(
			$state.snapshot(this.undoMap[k] ?? []),
			$state.snapshot(this.redoMap[k] ?? []),
			$state.snapshot(this.ambilDaftarDraf(hal))
		);
		if (!res) return false;
		this.undoMap = { ...this.undoMap, [k]: res.undo };
		this.redoMap = { ...this.redoMap, [k]: res.redo };
		this.draf = { ...this.draf, [k]: res.kondisi };
		return true;
	}

	redo(hal: number): boolean {
		const k = String(normalisasiHalaman(hal));
		const res = lakukanRedo(
			$state.snapshot(this.undoMap[k] ?? []),
			$state.snapshot(this.redoMap[k] ?? []),
			$state.snapshot(this.ambilDaftarDraf(hal))
		);
		if (!res) return false;
		this.undoMap = { ...this.undoMap, [k]: res.undo };
		this.redoMap = { ...this.redoMap, [k]: res.redo };
		this.draf = { ...this.draf, [k]: res.kondisi };
		return true;
	}

	buangSemuaDraf(): void {
		this.draf = structuredClone($state.snapshot(this.terbit));
		this.undoMap = {};
		this.redoMap = {};
	}

	/** Halaman demi halaman: satu yang bentrok atau gagal tidak menahan yang lain, dan drafnya tetap ada. */
	async terbitkanSemuaDraf(oleh: string, catatan = ''): Promise<HasilTerbit> {
		const hasil: HasilTerbit = {
			terbit: [],
			bentrok: [],
			galat: '',
			tersinkron: supabaseTersedia()
		};
		const antre = this.ringkasanSemuaDraf().halamanBerubah;
		while (antre.length > 0 && !hasil.galat) {
			const giliran = antre.splice(0, HALAMAN_SEKALIGUS);
			await Promise.all(giliran.map((hal) => this.terbitkanHalaman(hal, oleh, catatan, hasil)));
		}
		hasil.terbit.sort((a, b) => a.halaman - b.halaman);
		hasil.bentrok.sort((a, b) => a.halaman - b.halaman);
		return hasil;
	}

	private async terbitkanHalaman(
		halaman: number,
		oleh: string,
		catatan: string,
		hasil: HasilTerbit
	): Promise<void> {
		const k = String(halaman);
		const dasar: DasarWaqaf = { tanda: $state.snapshot(this.terbit[k] ?? []), ...this.versi[k] };
		const dikirim = $state.snapshot(this.draf[k] ?? []);
		const res = await simpanWaqafHalaman({
			halaman,
			dasar,
			tanda: dikirim,
			oleh,
			catatan: catatan.trim() || CATATAN_BAWAAN,
			saatBentrok: 'berhenti',
			rangkaian: mulaiRangkaian(halaman, dasar.tanda)
		});
		if (res.jenis === 'galat') {
			hasil.galat ||= res.galat;
			return;
		}

		const { tanda: tayang, versi, oleh: olehTayang } = res.dasar;
		const bentrok = res.jenis === 'bentrok';
		const drafBaru = bentrok ? res.gabungan : tayang;
		// Yang disunting selagi menerbitkan tetap menjadi draf
		const drafKini = $state.snapshot(this.draf[k] ?? []);
		this.versi[k] = { versi, oleh: olehTayang };
		this.terbit = { ...this.terbit, [k]: tayang };
		this.draf = {
			...this.draf,
			[k]: gabungkanSuntingan(dikirim, drafKini, drafBaru, 'saya').tanda
		};
		const geser = (tumpukan: TandaWaqaf[][] = []) =>
			bentrok ? geserTumpukan($state.snapshot(tumpukan), dasar.tanda, tayang) : [];
		this.undoMap = { ...this.undoMap, [k]: geser(this.undoMap[k]) };
		this.redoMap = { ...this.redoMap, [k]: geser(this.redoMap[k]) };

		if (bentrok) {
			hasil.bentrok.push({ halaman, jumlah: res.jumlah, olehLain: res.olehLain });
			return;
		}
		hasil.terbit.push({
			halaman,
			ringkas: ringkasTeksDiff(hitungDiffWaqafHalaman(dasar.tanda, dikirim)),
			olehLain: res.olehLain,
			galatRiwayat: res.galatRiwayat
		});
		const riwayat = sisipkanRiwayat($state.snapshot(this.riwayat), res.entri, MAKS_RIWAYAT);
		this.riwayat = tandaiVersiTerbit(riwayat, $state.snapshot(this.terbit));
	}

	pulihkanVersiSebagaiDraf(idRiwayat: string): { halaman: number; ringkas: string } | null {
		const pulih = pulihkanSnapshotRiwayat($state.snapshot(this.riwayat), idRiwayat);
		if (!pulih) return null;
		this.terapkanDaftarBaru(pulih.halaman, pulih.tanda);
		this.halaman = pulih.halaman;
		return { halaman: pulih.halaman, ringkas: pulih.entri.ringkas };
	}
}

export const waqafAdmin = new WaqafAdminStore();
