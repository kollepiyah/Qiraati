import { describe, expect, it } from 'vitest';
import type { FotoAlbum } from '#lib/data/konten';
import { ALAMAT_TAYANG, alamatSitus } from './alamat';
import { fotoTampil, labelJumlahFoto, sampulAlbum } from './album';
import { slugUnik } from './artikel';

const bingkai = (id: string, url: string): FotoAlbum => ({
	id,
	url,
	warnaContoh: 'tembaga',
	rasio: '16-10',
	keterangan: ''
});

describe('Album dokumentasi', () => {
	it('hanya menghitung bingkai yang sudah berisi foto', () => {
		const album = { foto: [bingkai('a', ''), bingkai('b', '/img/b.webp'), bingkai('c', '  ')] };
		expect(fotoTampil(album).map((f) => f.id)).toEqual(['b']);
		expect(labelJumlahFoto(album)).toBe('1 foto');
		expect(labelJumlahFoto({ foto: [bingkai('a', '')] })).toBe('Belum ada foto');
	});

	it('memilih sampul Amanah, lalu foto pertama yang ada', () => {
		const foto = [bingkai('a', ''), bingkai('b', '/img/b.webp')];
		expect(sampulAlbum({ sampulUrl: '/img/s.webp', foto })).toBe('/img/s.webp');
		expect(sampulAlbum({ sampulUrl: '', foto })).toBe('/img/b.webp');
		expect(sampulAlbum({ sampulUrl: '', foto: [] })).toBe('');
	});

	it('tidak pernah memakai slug yang sudah dipakai album lain', () => {
		expect(slugUnik('MMQ Waru', [], 'album')).toBe('mmq-waru');
		expect(slugUnik('MMQ Waru', ['mmq-waru', 'mmq-waru-2'], 'album')).toBe('mmq-waru-3');
		expect(slugUnik('!!!', [], 'album')).toMatch(/^album-\d+$/);
	});
});

describe('Alamat situs', () => {
	it('memakai domain isian Amanah, atau alamat tayang bila belum ada', () => {
		expect(alamatSitus('')).toBe(ALAMAT_TAYANG);
		expect(alamatSitus(undefined)).toBe(ALAMAT_TAYANG);
		expect(alamatSitus(' https://qiraati.example/ ')).toBe('qiraati.example');
	});
});
