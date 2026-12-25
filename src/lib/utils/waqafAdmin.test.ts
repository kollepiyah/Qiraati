import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	bersihkanDaftarTanda,
	bersihkanTandaWaqaf,
	buatEntriRiwayat,
	dorongTumpukanUndo,
	gabungkanSuntingan,
	geserUrutan,
	hitungDiffSemuaHalaman,
	hitungDiffWaqafHalaman,
	idRiwayatBaru,
	isiHalamanSama,
	lakukanRedo,
	lakukanUndo,
	muatWaqafTerbitLokal,
	normalisasiHalaman,
	perkiraanJuz,
	pulihkanSnapshotRiwayat,
	ringkasTeksDiff,
	simpanHalamanTerbitLokal,
	simpanWaqafTerbitLokal,
	sisipkanRiwayat,
	susunGarisWaqaf,
	tandaiVersiTerbit,
	urlAudioContohQari,
	urlGambarMushaf,
	validasiPengurusBaru,
	validasiQariBaru
} from './waqafAdmin';
import {
	KUNCI_WAQAF_TERBIT,
	PENGURUS_BAWAAN,
	QARI_BAWAAN,
	RIWAYAT_WAQAF_BAWAAN,
	WAQAF_BAWAAN,
	type TandaWaqaf
} from '#lib/data/waqafBawaan';

describe('Normalisasi halaman, URL mushaf, dan koordinat tanda waqaf', () => {
	it('menormalisasi nomor halaman 1..604 dan membentuk URL gambar WebP resmi v3', () => {
		expect(normalisasiHalaman(0)).toBe(1);
		expect(normalisasiHalaman(700)).toBe(604);
		expect(urlGambarMushaf(1)).toBe('https://ammu.almanshur.id/data/quran/pages/001.webp?v=3');
		expect(urlGambarMushaf(24)).toBe('https://ammu.almanshur.id/data/quran/pages/024.webp?v=3');
		expect(urlGambarMushaf(604)).toBe('https://ammu.almanshur.id/data/quran/pages/604.webp?v=3');
	});

	it('menghitung perkiraan Juz yang akurat untuk batas halaman mushaf 15 baris', () => {
		expect(perkiraanJuz(1)).toBe(1);
		expect(perkiraanJuz(22)).toBe(2);
		expect(perkiraanJuz(24)).toBe(2);
		expect(perkiraanJuz(582)).toBe(30);
		expect(perkiraanJuz(604)).toBe(30);
	});

	it('membersihkan tanda koordinat persen, menukar x1>x2, dan memperluas rentang sempit', () => {
		const tukar = bersihkanTandaWaqaf({ id: 't1', jenis: 'waqaf', x1: 70, x2: 40, y: 20.126 });
		expect(tukar).toEqual({ id: 't1', jenis: 'waqaf', x1: 40, x2: 70, y: 20.13 });

		const sempit = bersihkanTandaWaqaf({ id: 't2', jenis: 'washal', x1: 50, x2: 50.2, y: 15 });
		expect(sempit).not.toBeNull();
		expect(sempit!.x2 - sempit!.x1).toBeGreaterThanOrEqual(2.5);

		expect(bersihkanTandaWaqaf({ id: 't3', jenis: 'salah' as 'waqaf', x1: 10, x2: 20, y: 10 })).toBeNull();
	});

	it('membuang duplikat id saat membersihkan daftar tanda', () => {
		const hasil = bersihkanDaftarTanda([
			{ id: 'sama', jenis: 'waqaf', x1: 10, x2: 20, y: 15 },
			{ id: 'sama', jenis: 'washal', x1: 30, x2: 40, y: 25 }
		]);
		expect(hasil).toHaveLength(1);
		expect(hasil[0]?.jenis).toBe('waqaf');
	});
});

describe('Susunan garis belah (Waqaf + Ibtida pada rentang sama)', () => {
	it('memuat 40 halaman (434 tanda) hasil salinan Ammu tanpa halaman contoh fiktif', () => {
		const daftarHal = Object.keys(WAQAF_BAWAAN);
		expect(daftarHal).toHaveLength(40);
		expect(WAQAF_BAWAAN['1']).toBeUndefined();
		expect(WAQAF_BAWAAN['604']).toBeUndefined();
		expect(WAQAF_BAWAAN['2']).toBeDefined();
		expect(WAQAF_BAWAAN['24']).toBeDefined();
		expect(WAQAF_BAWAAN['31']).toBeDefined();
		expect(WAQAF_BAWAAN['132']).toBeDefined();
		expect(WAQAF_BAWAAN['141']).toBeDefined();
		const totalTanda = daftarHal.reduce((acc, k) => acc + (WAQAF_BAWAAN[k]?.length ?? 0), 0);
		expect(totalTanda).toBe(434);
	});

	it('menggabungkan pasangan waqaf_ibtida dan ibtida di halaman 24 menjadi garis belah', () => {
		const hal24 = WAQAF_BAWAAN['24'] ?? [];
		expect(hal24).toHaveLength(17);
		const garis = susunGarisWaqaf(hal24);
		expect(garis.length).toBeLessThan(hal24.length);
		const belah = garis.find((g) => Boolean(g.belah));
		expect(belah).toBeDefined();
		expect(belah?.belah?.kanan).toBe('ibtida');
		expect(belah?.ids).toHaveLength(2);
	});

	it('menggabungkan pasangan waqaf merah dan ibtida kuning bila jarak koordinat dalam toleransi', () => {
		const contoh: TandaWaqaf[] = [
			{ id: 'a', jenis: 'waqaf', x1: 30, x2: 45, y: 40 },
			{ id: 'b', jenis: 'ibtida', x1: 30.3, x2: 44.8, y: 40.4 }
		];
		const garis = susunGarisWaqaf(contoh);
		expect(garis).toHaveLength(1);
		expect(garis[0]?.belah).toEqual({ kiri: 'waqaf', kanan: 'ibtida' });
	});
});

describe('Diff per tanda, Undo/Redo, dan Riwayat Terbitan', () => {
	it('menghitung ditambah, diganti, dan dihapus dengan akurat', () => {
		const awal: TandaWaqaf[] = [
			{ id: '1', jenis: 'waqaf', x1: 10, x2: 25, y: 20 },
			{ id: '2', jenis: 'washal', x1: 50, x2: 65, y: 30 }
		];
		const draf: TandaWaqaf[] = [
			{ id: '1', jenis: 'waqaf_ibtida', x1: 10, x2: 25, y: 20 }, // diganti jenis
			{ id: '3', jenis: 'ibtida', x1: 70, x2: 85, y: 40 } // ditambah (id 2 dihapus)
		];
		const diff = hitungDiffWaqafHalaman(awal, draf);
		expect(diff.ditambah).toHaveLength(1);
		expect(diff.diganti).toHaveLength(1);
		expect(diff.dihapus).toHaveLength(1);
		expect(diff.total).toBe(3);
		expect(ringkasTeksDiff(diff)).toBe('1 ditambah, 1 diganti, 1 dihapus');
	});

	it('mengagregasi diff lintas beberapa halaman secara terurut', () => {
		const terbit = { '24': WAQAF_BAWAAN['24'] ?? [], '2': WAQAF_BAWAAN['2'] ?? [] };
		const draf = {
			'24': (WAQAF_BAWAAN['24'] ?? []).slice(1),
			'2': [...(WAQAF_BAWAAN['2'] ?? []), { id: 'baru', jenis: 'ibtida' as const, x1: 10, x2: 25, y: 50 }]
		};
		const semua = hitungDiffSemuaHalaman(terbit, draf);
		expect(semua.totalPerubahan).toBe(2);
		expect(semua.halamanBerubah).toEqual([2, 24]);
	});

	it('menjalankan dorong undo, lakukanUndo, dan lakukanRedo dengan benar', () => {
		const s0 = [{ id: 'a', jenis: 'waqaf' as const, x1: 10, x2: 20, y: 10 }];
		const s1 = [...s0, { id: 'b', jenis: 'washal' as const, x1: 30, x2: 40, y: 20 }];
		const undoStack = dorongTumpukanUndo([], s0);
		const sesudahUndo = lakukanUndo(undoStack, [], s1);
		expect(sesudahUndo).not.toBeNull();
		expect(sesudahUndo?.kondisi).toEqual(s0);
		expect(sesudahUndo?.undo).toHaveLength(0);
		expect(sesudahUndo?.redo).toHaveLength(1);

		const sesudahRedo = lakukanRedo(sesudahUndo!.undo, sesudahUndo!.redo, sesudahUndo!.kondisi);
		expect(sesudahRedo).not.toBeNull();
		expect(sesudahRedo?.kondisi).toEqual(s1);
	});

	it('menerbitkan versi baru ke riwayat dan memulihkan snapshot versi lama', () => {
		const isi = (WAQAF_BAWAAN['24'] ?? []).slice(1);
		const entri = buatEntriRiwayat({
			halaman: 24,
			oleh: 'Amanah Uji',
			ringkas: '1 dihapus',
			catatan: 'Uji terbit',
			snapshot: isi,
			id: 'rev-uji'
		});
		const baru = tandaiVersiTerbit(sisipkanRiwayat(RIWAYAT_WAQAF_BAWAAN, [entri]), { '24': isi });
		expect(baru.map((r) => r.id)).toEqual(['rev-uji', 'rev-2', 'rev-1']);
		expect(baru.filter((r) => r.aktif).map((r) => r.id)).toEqual(['rev-uji']);

		const pulih = pulihkanSnapshotRiwayat(baru, 'rev-1');
		expect(pulih).not.toBeNull();
		expect(pulih?.halaman).toBe(24);
		expect(pulih?.tanda).toHaveLength(0);
	});

	it('memakai satu baris riwayat untuk satu rangkaian suntingan', () => {
		const dasar = { halaman: 5, oleh: 'siti', ringkas: '1 ditambah', catatan: '', id: 'rev-sesi' };
		const pertama = sisipkanRiwayat([], [buatEntriRiwayat({ ...dasar, snapshot: [] })]);
		const kedua = sisipkanRiwayat(pertama, [
			buatEntriRiwayat({ ...dasar, ringkas: '2 ditambah', snapshot: [] })
		]);
		expect(kedua).toHaveLength(1);
		expect(kedua[0]?.ringkas).toBe('2 ditambah');
	});

	it('memberi id riwayat berbeda untuk halaman yang terbit pada saat yang sama', () => {
		const kini = Date.UTC(2026, 11, 25);
		const id = Array.from({ length: 40 }, (_, i) => idRiwayatBaru(i + 1, kini));
		expect(new Set(id).size).toBe(40);
		expect(idRiwayatBaru(7, kini)).not.toBe(idRiwayatBaru(7, kini));
	});

	it('menulis waktu riwayat dalam WIB, di zona waktu mana pun perangkatnya', () => {
		const entri = buatEntriRiwayat({
			halaman: 2,
			oleh: '',
			ringkas: '',
			catatan: '',
			snapshot: [],
			kini: Date.UTC(2026, 11, 24, 17, 5)
		});
		expect(entri.waktu).toBe('25 Des 2026, 00.05 WIB');
		expect(entri.oleh).toBe('Amanah Cabang');
	});

	it('menandai versi terbit dari isi yang tayang, bukan dari penanda yang tersimpan', () => {
		const a: TandaWaqaf[] = [{ id: 'a', jenis: 'waqaf', x1: 10, x2: 20, y: 10 }];
		const b: TandaWaqaf[] = [{ id: 'b', jenis: 'washal', x1: 30, x2: 40, y: 20 }];
		const entri = (id: string, halaman: number, snapshot: TandaWaqaf[], aktif: boolean) => ({
			...buatEntriRiwayat({ halaman, oleh: 'x', ringkas: 'x', catatan: '', snapshot, id }),
			aktif
		});
		const riwayat = [
			entri('baru', 5, a, false),
			entri('kosong', 6, [], false),
			entri('tengah', 5, b, true),
			entri('lama', 5, b, true)
		];
		const aktif = (terbit: Record<string, TandaWaqaf[]>) =>
			tandaiVersiTerbit(riwayat, terbit)
				.filter((r) => r.aktif)
				.map((r) => r.id);
		expect(aktif({ '5': b, '6': a })).toEqual(['tengah']);
		// Halaman tanpa tanda terbit cocok dengan versi kosong
		expect(aktif({ '5': [] })).toEqual(['kosong']);
	});
});

describe('Menggabungkan suntingan dua amanah pada halaman yang sama', () => {
	const t = (id: string, x1: number, jenis: TandaWaqaf['jenis'] = 'waqaf'): TandaWaqaf => ({
		id,
		jenis,
		x1,
		x2: x1 + 10,
		y: 50
	});
	const dasar = [t('a', 10), t('b', 30), t('c', 50)];
	const id = (daftar: TandaWaqaf[]) => daftar.map((x) => x.id).sort();

	it('menyatukan tambahan dan penghapusan yang tidak menyentuh tanda yang sama', () => {
		const saya = [t('a', 10), t('c', 50), t('s', 70)]; // b dihapus, s ditambah
		const terbaru = [t('a', 10, 'washal'), t('b', 30), t('c', 50), t('o', 85)]; // a diganti, o ditambah
		const hasil = gabungkanSuntingan(dasar, saya, terbaru, 'terbaru');
		expect(hasil.bentrok).toEqual([]);
		expect(id(hasil.tanda)).toEqual(['a', 'c', 'o', 's']);
		expect(hasil.tanda.find((x) => x.id === 'a')?.jenis).toBe('washal');
	});

	it('melaporkan bentrok bila tanda yang sama diubah berbeda, lalu menuruti pilihan pemenang', () => {
		const saya = [t('a', 10, 'ibtida'), t('b', 30), t('c', 50)];
		const terbaru = [t('a', 10, 'washal'), t('b', 30), t('c', 50)];
		const ikutTerbaru = gabungkanSuntingan(dasar, saya, terbaru, 'terbaru');
		expect(ikutTerbaru.bentrok).toEqual(['a']);
		expect(ikutTerbaru.tanda.find((x) => x.id === 'a')?.jenis).toBe('washal');
		const ikutSaya = gabungkanSuntingan(dasar, saya, terbaru, 'saya');
		expect(ikutSaya.bentrok).toEqual(['a']);
		expect(ikutSaya.tanda.find((x) => x.id === 'a')?.jenis).toBe('ibtida');
	});

	it('menganggap bentrok bila yang satu menghapus dan yang lain mengganti', () => {
		const saya = [t('b', 30), t('c', 50)];
		const terbaru = [t('a', 10, 'washal'), t('b', 30), t('c', 50)];
		expect(id(gabungkanSuntingan(dasar, saya, terbaru, 'terbaru').tanda)).toEqual(['a', 'b', 'c']);
		expect(id(gabungkanSuntingan(dasar, saya, terbaru, 'saya').tanda)).toEqual(['b', 'c']);
		expect(gabungkanSuntingan(dasar, saya, terbaru, 'saya').bentrok).toEqual(['a']);
	});

	it('tidak menganggap bentrok bila keduanya melakukan hal yang sama', () => {
		const sama = [t('a', 10, 'washal'), t('b', 30)];
		const hasil = gabungkanSuntingan(dasar, sama, structuredClone(sama), 'terbaru');
		expect(hasil.bentrok).toEqual([]);
		expect(isiHalamanSama(hasil.tanda, sama)).toBe(true);
	});

	it('cukup memasang satu tanda bila dua orang menandai kata yang sama dengan jenis yang sama', () => {
		const saya = [...dasar, t('saya', 70)];
		const terbaru = [...dasar, t('orang', 70.2)];
		expect(id(gabungkanSuntingan(dasar, saya, terbaru, 'saya').tanda)).toEqual(['a', 'b', 'c', 'orang']);
		// Jenis berbeda di kata yang sama memang sah: waqaf dan ibtida' menjadi garis belah
		const beda = [...dasar, t('orang', 70.2, 'ibtida')];
		expect(id(gabungkanSuntingan(dasar, saya, beda, 'saya').tanda)).toEqual(['a', 'b', 'c', 'orang', 'saya']);
	});

	it('menghapus semua tanda tidak ikut menghapus tanda yang baru dipasang orang lain', () => {
		const terbaru = [...dasar, t('o', 85)];
		expect(id(gabungkanSuntingan(dasar, [], terbaru, 'terbaru').tanda)).toEqual(['o']);
	});

	it('memindahkan langkah Undo ke atas keadaan terbaru tanpa membuang kerja orang lain', () => {
		const terkirim = [...dasar, t('s', 70)];
		const hasilSimpan = [...terkirim, t('o', 85)];
		const undo = gabungkanSuntingan(terkirim, dasar, hasilSimpan, 'saya').tanda;
		expect(id(undo)).toEqual(['a', 'b', 'c', 'o']);
	});
});

describe('Simpanan tanda waqaf di perangkat', () => {
	const isi = new Map<string, string>();
	beforeEach(() => {
		isi.clear();
		vi.stubGlobal('localStorage', {
			getItem: (k: string) => isi.get(k) ?? null,
			setItem: (k: string, v: string) => void isi.set(k, v),
			removeItem: (k: string) => void isi.delete(k)
		});
	});
	afterEach(() => vi.unstubAllGlobals());

	it('memakai salinan bawaan selama perangkat belum pernah menerima data cabang', () => {
		expect(Object.keys(muatWaqafTerbitLokal())).toHaveLength(40);
		expect(muatWaqafTerbitLokal()['6']?.length).toBeGreaterThan(0);
	});

	it('halaman yang dikosongkan cabang tetap kosong saat dibaca tanpa internet', () => {
		const peta = structuredClone(WAQAF_BAWAAN);
		peta['6'] = [];
		simpanWaqafTerbitLokal(peta);
		expect(muatWaqafTerbitLokal()['6']).toEqual([]);

		// Simpanan dari versi lama tidak mencantumkan halaman kosong sama sekali
		const { '6': _buang, ...tanpaEnam } = structuredClone(WAQAF_BAWAAN);
		isi.set(KUNCI_WAQAF_TERBIT, JSON.stringify(tanpaEnam));
		expect(muatWaqafTerbitLokal()['6'] ?? []).toEqual([]);
		expect(muatWaqafTerbitLokal()['5']?.length).toBeGreaterThan(0);
	});

	it('menyimpan satu halaman tanpa menghilangkan halaman lain', () => {
		simpanHalamanTerbitLokal(24, []);
		const peta = muatWaqafTerbitLokal();
		expect(peta['24']).toEqual([]);
		expect(Object.keys(peta)).toHaveLength(40);
	});
});

describe('Validasi Qari Murottal dan Akun Pengurus', () => {
	it('memvalidasi folder audio qari dan membentuk URL audio EveryAyah', () => {
		expect(urlAudioContohQari('Alafasy_128kbps')).toBe(
			'https://everyayah.com/data/Alafasy_128kbps/001001.mp3'
		);
		expect(urlAudioContohQari('../bahaya')).toBe('');

		const duplikat = validasiQariBaru(QARI_BAWAAN, { id: 'Alafasy_128kbps', nama: 'Duplikat' });
		expect(duplikat.galat).toBeDefined();

		const sah = validasiQariBaru(QARI_BAWAAN, {
			id: 'Minshawy_Murattal_128kbps',
			nama: 'Muhammad Siddiq Al-Minshawi'
		});
		expect(sah.galat).toBeUndefined();
		expect(sah.daftar).toHaveLength(QARI_BAWAAN.length + 1);
	});

	it('menggeser urutan daftar tanpa memutasi array asal', () => {
		const asal = ['A', 'B', 'C'];
		expect(geserUrutan(asal, 1, -1)).toEqual(['B', 'A', 'C']);
		expect(geserUrutan(asal, 0, -1)).toEqual(['A', 'B', 'C']);
		expect(asal).toEqual(['A', 'B', 'C']);
	});

	it('memvalidasi penambahan amanah baru memakai username polos atau surel dan menolak duplikat', () => {
		const terlaluPendek = validasiPengurusBaru(PENGURUS_BAWAAN, {
			nama: 'Budi',
			surel: 'a',
			peran: 'Operator Cabang'
		});
		expect(terlaluPendek.galat).toBeDefined();

		const ganda = validasiPengurusBaru(PENGURUS_BAWAAN, {
			nama: 'Ganda',
			surel: 'tashih',
			peran: 'Operator Cabang'
		});
		expect(ganda.galat).toBeDefined();

		const sahUsername = validasiPengurusBaru(PENGURUS_BAWAAN, {
			nama: 'Ustadz Ahmad',
			surel: 'ahmad',
			peran: 'Amanah Tashih'
		});
		expect(sahUsername.galat).toBeUndefined();
		expect(sahUsername.daftar).toHaveLength(PENGURUS_BAWAAN.length + 1);
		const baru = sahUsername.daftar?.[sahUsername.daftar.length - 1];
		expect(baru?.username).toBe('ahmad');
		expect(baru?.surel).toBe('ahmad@iqiraati.local');

		const sahSurel = validasiPengurusBaru(PENGURUS_BAWAAN, {
			nama: 'Ustadz Hasan',
			surel: 'hasan@qiraatisidoarjo.com',
			peran: 'Amanah Buku'
		});
		expect(sahSurel.galat).toBeUndefined();
	});
});
