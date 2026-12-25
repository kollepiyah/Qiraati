import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HALAMAN_INTI, salinanHalaman, tidakBolehDisimpan } from './simpananLuring';

describe('tidakBolehDisimpan', () => {
	it('panel dan API tidak pernah disimpan', () => {
		for (const jalur of ['/admin', '/admin/', '/admin/apa-saja', '/api', '/api/kunjungan', '/app/__data.json']) {
			expect(tidakBolehDisimpan(jalur), jalur).toBe(true);
		}
	});

	it('aplikasi, web publik, dan alamat yang hanya mirip tetap boleh', () => {
		for (const jalur of ['/', '/app', '/app/quran/5', '/apikasi', '/administrasi', '/img/logo.png']) {
			expect(tidakBolehDisimpan(jalur), jalur).toBe(false);
		}
	});
});

describe('HALAMAN_INTI', () => {
	it('mencakup setiap layar /app, termasuk layar yang ditambahkan kemudian', () => {
		const layar = readdirSync('src/routes/app', { recursive: true, encoding: 'utf-8' })
			.map((berkas) => berkas.replaceAll('\\', '/'))
			.filter((berkas) => berkas.endsWith('+page.svelte'))
			.map((berkas) => `/app/${berkas}`.replace(/\/\+page\.svelte$/, ''));
		expect(layar.length).toBeGreaterThanOrEqual(10);
		for (const rute of layar) {
			const alamatContoh = rute.replace(/\[[^\]]+\]/g, '99');
			const tersedia = salinanHalaman(alamatContoh).some((s) => HALAMAN_INTI.includes(s));
			expect(tersedia, `${rute} belum punya salinan untuk dibuka tanpa internet`).toBe(true);
		}
	});

	it('tidak memuat panel maupun API', () => {
		expect(HALAMAN_INTI.filter(tidakBolehDisimpan)).toEqual([]);
	});
});

describe('salinanHalaman', () => {
	it('halaman mushaf dan artikel mana pun punya kerangka', () => {
		expect(salinanHalaman('/app/quran/57')).toEqual(['/app/quran/57', '/app/quran/1']);
		expect(salinanHalaman('/app/artikel/adab-tilawah')).toEqual([
			'/app/artikel/adab-tilawah',
			'/app/artikel/_'
		]);
	});

	it('layar lain hanya memakai salinannya sendiri, bukan Beranda', () => {
		expect(salinanHalaman('/app/kalender')).toEqual(['/app/kalender']);
		expect(salinanHalaman('/profil')).toEqual(['/profil']);
	});

	it('garis miring di ujung tidak mengubah hasil', () => {
		expect(salinanHalaman('/app/')).toEqual(['/app']);
		expect(salinanHalaman('/')).toEqual(['/']);
		expect(salinanHalaman('/app/quran/1/')).toEqual(['/app/quran/1']);
	});
});
