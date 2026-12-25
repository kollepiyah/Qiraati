import { beforeEach, describe, expect, it } from 'vitest';
import type { RiwayatWaqafItem, TandaWaqaf } from '#lib/data/waqafBawaan';
import {
	mulaiRangkaian,
	simpanHalamanWaqaf,
	versiBerikut,
	type BarisHalaman,
	type DasarWaqaf,
	type HasilSimpan,
	type KirimanMenggantung,
	type PermintaanSimpan,
	type PintuWaqaf
} from './simpanWaqaf';

const t = (id: string, x1: number, jenis: TandaWaqaf['jenis'] = 'waqaf'): TandaWaqaf => ({
	id,
	jenis,
	x1,
	x2: x1 + 10,
	y: 50
});
const A = t('a', 10);
const B = t('b', 30);
const id = (daftar: TandaWaqaf[] | undefined) => (daftar ?? []).map((x) => x.id).sort();

/** Tabel tiruan di memori dengan sifat yang sama: ubah bersyarat versi, buat menolak baris kembar. */
class TabelTiruan implements PintuWaqaf {
	baris = new Map<number, BarisHalaman>();
	riwayat: Array<{ entri: RiwayatWaqafItem; pada: string }> = [];
	jumlahTulis = 0;
	/** Dijalankan tepat sebelum tulisan sampai, untuk meniru orang lain yang lebih dulu menyimpan */
	mendahului: (() => void) | null = null;
	hilangJawaban = false;
	/** Peramban mengirim ulang tanpa memberi tahu: kiriman pertama sudah masuk, yang kedua ditolak */
	kirimUlang = false;
	putus = false;
	tolak = false;
	riwayatRusak = false;

	private sampai(tulis: () => string | null): string | null {
		if (this.putus) throw new Error('Sambungan terputus');
		const sela = this.mendahului;
		this.mendahului = null;
		sela?.();
		let versi = this.tolak ? null : tulis();
		if (this.kirimUlang) {
			this.kirimUlang = false;
			versi = tulis();
		}
		if (versi) this.jumlahTulis += 1;
		if (this.hilangJawaban) {
			this.hilangJawaban = false;
			throw new Error('Jawaban hilang');
		}
		return versi;
	}

	async baca(halaman: number) {
		if (this.putus) throw new Error('Sambungan terputus');
		return structuredClone(this.baris.get(halaman)) ?? null;
	}
	async ubah(halaman: number, versiLama: string, isi: BarisHalaman) {
		return this.sampai(() => {
			if (this.baris.get(halaman)?.versi !== versiLama) return null;
			this.baris.set(halaman, structuredClone(isi));
			return isi.versi;
		});
	}
	async buat(halaman: number, isi: BarisHalaman) {
		return this.sampai(() => {
			if (this.baris.has(halaman)) return null;
			this.baris.set(halaman, structuredClone(isi));
			return isi.versi;
		});
	}
	async riwayatTerakhir(halaman: number) {
		if (this.riwayatRusak) throw new Error('Riwayat rusak');
		const urut = this.riwayat
			.filter((r) => r.entri.halaman === halaman)
			.sort((x, y) => (x.pada < y.pada ? 1 : -1));
		return urut[0]?.entri.snapshot ?? null;
	}
	async catat(daftar: Array<{ entri: RiwayatWaqafItem; pada: string }>) {
		if (this.riwayatRusak) throw new Error('Riwayat rusak');
		for (const d of daftar) {
			this.riwayat = this.riwayat.filter((r) => r.entri.id !== d.entri.id);
			this.riwayat.push(structuredClone(d));
		}
	}

	/** Orang lain menyimpan langsung, lewat ponselnya sendiri */
	olehOrangLain(halaman: number, tanda: TandaWaqaf[], oleh = 'budi') {
		const versi = versiBerikut(this.baris.get(halaman)?.versi, 0);
		this.baris.set(halaman, { tanda, versi, oleh });
	}
	daftarRingkas(halaman: number) {
		return this.riwayat
			.filter((r) => r.entri.halaman === halaman)
			.sort((x, y) => (x.pada < y.pada ? 1 : -1))
			.map((r) => `${r.entri.oleh}: ${r.entri.ringkas}`);
	}
}

const V0 = '2026-12-25T01:00:00.000Z';
let tabel: TabelTiruan;
let menggantung: KirimanMenggantung;
let jam: number;

function minta(tanda: TandaWaqaf[], dasar: DasarWaqaf, ubahan: Partial<PermintaanSimpan> = {}) {
	return simpanHalamanWaqaf(
		{
			halaman: 5,
			dasar,
			tanda,
			oleh: 'siti',
			catatan: 'Uji',
			saatBentrok: 'ikutiTerbaru',
			rangkaian: { ...mulaiRangkaian(5, dasar.tanda), id: 'rev-siti' },
			...ubahan
		},
		tabel,
		menggantung,
		() => (jam += 1000)
	);
}

function tersimpan(hasil: HasilSimpan) {
	if (hasil.jenis !== 'tersimpan') throw new Error(`Seharusnya tersimpan: ${JSON.stringify(hasil)}`);
	return hasil;
}

const dasarAwal = (): DasarWaqaf => structuredClone(tabel.baris.get(5)!);

beforeEach(() => {
	tabel = new TabelTiruan();
	tabel.baris.set(5, { tanda: [A, B], versi: V0, oleh: 'rahman' });
	menggantung = new Map();
	jam = Date.parse('2026-12-25T03:00:00Z');
});

describe('Simpan satu halaman tanda waqaf', () => {
	it('menyimpan, lalu mencatat keadaan sebelum dan sesudah di riwayat', async () => {
		const hasil = tersimpan(await minta([A, B, t('s', 70)], dasarAwal()));
		expect(id(tabel.baris.get(5)?.tanda)).toEqual(['a', 'b', 's']);
		expect(tabel.baris.get(5)?.oleh).toBe('siti');
		expect(hasil.dasar.versi).toBe(tabel.baris.get(5)?.versi);
		expect(hasil.olehLain).toBe('');
		expect(tabel.daftarRingkas(5)).toEqual(['siti: 1 ditambah', 'rahman: Keadaan sebelum disunting']);
		expect(hasil.entri.map((e) => e.ringkas)).toEqual(['1 ditambah', 'Keadaan sebelum disunting']);
		// Waktu keadaan awal adalah saat Rahman menyimpannya (08.00 WIB), bukan saat Siti menyunting
		expect(hasil.entri[1]?.waktu).toBe('25 Des 2026, 08.00 WIB');
	});

	it('memakai satu baris riwayat selama rangkaian suntingan yang sama', async () => {
		const satu = tersimpan(await minta([A, B, t('s', 70)], dasarAwal()));
		tersimpan(await minta([A, t('s', 70)], satu.dasar, { rangkaian: satu.rangkaian }));
		expect(tabel.daftarRingkas(5)).toEqual([
			'siti: 1 ditambah, 1 dihapus',
			'rahman: Keadaan sebelum disunting'
		]);
	});

	it('rangkaian berikutnya tidak mencatat ulang keadaan yang sudah ada di riwayat', async () => {
		const satu = tersimpan(await minta([A], dasarAwal()));
		tersimpan(
			await minta([], satu.dasar, { rangkaian: mulaiRangkaian(5, satu.dasar.tanda) })
		);
		expect(tabel.daftarRingkas(5)).toEqual([
			'siti: 1 dihapus',
			'siti: 1 dihapus',
			'rahman: Keadaan sebelum disunting'
		]);
	});

	it('menghapus semua tanda meninggalkan isi lamanya di riwayat', async () => {
		tersimpan(await minta([], dasarAwal()));
		expect(tabel.baris.get(5)?.tanda).toEqual([]);
		const awal = tabel.riwayat.find((r) => r.entri.ringkas === 'Keadaan sebelum disunting');
		expect(id(awal?.entri.snapshot)).toEqual(['a', 'b']);
	});

	it('tidak menulis apa pun bila isinya sama dengan yang sudah tayang', async () => {
		tersimpan(await minta([B, A], dasarAwal()));
		expect(tabel.jumlahTulis).toBe(0);
		expect(tabel.riwayat).toEqual([]);
	});

	it('membuat baris baru untuk halaman yang belum pernah diberi tanda', async () => {
		const hasil = tersimpan(await minta([A], { tanda: [], versi: null }, { halaman: 90 }));
		expect(id(tabel.baris.get(90)?.tanda)).toEqual(['a']);
		expect(hasil.dasar.versi).toBeTruthy();
		// Halaman kosong tidak perlu baris "Keadaan sebelum disunting"
		expect(tabel.daftarRingkas(90)).toEqual(['siti: 1 ditambah']);
	});

	it('versi selalu naik walau jam perangkat tertinggal', () => {
		expect(versiBerikut('2026-12-25T10:00:00.500123+00:00', 0)).toBe('2026-12-25T10:00:00.501Z');
		expect(versiBerikut(null, Date.UTC(2026, 11, 25))).toBe('2026-12-25T00:00:00.000Z');
	});
});

describe('Dua amanah menyunting halaman yang sama', () => {
	it('menggabungkan suntingan yang menyentuh tanda berbeda', async () => {
		const dasar = dasarAwal();
		tabel.olehOrangLain(5, [A, B, t('budi', 85)]);
		const hasil = tersimpan(await minta([A, t('s', 70)], dasar));
		expect(id(tabel.baris.get(5)?.tanda)).toEqual(['a', 'budi', 's']);
		expect(hasil).toMatchObject({ olehLain: 'budi', mengalah: 0 });
		expect(id(hasil.dasar.tanda)).toEqual(['a', 'budi', 's']);
		// Riwayat Siti hanya menyebut pekerjaannya sendiri, dan keadaan milik Budi ikut terjaga
		expect(tabel.daftarRingkas(5)).toEqual([
			'siti: 1 ditambah, 1 dihapus',
			'budi: Keadaan sebelum disunting'
		]);
	});

	it('layar baca mengikuti versi terbaru bila tanda yang sama diubah berbeda', async () => {
		const dasar = dasarAwal();
		tabel.olehOrangLain(5, [t('a', 10, 'washal'), B]);
		const hasil = tersimpan(await minta([t('a', 10, 'ibtida'), B, t('s', 70)], dasar));
		expect(hasil).toMatchObject({ olehLain: 'budi', mengalah: 1 });
		expect(tabel.baris.get(5)?.tanda.find((x) => x.id === 'a')?.jenis).toBe('washal');
		expect(id(tabel.baris.get(5)?.tanda)).toEqual(['a', 'b', 's']);
	});

	it('panel berhenti dulu, dan baru menimpa setelah diterbitkan sekali lagi', async () => {
		const dasar = dasarAwal();
		tabel.olehOrangLain(5, [t('a', 10, 'washal'), B, t('budi', 85)]);
		const saya = [t('a', 10, 'ibtida'), B];
		const hasil = await minta(saya, dasar, { saatBentrok: 'berhenti' });
		if (hasil.jenis !== 'bentrok') throw new Error('Seharusnya bentrok');
		expect(hasil).toMatchObject({ olehLain: 'budi', jumlah: 1 });
		expect(tabel.jumlahTulis).toBe(0);
		expect(hasil.gabungan.find((x) => x.id === 'a')?.jenis).toBe('ibtida');

		tersimpan(await minta(hasil.gabungan, hasil.dasar, { saatBentrok: 'berhenti' }));
		expect(tabel.baris.get(5)?.tanda.find((x) => x.id === 'a')?.jenis).toBe('ibtida');
		expect(id(tabel.baris.get(5)?.tanda)).toEqual(['a', 'b', 'budi']);
		// Versi Budi yang ditimpa tetap bisa dikembalikan
		expect(tabel.daftarRingkas(5)).toEqual(['siti: 1 diganti', 'budi: Keadaan sebelum disunting']);
	});

	it('mencatat versi orang lain yang belum punya riwayat, di tengah rangkaian saya', async () => {
		const satu = tersimpan(await minta([A], dasarAwal()));
		tabel.olehOrangLain(5, [t('a', 10, 'washal')]);
		tersimpan(await minta([A, t('s', 70)], satu.dasar, { rangkaian: satu.rangkaian }));
		expect(tabel.daftarRingkas(5)).toEqual([
			'siti: 1 ditambah, 1 dihapus',
			'budi: Keadaan sebelum disunting',
			'rahman: Keadaan sebelum disunting'
		]);
	});

	it('tetap menggabungkan bila orang lain menyimpan tepat di sela-sela', async () => {
		tabel.mendahului = () => tabel.olehOrangLain(5, [A, B, t('budi', 85)]);
		tersimpan(await minta([A, B, t('s', 70)], dasarAwal()));
		expect(id(tabel.baris.get(5)?.tanda)).toEqual(['a', 'b', 'budi', 's']);
	});

	it('menggabungkan bila halaman kosong ternyata lebih dulu diisi orang lain', async () => {
		tabel.olehOrangLain(90, [t('budi', 85)]);
		tersimpan(await minta([A], { tanda: [], versi: null }, { halaman: 90 }));
		expect(id(tabel.baris.get(90)?.tanda)).toEqual(['a', 'budi']);
	});

	it('membaca dulu bila dasarnya hanya dari simpanan perangkat', async () => {
		tabel.olehOrangLain(5, [A, B, t('budi', 85)]);
		tersimpan(await minta([A, B, t('s', 70)], { tanda: [A, B] }));
		expect(id(tabel.baris.get(5)?.tanda)).toEqual(['a', 'b', 'budi', 's']);
	});

	it('menyerah dengan pesan jelas bila halaman terus berubah', async () => {
		const ganggu = () => {
			tabel.olehOrangLain(5, [A, B, t(`o${tabel.baris.get(5)!.versi}`, 85)]);
			tabel.mendahului = ganggu;
		};
		tabel.mendahului = ganggu;
		const hasil = await minta([A, B, t('s', 70)], dasarAwal());
		expect(hasil).toMatchObject({ jenis: 'galat' });
		expect(tabel.jumlahTulis).toBe(0);
	});
});

describe('Sambungan dan akses yang bermasalah', () => {
	it('melaporkan akun yang tidak berhak, karena database menolaknya tanpa galat', async () => {
		tabel.tolak = true;
		const hasil = await minta([A], dasarAwal());
		expect(hasil).toMatchObject({ jenis: 'galat', galat: expect.stringContaining('belum terdaftar') });
	});

	it('mengenali kirimannya sendiri setelah jawaban hilang, termasuk bila sudah diurungkan', async () => {
		const dasar = dasarAwal();
		tabel.hilangJawaban = true;
		expect(await minta([A, B, t('s', 70)], dasar)).toMatchObject({ jenis: 'galat' });
		expect(id(tabel.baris.get(5)?.tanda)).toEqual(['a', 'b', 's']);

		// Sebelum dicoba lagi, tanda s diurungkan: tidak boleh dianggap tambahan orang lain
		const hasil = tersimpan(await minta([A, B], dasar));
		expect(id(tabel.baris.get(5)?.tanda)).toEqual(['a', 'b']);
		expect(hasil.olehLain).toBe('');
	});

	it.each([
		['halaman yang sudah ada', true],
		['halaman baru', false]
	])('kiriman yang diulang peramban bukan suntingan orang lain: %s', async (_, ada) => {
		if (ada) tabel.baris.set(5, { tanda: [A], versi: V0, oleh: 'siti' });
		else tabel.baris.delete(5);
		tabel.kirimUlang = true;
		const awal = ada ? [A] : [];
		const hasil = await minta([...awal, B], { tanda: awal, versi: ada ? V0 : null });
		expect(hasil).toMatchObject({ jenis: 'tersimpan', olehLain: '', mengalah: 0 });
		expect(id(tabel.baris.get(5)?.tanda)).toEqual(ada ? ['a', 'b'] : ['b']);
		expect(tabel.daftarRingkas(5)[0]).toBe('siti: 1 ditambah');
		expect(tabel.riwayat.some((r) => id(r.entri.snapshot).join() === 'a')).toBe(ada);
	});

	it('tetap mencatat riwayat walau jawaban simpan pertama hilang', async () => {
		const dasar = dasarAwal();
		tabel.hilangJawaban = true;
		await minta([A, B, t('s', 70)], dasar);
		tersimpan(await minta([A, B, t('s', 70)], dasar));
		expect(tabel.jumlahTulis).toBe(1);
		expect(tabel.daftarRingkas(5)).toEqual(['siti: 1 ditambah', 'rahman: Keadaan sebelum disunting']);
	});

	it('mengulang kiriman yang memang belum sampai', async () => {
		const dasar = dasarAwal();
		tabel.putus = true;
		expect(await minta([A], dasar)).toEqual({ jenis: 'galat', galat: 'Sambungan terputus' });
		tabel.putus = false;
		tersimpan(await minta([A], dasar));
		expect(id(tabel.baris.get(5)?.tanda)).toEqual(['a']);
	});

	it('riwayat yang gagal dicatat dilaporkan, dan menyusul tanpa menulis ulang halamannya', async () => {
		tabel.riwayatRusak = true;
		const satu = tersimpan(await minta([A], dasarAwal()));
		expect(satu.galatRiwayat).toBe('Riwayat rusak');
		expect(id(tabel.baris.get(5)?.tanda)).toEqual(['a']);

		tabel.riwayatRusak = false;
		const dua = tersimpan(await minta([A], satu.dasar, { rangkaian: satu.rangkaian }));
		expect(dua.galatRiwayat).toBe('');
		expect(tabel.jumlahTulis).toBe(1);
		expect(tabel.daftarRingkas(5)).toEqual(['siti: 1 dihapus', 'rahman: Keadaan sebelum disunting']);

		// Diulang karena jawaban pencatatannya hilang: keadaan awal tidak tercatat dua kali
		tersimpan(await minta([A], satu.dasar, { rangkaian: satu.rangkaian }));
		expect(tabel.riwayat).toHaveLength(2);
	});
});
