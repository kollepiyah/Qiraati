import { describe, expect, it } from 'vitest';
import { AGENDA_AWAL } from '#lib/data/konten';
import {
	formatHitungMundur,
	hitungWaktuSholat,
	korcamDariLokasi,
	LOKASI_BAWAAN,
	namaTempatPanjang,
	namaTempatPendek,
	pakaiTitikBaru,
	saringAgendaWilayah,
	waktuBerikutnya
} from './waktuSholat';

describe('utilitas waktu sholat & lokasi korcam', () => {
	it('menghitung 8 waktu sholat Sidoarjo secara berurutan dengan Falakiyah NU & Kemenag', () => {
		const nu = hitungWaktuSholat({
			tanggal: '2026-12-24',
			lat: LOKASI_BAWAAN.lat,
			lon: LOKASI_BAWAAN.lon,
			tz: 7,
			metode: 'nu'
		});
		const kemenag = hitungWaktuSholat({
			tanggal: '2026-12-24',
			lat: LOKASI_BAWAAN.lat,
			lon: LOKASI_BAWAAN.lon,
			tz: 7,
			metode: 'kemenag'
		});

		expect(nu.metode).toBe('nu');
		expect(kemenag.metode).toBe('kemenag');
		expect(nu.menit.imsak).toBe(nu.menit.subuh - 10);
		expect(nu.menit.subuh).toBeLessThan(nu.menit.terbit);
		expect(nu.menit.terbit).toBeLessThan(nu.menit.dhuha);
		expect(nu.menit.dhuha).toBeLessThan(nu.menit.dzuhur);
		expect(nu.menit.dzuhur).toBeLessThan(nu.menit.ashar);
		expect(nu.menit.ashar).toBeLessThan(nu.menit.maghrib);
		expect(nu.menit.maghrib).toBeLessThan(nu.menit.isya);
		// Subuh Desember di Sidoarjo berada di kisaran 03:35 - 04:05 WIB
		expect(nu.menit.subuh).toBeGreaterThanOrEqual(215);
		expect(nu.menit.subuh).toBeLessThanOrEqual(245);
		expect(nu.jam.subuh).toMatch(/^\d{2}:\d{2}$/);
	});

	it('menentukan waktu wajib berikutnya dan format hitung mundur', () => {
		const jadwal = hitungWaktuSholat({
			tanggal: '2026-12-24',
			lat: LOKASI_BAWAAN.lat,
			lon: LOKASI_BAWAAN.lon,
			tz: 7
		});
		const siang = waktuBerikutnya(jadwal, 12 * 60 + 30);
		expect(siang.kunci).toBe('ashar');
		expect(siang.besok).toBe(false);

		const malam = waktuBerikutnya(jadwal, 23 * 60);
		expect(malam.kunci).toBe('subuh');
		expect(malam.besok).toBe(true);

		expect(formatHitungMundur(3432)).toBe('- 00 : 57 : 12');
	});

	it('memformat nama tempat dan menahan lompatan GPS di bawah 2 km pada pembaruan otomatis', () => {
		expect(namaTempatPendek(LOKASI_BAWAAN)).toBe('Kepuhkiriman');
		expect(namaTempatPanjang(LOKASI_BAWAAN)).toBe('Kepuhkiriman, Waru');
		expect(
			namaTempatPanjang({
				...LOKASI_BAWAAN,
				akurasi: 2500
			})
		).toBe('Waru, Sidoarjo');

		const lama = { ...LOKASI_BAWAAN, sumber: 'gps' as const };
		// Geser sangat dekat (< 2 km) ditahan jika otomatis, diterima jika paksa
		expect(pakaiTitikBaru({ lama, baru: { lat: -7.355, lon: 112.73 }, paksa: false })).toBe(false);
		expect(pakaiTitikBaru({ lama, baru: { lat: -7.355, lon: 112.73 }, paksa: true })).toBe(true);
		// Geser jauh (> 2 km) diterima meski otomatis
		expect(pakaiTitikBaru({ lama, baru: { lat: -7.45, lon: 112.717 }, paksa: false })).toBe(true);
	});

	it('memetakan lokasi ke 15 Korcam Sidoarjo (tunggal, gabungan, dan luar Sidoarjo)', () => {
		expect(korcamDariLokasi(LOKASI_BAWAAN)).toBe('Waru');
		expect(
			korcamDariLokasi({ lat: -7.4092, lon: 112.5838, nama: 'Krian', kecamatan: 'Krian', kabupaten: 'Sidoarjo' })
		).toBe('Krian & Balongbendo');
		expect(
			korcamDariLokasi({ lat: -7.4193, lon: 112.5218, nama: 'Balongbendo', kecamatan: 'Balongbendo', kabupaten: 'Sidoarjo' })
		).toBe('Krian & Balongbendo');
		expect(
			korcamDariLokasi({ lat: -7.5393, lon: 112.7031, nama: 'Porong', kecamatan: 'Porong', kabupaten: 'Sidoarjo' })
		).toBe('Krembung & Porong');
		expect(
			korcamDariLokasi({ lat: -7.5515, lon: 112.7524, nama: 'Jabon', kecamatan: 'Jabon', kabupaten: 'Sidoarjo' })
		).toBe('Tanggulangin & Jabon');
		expect(
			korcamDariLokasi({ lat: -7.2575, lon: 112.7521, nama: 'Surabaya', kabupaten: 'Surabaya' })
		).toBeNull();
	});

	it('menyaring agenda sesuai Korcam aktif atau menampilkan semua', () => {
		const waru = saringAgendaWilayah(AGENDA_AWAL, 'Waru', 'wilayah');
		expect(waru.some((a) => a.jenis === 'umum')).toBe(true);
		expect(waru.some((a) => a.jenis === 'korcam' && a.korcam === 'Waru')).toBe(true);
		expect(waru.some((a) => a.jenis === 'korcam' && a.korcam === 'Taman')).toBe(false);

		const luar = saringAgendaWilayah(AGENDA_AWAL, null, 'wilayah');
		expect(luar.every((a) => a.jenis === 'umum')).toBe(true);

		const semua = saringAgendaWilayah(AGENDA_AWAL, 'Waru', 'semua');
		expect(semua.length).toBe(AGENDA_AWAL.length);
	});
});
