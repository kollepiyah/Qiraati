import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	bacaDrafArtikel,
	hapusDrafArtikel,
	labelWaktuDraf,
	simpanDrafArtikel,
	type DrafArtikel
} from './drafArtikel';

const isi: Omit<DrafArtikel, 'disimpanPada'> = {
	id: '',
	judul: 'Tashih di Waru',
	slug: 'tashih-di-waru',
	kategori: 'Kajian',
	penulis: 'Amanah Cabang',
	penulisKeterangan: '',
	penulisFotoUrl: '',
	ringkasan: '',
	gambarUrl: '',
	isiHtml: '<p>Baru separuh ditulis</p>',
	referensi: [],
	status: 'terbit',
	tanggal: '2026-12-25',
	unggulan: false,
	ringkasDaftar: ['Langkah satu']
};

describe('Draf otomatis artikel', () => {
	let penuh = false;

	beforeEach(() => {
		penuh = false;
		const simpanan = new Map<string, string>();
		vi.stubGlobal('localStorage', {
			getItem: (k: string) => simpanan.get(k) ?? null,
			setItem: (k: string, v: string) => {
				if (penuh) throw new Error('QuotaExceededError');
				simpanan.set(k, v);
			},
			removeItem: (k: string) => simpanan.delete(k)
		});
	});
	afterEach(() => vi.unstubAllGlobals());

	it('mengembalikan tulisan yang belum disimpan, lalu hilang setelah dihapus', () => {
		expect(bacaDrafArtikel()).toBeNull();
		const waktu = simpanDrafArtikel(isi);
		expect(waktu).not.toBe('');
		expect(bacaDrafArtikel()).toEqual({ ...isi, disimpanPada: waktu });
		hapusDrafArtikel();
		expect(bacaDrafArtikel()).toBeNull();
	});

	it('memisahkan draf artikel baru dari draf artikel yang sedang diedit', () => {
		simpanDrafArtikel(isi);
		simpanDrafArtikel({ ...isi, id: 'art-2', judul: 'Judul lain' });
		expect(bacaDrafArtikel('')?.judul).toBe('Tashih di Waru');
		expect(bacaDrafArtikel('art-2')?.judul).toBe('Judul lain');
	});

	it('memberi tahu bila perangkat menolak menyimpan', () => {
		penuh = true;
		expect(simpanDrafArtikel(isi)).toBe('');
	});

	it('menampilkan waktu draf dalam WIB', () => {
		expect(labelWaktuDraf('2026-12-25T06:40:00.000Z')).toContain('13.40');
		expect(labelWaktuDraf('')).toBe('');
	});
});
