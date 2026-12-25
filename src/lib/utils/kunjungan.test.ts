import { describe, expect, it } from 'vitest';
import {
	adalahBot,
	adalahPerangkatHp,
	formatAngkaId,
	geserTanggalWib,
	hitungRingkasanInsight,
	normalisasiJalur,
	originKunjunganSah,
	sumberDariPerujuk,
	tanggalWibIso
} from './kunjungan';

describe('Utilitas analitik pengunjung qiraatisidoarjo.com', () => {
	it('menyaring bot dan user-agent terlalu pendek', () => {
		expect(adalahBot('')).toBe(true);
		expect(adalahBot('curl/8.4.0')).toBe(true);
		expect(adalahBot('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')).toBe(true);
		expect(
			adalahBot(
				'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36'
			)
		).toBe(false);
	});

	it('membedakan perangkat HP dan desktop', () => {
		expect(adalahPerangkatHp('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile')).toBe(true);
		expect(adalahPerangkatHp('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0')).toBe(false);
	});

	it('menormalisasi jalur dan mengabaikan admin, api, serta aset statis', () => {
		expect(normalisasiJalur('/')).toBe('/');
		expect(normalisasiJalur('/profil/?ref=wa#lima-pilar')).toBe('/profil');
		expect(normalisasiJalur('/admin')).toBeNull();
		expect(normalisasiJalur('/admin/pengaturan')).toBeNull();
		expect(normalisasiJalur('/api/kunjungan')).toBeNull();
		expect(normalisasiJalur('/_app/immutable/entry.js')).toBeNull();
		expect(normalisasiJalur('/img/logo-sm.png')).toBeNull();
	});

	it('memetakan sumber perujuk ke label ramah baca', () => {
		expect(sumberDariPerujuk('')).toBe('Langsung');
		expect(sumberDariPerujuk('https://qiraatisidoarjo.com/profil')).toBe('Langsung');
		expect(sumberDariPerujuk('https://qiraati-sidoarjo.qiraati.workers.dev/profil')).toBe('Langsung');
		expect(sumberDariPerujuk('http://localhost:5177/')).toBe('Langsung');
		expect(sumberDariPerujuk('https://www.google.co.id/search?q=qiraati+sidoarjo')).toBe('Google');
		expect(sumberDariPerujuk('https://l.instagram.com/')).toBe('Instagram');
		expect(sumberDariPerujuk('https://wa.me/628123')).toBe('WhatsApp');
		expect(sumberDariPerujuk('https://almanshur.id/artikel')).toBe('Al Manshur');
		expect(sumberDariPerujuk('https://bakafrawi.com')).toBe('Bakafrawi');
	});

	it('memvalidasi origin situs sendiri dan menolak origin asing', () => {
		expect(originKunjunganSah('https://qiraatisidoarjo.com', null, 'https://qiraatisidoarjo.com')).toBe(true);
		expect(originKunjunganSah('https://www.qiraatisidoarjo.com', null, 'https://qiraatisidoarjo.com')).toBe(true);
		expect(originKunjunganSah('http://localhost:5177', null, 'http://localhost:5177')).toBe(true);
		expect(originKunjunganSah('https://situs-asing.example', null, 'https://qiraatisidoarjo.com')).toBe(false);
		expect(originKunjunganSah(null, null, 'https://qiraatisidoarjo.com')).toBe(false);
	});

	it('menghitung tanggal WIB dan ringkasan insight 14 hari / 30 hari dengan akurat', () => {
		// 2026-12-24 20:00 UTC = 2026-12-25 03:00 WIB
		const waktu = new Date('2026-12-24T20:00:00Z');
		expect(tanggalWibIso(waktu)).toBe('2026-12-25');
		expect(geserTanggalWib(waktu, -1)).toBe('2026-12-24');
		expect(formatAngkaId(1250)).toBe('1.250');

		const ringkasan = hitungRingkasanInsight(
			[
				{ tanggal: '2026-12-25', pengunjung_unik: 12, tayangan: 30, perangkat_hp: 9, perangkat_desktop: 3 },
				{ tanggal: '2026-12-23', pengunjung_unik: 8, tayangan: 18, perangkat_hp: 6, perangkat_desktop: 2 },
				{ tanggal: '2026-11-01', pengunjung_unik: 20, tayangan: 40, perangkat_hp: 10, perangkat_desktop: 10 }
			],
			[
				{ tanggal: '2026-12-25', jalur: '/', sumber: 'WhatsApp', tayangan: 18 },
				{ tanggal: '2026-12-25', jalur: '/profil', sumber: 'Langsung', tayangan: 12 },
				{ tanggal: '2026-12-23', jalur: '/profil', sumber: 'Google', tayangan: 18 },
				{ tanggal: '2026-11-01', jalur: '/lama', sumber: 'Bing', tayangan: 40 }
			],
			waktu
		);

		expect(ringkasan.hariIniUnik).toBe(12);
		expect(ringkasan.hariIniTayangan).toBe(30);
		expect(ringkasan.pekanUnik).toBe(20);
		expect(ringkasan.bulanUnik).toBe(20);
		expect(ringkasan.totalUnik).toBe(40);
		expect(ringkasan.totalTayangan).toBe(88);
		expect(ringkasan.persenHp).toBe(75);
		expect(ringkasan.persenDesktop).toBe(25);
		expect(ringkasan.trenHarian).toHaveLength(14);
		expect(ringkasan.trenHarian[13]?.tanggal).toBe('2026-12-25');
		expect(ringkasan.halamanTeratas[0]).toEqual({ jalur: '/profil', tayangan: 30 });
		expect(ringkasan.halamanTeratas.some((h) => h.jalur === '/lama')).toBe(false);
		expect(ringkasan.sumberTeratas[0]).toEqual({ sumber: 'WhatsApp', tayangan: 18 });
	});
});
