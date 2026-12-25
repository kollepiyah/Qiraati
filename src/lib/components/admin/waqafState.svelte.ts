// State reaktif bersama khusus Editor Tanda Waqaf di /admin agar draf tetap terjaga
// saat amanah memilih "Simpan draf dulu" dan berpindah tab, serta tersinkron ke Supabase
// saat diterbitkan agar langsung sampai ke seluruh guru dan siap disinkron ke Ammu.

import { browser } from '$app/env';
import {
	RIWAYAT_WAQAF_BAWAAN,
	WAQAF_BAWAAN,
	type JenisWaqaf,
	type PetaWaqaf,
	type RiwayatWaqafItem,
	type TandaWaqaf
} from '#lib/data/waqafBawaan';
import {
	bersihkanTandaWaqaf,
	dorongTumpukanUndo,
	hitungDiffSemuaHalaman,
	hitungDiffWaqafHalaman,
	lakukanRedo,
	lakukanUndo,
	muatRiwayatWaqafLokal,
	muatWaqafTerbitLokal,
	normalisasiHalaman,
	pulihkanSnapshotRiwayat,
	ringkasTeksDiff,
	simpanRiwayatWaqafLokal,
	simpanWaqafTerbitLokal,
	terbitkanKeRiwayat
} from '#lib/utils/waqafAdmin';
import { ambilSesiAmanah, ambilSupabase } from '#lib/supabase/client';
import {
	pesanGalatSupabase,
	petaWaqafDariBaris,
	waqafRiwayatDariBaris,
	waqafRiwayatKeBaris,
	type BarisWaqafHalamanDb,
	type BarisWaqafRiwayatDb
} from '#lib/supabase/pemetaan';

class WaqafAdminStore {
	halaman = $state<number>(24);
	terbit = $state<PetaWaqaf>(structuredClone(WAQAF_BAWAAN));
	draf = $state<PetaWaqaf>(structuredClone(WAQAF_BAWAAN));
	riwayat = $state<RiwayatWaqafItem[]>(structuredClone(RIWAYAT_WAQAF_BAWAAN));
	undoMap = $state<Record<string, TandaWaqaf[][]>>({});
	redoMap = $state<Record<string, TandaWaqaf[][]>>({});
	sudahMuat = $state<boolean>(false);
	sudahMuatSupabase = $state<boolean>(false);

	muatDariPeramban(): void {
		if (!browser || this.sudahMuat) return;
		const awal = muatWaqafTerbitLokal();
		this.terbit = structuredClone(awal);
		this.draf = structuredClone(awal);
		this.riwayat = muatRiwayatWaqafLokal();
		this.sudahMuat = true;
	}

	async muatDariSupabase(paksa = false): Promise<void> {
		if (!browser) return;
		if (this.sudahMuatSupabase && !paksa) return;
		const sb = ambilSupabase();
		if (!sb) return;

		try {
			const [resHal, resRiw] = await Promise.all([
				sb.from('waqaf_halaman').select('halaman, tanda'),
				sb.from('waqaf_riwayat').select('*').order('dibuat_pada', { ascending: false }).limit(80)
			]);

			const punyaDrafAktif = this.ringkasanSemuaDraf().totalPerubahan > 0;

			if (!resHal.error && resHal.data && resHal.data.length > 0) {
				const petaBaru = petaWaqafDariBaris(resHal.data as BarisWaqafHalamanDb[]);
				this.terbit = structuredClone(petaBaru);
				if (!punyaDrafAktif) {
					this.draf = structuredClone(petaBaru);
				}
				simpanWaqafTerbitLokal(petaBaru);
			}

			if (!resRiw.error && resRiw.data && resRiw.data.length > 0) {
				const riwBaru = (resRiw.data as BarisWaqafRiwayatDb[]).map(waqafRiwayatDariBaris);
				this.riwayat = riwBaru;
				simpanRiwayatWaqafLokal(riwBaru);
			}

			this.sudahMuatSupabase = true;
		} catch {
			// Tetap gunakan data lokal bila jaringan atau tabel belum siap
		}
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

	async terbitkanSemuaDraf(
		oleh: string,
		catatan = ''
	): Promise<{
		jumlahHalaman: number;
		totalPerubahan: number;
		ringkas: string;
		tersinkron: boolean;
		galat?: string;
	}> {
		const ringkasan = this.ringkasanSemuaDraf();
		if (ringkasan.totalPerubahan === 0) {
			return { jumlahHalaman: 0, totalPerubahan: 0, ringkas: '', tersinkron: false };
		}

		let riwayatBaru = structuredClone($state.snapshot(this.riwayat));
		const terbitBaru = structuredClone($state.snapshot(this.terbit));
		const potonganRingkas: string[] = [];
		const entriBaruIds: string[] = [];

		for (const hal of ringkasan.halamanBerubah) {
			const k = String(hal);
			const diff = ringkasan.rincianPerHalaman[k]!;
			const teksDiff = ringkasTeksDiff(diff);
			potonganRingkas.push(`Hal. ${hal} (${teksDiff})`);
			const daftarBaru = structuredClone($state.snapshot(this.draf[k] ?? []));
			if (daftarBaru.length > 0) terbitBaru[k] = daftarBaru;
			else delete terbitBaru[k];

			riwayatBaru = terbitkanKeRiwayat(riwayatBaru, {
				halaman: hal,
				oleh,
				ringkas: teksDiff || `${diff.total} perubahan`,
				catatan,
				snapshot: daftarBaru
			});
			if (riwayatBaru[0]) entriBaruIds.push(riwayatBaru[0].id);
		}

		this.terbit = terbitBaru;
		this.draf = structuredClone(terbitBaru);
		this.riwayat = riwayatBaru;
		this.undoMap = {};
		this.redoMap = {};

		simpanWaqafTerbitLokal(terbitBaru);
		simpanRiwayatWaqafLokal(riwayatBaru);

		const sb = ambilSupabase();
		const sesi = sb ? await ambilSesiAmanah() : null;
		if (!sb || !sesi) {
			return {
				jumlahHalaman: ringkasan.halamanBerubah.length,
				totalPerubahan: ringkasan.totalPerubahan,
				ringkas: potonganRingkas.join('; '),
				tersinkron: false
			};
		}

		const waktuIso = new Date().toISOString();
		const payloadHalaman = ringkasan.halamanBerubah.map((hal) => ({
			halaman: hal,
			tanda: terbitBaru[String(hal)] ?? [],
			diperbarui_pada: waktuIso,
			diperbarui_oleh: oleh
		}));

		const { error: errHal } = await sb.from('waqaf_halaman').upsert(payloadHalaman);
		if (errHal) {
			return {
				jumlahHalaman: ringkasan.halamanBerubah.length,
				totalPerubahan: ringkasan.totalPerubahan,
				ringkas: potonganRingkas.join('; '),
				tersinkron: false,
				galat: pesanGalatSupabase(errHal)
			};
		}

		// Nonaktifkan status aktif lama pada halaman yang diubah, lalu simpan entri riwayat baru
		await sb
			.from('waqaf_riwayat')
			.update({ aktif: false })
			.in('halaman', ringkasan.halamanBerubah);

		const entriTerbaru = riwayatBaru
			.filter((r) => entriBaruIds.includes(r.id))
			.map((r) => ({ ...waqafRiwayatKeBaris(r), dibuat_pada: waktuIso }));
		if (entriTerbaru.length > 0) {
			await sb.from('waqaf_riwayat').upsert(entriTerbaru);
		}

		return {
			jumlahHalaman: ringkasan.halamanBerubah.length,
			totalPerubahan: ringkasan.totalPerubahan,
			ringkas: potonganRingkas.join('; '),
			tersinkron: true
		};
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
