import { describe, expect, it } from 'vitest';
import { ALBUM_AWAL, ARTIKEL_AWAL } from '#lib/data/konten';
import { PENGATURAN_BAWAAN } from '#lib/data/pengaturan';
import { GAMBAR_BAGIKAN, susunMetaBagikan } from './metaBagikan';

const ASAL = 'https://contoh.workers.dev';
const pengaturan = PENGATURAN_BAWAAN;
const halaman = (jalur: string) => ({ url: new URL(jalur, ASAL), pengaturan });

describe('Pratinjau tautan yang dibagikan', () => {
	it('memakai gambar bawaan beralamat lengkap di halaman biasa', () => {
		const meta = susunMetaBagikan(halaman('/?ref=wa'));
		expect(meta.gambar).toBe(ASAL + GAMBAR_BAGIKAN);
		expect(meta.gambarBawaan).toBe(true);
		expect(meta.judul).toBe(pengaturan.identitas.nama_situs);
		expect(meta.alamat).toBe(`${ASAL}/`);
		expect(meta.jenis).toBe('website');
	});

	it('memberi judul sendiri untuk tiap bagian situs dan aplikasi', () => {
		const judul = ['/', '/profil', '/kalender', '/dokumentasi', '/artikel', '/app/quran/5'].map(
			(j) => susunMetaBagikan(halaman(j)).judul
		);
		expect(new Set(judul).size).toBe(judul.length);
		expect(judul.at(-1)).toBe('iQiraati - Cabang Sidoarjo');
	});

	it('memakai judul, ringkasan, dan sampul artikel', () => {
		const artikel = ARTIKEL_AWAL.find((a) => a.gambarUrl)!;
		const meta = susunMetaBagikan({ ...halaman(`/artikel/${artikel.slug}`), artikel });
		expect(meta.judul).toBe(artikel.judul);
		expect(meta.ringkasan).toBe(artikel.ringkasan);
		expect(meta.gambar).toBe(artikel.gambarUrl);
		expect(meta.gambarBawaan).toBe(false);
		expect(meta.jenis).toBe('article');
	});

	it('kembali ke gambar bawaan bila sampul berupa base64 atau album belum berfoto', () => {
		const artikel = { ...ARTIKEL_AWAL[0]!, gambarUrl: 'data:image/png;base64,AAAA' };
		expect(susunMetaBagikan({ ...halaman('/artikel/x'), artikel }).gambarBawaan).toBe(true);
		const album = ALBUM_AWAL[0]!;
		expect(susunMetaBagikan({ ...halaman('/dokumentasi/x'), album }).gambarBawaan).toBe(true);
	});

	it('melengkapi sampul beralamat relatif dengan asal situs', () => {
		const album = { ...ALBUM_AWAL[0]!, sampulUrl: '/img/logo-512.png' };
		expect(susunMetaBagikan({ ...halaman('/dokumentasi/x'), album }).gambar).toBe(
			`${ASAL}/img/logo-512.png`
		);
	});
});
