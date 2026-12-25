import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TandaWaqaf } from '#lib/data/waqafBawaan';
import { AntreanWaqaf, type PeristiwaAntrean } from './antreanWaqaf';
import type { HasilSimpan, PermintaanSimpan } from './simpanWaqaf';

const t = (id: string, x1: number): TandaWaqaf => ({ id, jenis: 'waqaf', x1, x2: x1 + 10, y: 50 });
const A = t('a', 10);
const B = t('b', 30);
const C = t('c', 50);
const D = t('d', 70);
const id = (daftar: TandaWaqaf[] | undefined) => (daftar ?? []).map((x) => x.id).sort();

let kiriman: Array<{ minta: PermintaanSimpan; jawab: (hasil: HasilSimpan) => void }>;
let antrean: AntreanWaqaf;
let tertunda: boolean[];
let layar: { [K in keyof PeristiwaAntrean]: ReturnType<typeof vi.fn<PeristiwaAntrean[K]>> };

/** Jawaban database untuk kiriman ke-n; `tanda` diisi bila ada kerja orang lain yang ikut tergabung */
async function terima(n: number, ubahan: Partial<Extract<HasilSimpan, { jenis: 'tersimpan' }>> = {}) {
	const { minta, jawab } = kiriman[n]!;
	const tanda = ubahan.dasar?.tanda ?? minta.tanda;
	jawab({
		jenis: 'tersimpan',
		dasar: { tanda, versi: `v${n + 1}`, oleh: minta.oleh },
		rangkaian: { ...minta.rangkaian, tercatat: tanda, diganti: null },
		olehLain: '',
		mengalah: 0,
		entri: [],
		galatRiwayat: '',
		...ubahan
	});
	await vi.advanceTimersByTimeAsync(0);
}

async function tolak(n: number, galat = 'Sambungan terputus') {
	kiriman[n]!.jawab({ jenis: 'galat', galat });
	await vi.advanceTimersByTimeAsync(0);
}

const tunggu = (ms: number) => vi.advanceTimersByTimeAsync(ms);

beforeEach(() => {
	vi.useFakeTimers({ now: new Date('2026-12-25T03:00:00Z') });
	kiriman = [];
	tertunda = [];
	antrean = new AntreanWaqaf(
		(minta) => new Promise((jawab) => kiriman.push({ minta, jawab })),
		(ada) => tertunda.push(ada)
	);
	layar = { status: vi.fn(), gabung: vi.fn(), gagal: vi.fn(), riwayatGagal: vi.fn() };
	antrean.pasang(layar);
	antrean.mulai(5, { tanda: [A, B], versi: 'v0', oleh: 'rahman' });
});

afterEach(() => {
	vi.useRealTimers();
});

describe('Antrean simpan otomatis di layar baca', () => {
	it('menyatukan ketukan yang berdekatan menjadi satu kiriman', async () => {
		antrean.ubah(5, [A, B, C], 'siti');
		await tunggu(100);
		antrean.ubah(5, [A, B, C, D], 'siti');
		await tunggu(249);
		expect(kiriman).toHaveLength(0);
		await tunggu(1);
		expect(kiriman).toHaveLength(1);
		expect(kiriman[0]!.minta).toMatchObject({ halaman: 5, oleh: 'siti', saatBentrok: 'ikutiTerbaru' });
		expect(id(kiriman[0]!.minta.tanda)).toEqual(['a', 'b', 'c', 'd']);
		expect(kiriman[0]!.minta.dasar.versi).toBe('v0');
	});

	it('mengirim satu per satu, dan yang kedua memakai versi hasil yang pertama', async () => {
		antrean.ubah(5, [A, B, C], 'siti');
		await tunggu(250);
		antrean.ubah(5, [A, B, C, D], 'siti');
		await tunggu(5_000);
		expect(kiriman).toHaveLength(1);
		await terima(0);
		await tunggu(250);
		expect(kiriman).toHaveLength(2);
		expect(kiriman[1]!.minta.dasar.versi).toBe('v1');
		expect(id(kiriman[1]!.minta.dasar.tanda)).toEqual(['a', 'b', 'c']);
		await terima(1);
		expect(layar.status.mock.calls.flat()).toEqual(['', 'menyimpan', 'tersimpan']);
		expect(antrean.isi(5)).toBeUndefined();
	});

	it('tetap menyimpan halaman yang sudah ditinggalkan', async () => {
		antrean.mulai(6, { tanda: [], versi: null });
		antrean.ubah(5, [A], 'siti');
		antrean.ubah(6, [C], 'siti');
		await tunggu(250);
		expect(kiriman.map((k) => k.minta.halaman)).toEqual([5, 6]);
	});

	it('suntingan yang gagal tidak hilang: tetap tampil, lalu dicoba lagi makin jarang', async () => {
		antrean.ubah(5, [A], 'siti');
		await tunggu(250);
		await tolak(0);
		expect(id(antrean.isi(5))).toEqual(['a']);
		expect(antrean.tertunda()).toBe(true);
		expect(layar.status).toHaveBeenLastCalledWith('gagal');
		expect(layar.gagal).toHaveBeenCalledExactlyOnceWith(5, 'Sambungan terputus');

		await tunggu(3_000);
		expect(kiriman).toHaveLength(2);
		await tolak(1);
		await tunggu(9_999);
		expect(kiriman).toHaveLength(2);
		await tunggu(1);
		expect(kiriman).toHaveLength(3);
		// Pesan gagal cukup sekali, dan labelnya tidak berkedip selama masih gagal
		expect(layar.gagal).toHaveBeenCalledTimes(1);
		expect(layar.status.mock.calls.flat()).toEqual(['', 'menyimpan', 'gagal']);

		await terima(2);
		expect(layar.status).toHaveBeenLastCalledWith('tersimpan');
		expect(tertunda).toEqual([true, false]);
	});

	it('langsung mengirim saat internet kembali, tanpa menunggu giliran', async () => {
		antrean.ubah(5, [A], 'siti');
		await tunggu(250);
		await tolak(0);
		antrean.kirimSekarang();
		expect(kiriman).toHaveLength(2);
		antrean.kirimSekarang();
		expect(kiriman).toHaveLength(2);
	});

	it('kerja orang lain masuk ke layar tanpa membuang suntingan yang masih menunggu', async () => {
		antrean.ubah(5, [A, B, C], 'siti');
		await tunggu(250);
		antrean.ubah(5, [B, C], 'siti');
		const dariBudi = t('budi', 85);
		await terima(0, {
			dasar: { tanda: [A, B, C, dariBudi], versi: 'v9', oleh: 'siti' },
			olehLain: 'budi'
		});
		const kabar = layar.gabung.mock.calls[0]![0];
		expect(kabar).toMatchObject({ halaman: 5, olehLain: 'budi', mengalah: 0 });
		expect(id(kabar.tampil)).toEqual(['b', 'budi', 'c']);
		await tunggu(250);
		expect(id(kiriman[1]!.minta.tanda)).toEqual(['b', 'budi', 'c']);
		expect(kiriman[1]!.minta.dasar.versi).toBe('v9');
	});

	it('tarikan ulang dari database tidak menimpa suntingan yang belum terkirim', async () => {
		antrean.ubah(5, [A], 'siti');
		antrean.mulai(5, { tanda: [A, B, D], versi: 'v7' });
		expect(id(antrean.isi(5))).toEqual(['a']);
		await tunggu(250);
		expect(kiriman[0]!.minta.dasar.versi).toBe('v0');
	});

	it('layar yang baru dibuka langsung tahu masih ada yang belum tersimpan', async () => {
		antrean.ubah(5, [A], 'siti');
		await tunggu(250);
		await tolak(0);
		const layarBaru = { ...layar, status: vi.fn<PeristiwaAntrean['status']>() };
		antrean.pasang(layarBaru);
		expect(layarBaru.status).toHaveBeenCalledExactlyOnceWith('gagal');
	});
});

describe('Baris riwayat dari layar baca', () => {
	const baris = (n: number) => kiriman[n]!.minta.rangkaian;

	async function sunting(isi: TandaWaqaf[], oleh = 'siti', barisBaru = false) {
		antrean.ubah(5, isi, oleh, barisBaru);
		await tunggu(250);
		await terima(kiriman.length - 1);
	}

	it('satu baris selama mode sunting yang sama, baris baru setelah mode itu ditutup', async () => {
		await sunting([A, B, C]);
		await sunting([A, B, C, D]);
		expect(baris(1).id).toBe(baris(0).id);
		expect(id(baris(1).awal)).toEqual(['a', 'b']);

		antrean.akhiriRangkaian();
		await sunting([A, B]);
		expect(baris(2).id).not.toBe(baris(0).id);
		expect(id(baris(2).awal)).toEqual(['a', 'b', 'c', 'd']);
	});

	it('baris baru bila orangnya berganti atau lama tidak ada suntingan', async () => {
		await sunting([A, B, C]);
		await sunting([A, B], 'budi');
		expect(baris(1).id).not.toBe(baris(0).id);
		await tunggu(31 * 60_000);
		await sunting([A], 'budi');
		expect(baris(2).id).not.toBe(baris(1).id);
	});

	it('"Hapus Semua" selalu punya baris sendiri, dengan isi tepat sebelum dihapus', async () => {
		await sunting([A, B, C]);
		await sunting([], 'siti', true);
		expect(baris(1).id).not.toBe(baris(0).id);
		expect(id(baris(1).awal)).toEqual(['a', 'b', 'c']);
	});

	it('perubahan orang lain yang ditarik ulang tidak terhitung sebagai perubahan saya', async () => {
		await sunting([A, B, C]);
		antrean.mulai(5, { tanda: [B, C, D], versi: 'v8', oleh: 'budi' });
		await sunting([B, C]);
		expect(baris(1).id).toBe(baris(0).id);
		expect(id(baris(1).awal)).toEqual(['b', 'd']);
	});

	it('riwayat yang gagal dicatat disusulkan dua kali, baru kemudian dikabarkan', async () => {
		antrean.ubah(5, [A], 'siti');
		await tunggu(250);
		const gagalMencatat = (n: number) =>
			terima(n, {
				rangkaian: { ...kiriman[n]!.minta.rangkaian, tercatat: null },
				galatRiwayat: 'Riwayat rusak'
			});
		await gagalMencatat(0);
		expect(antrean.tertunda(5)).toBe(true);
		await tunggu(3_000);
		await gagalMencatat(1);
		await tunggu(10_000);
		expect(layar.riwayatGagal).not.toHaveBeenCalled();
		await gagalMencatat(2);
		expect(layar.riwayatGagal).toHaveBeenCalledExactlyOnceWith(5);
		// Tandanya sendiri sudah aman, jadi tidak ada label gagal dan tidak dikirim terus-menerus
		expect(layar.gagal).not.toHaveBeenCalled();
		await tunggu(120_000);
		expect(kiriman).toHaveLength(3);
		expect(antrean.tertunda()).toBe(false);
	});
});
