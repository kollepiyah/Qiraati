import { describe, expect, it } from 'vitest';
import {
	aksiRiwayat,
	bukaLapisan,
	ikutiRiwayat,
	kedalamanTercatat,
	tutupLapisan,
	TUMPUKAN_KOSONG,
	type TumpukanLapisan
} from './langkahKembali';

const LEMBAR = 1;
const FORMULIR = 2;
const PENGGANTI = 3;

/** Lapisan terbuka yang semuanya sudah tercatat di riwayat. */
function tercatat(...lapisan: number[]): TumpukanLapisan {
	return { lapisan, terikat: lapisan.length };
}

describe('kedalamanTercatat', () => {
	it('membaca jumlah langkah dari keadaan riwayat', () => {
		expect(kedalamanTercatat({ lapisan: 2 })).toBe(2);
	});

	it('menganggap 0 bila kosong atau berisi sesuatu yang asing', () => {
		for (const isi of [undefined, null, {}, { lapisan: '2' }, { lapisan: -1 }, { lapisan: 1.5 }, { lapisan: NaN }]) {
			expect(kedalamanTercatat(isi)).toBe(0);
		}
	});
});

describe('membuka dan menutup lapisan', () => {
	it('lapisan baru meminta satu langkah riwayat, lalu diam sesudah tercatat', () => {
		const t = bukaLapisan(TUMPUKAN_KOSONG, LEMBAR);
		expect(aksiRiwayat(t, 0)).toEqual({ jenis: 'catat', kedalaman: 1 });
		const sesudah = ikutiRiwayat(t, 1);
		expect(sesudah).toEqual({ tumpukan: tercatat(LEMBAR), ditutup: [] });
		expect(aksiRiwayat(sesudah.tumpukan, 1)).toEqual({ jenis: 'diam' });
	});

	it('dua lapisan yang terbuka bersamaan dicatat satu per satu', () => {
		const t = bukaLapisan(bukaLapisan(TUMPUKAN_KOSONG, LEMBAR), FORMULIR);
		expect(aksiRiwayat(t, 0)).toEqual({ jenis: 'catat', kedalaman: 1 });
		expect(aksiRiwayat(t, 1)).toEqual({ jenis: 'catat', kedalaman: 2 });
		expect(aksiRiwayat(t, 2)).toEqual({ jenis: 'diam' });
	});

	it('lapisan yang sama tidak tercatat dua kali', () => {
		expect(bukaLapisan(tercatat(LEMBAR), LEMBAR)).toEqual(tercatat(LEMBAR));
	});

	it('ditutup lewat tombol di layar: langkahnya dibuang dari riwayat', () => {
		const t = tutupLapisan(tercatat(LEMBAR), LEMBAR);
		expect(t).toEqual(TUMPUKAN_KOSONG);
		expect(aksiRiwayat(t, 1)).toEqual({ jenis: 'mundur', langkah: 1 });
		expect(ikutiRiwayat(t, 0).ditutup).toEqual([]);
	});

	it('dua lapisan yang ditutup sekaligus dibuang sekaligus', () => {
		const t = tutupLapisan(tutupLapisan(tercatat(LEMBAR, FORMULIR), FORMULIR), LEMBAR);
		expect(aksiRiwayat(t, 2)).toEqual({ jenis: 'mundur', langkah: 2 });
	});

	it('menutup lapisan yang tidak dikenal tidak mengubah apa pun', () => {
		expect(tutupLapisan(tercatat(LEMBAR), FORMULIR)).toEqual(tercatat(LEMBAR));
	});
});

describe('tombol Kembali', () => {
	it('menutup hanya lapisan teratas', () => {
		expect(ikutiRiwayat(tercatat(LEMBAR, FORMULIR), 1)).toEqual({
			tumpukan: { lapisan: [LEMBAR, FORMULIR], terikat: 1 },
			ditutup: [FORMULIR]
		});
	});

	it('ditekan dua kali sangat cepat: ditutup dari atas ke bawah', () => {
		expect(ikutiRiwayat(tercatat(LEMBAR, FORMULIR), 0).ditutup).toEqual([FORMULIR, LEMBAR]);
	});

	it('lapisan yang menolak ditutup mendapat langkah baru, jadi Kembali berikutnya tetap tertahan', () => {
		const { tumpukan } = ikutiRiwayat(tercatat(FORMULIR), 0);
		expect(aksiRiwayat(tumpukan, 0)).toEqual({ jenis: 'catat', kedalaman: 1 });
	});

	it('tidak menutup lapisan yang belum sempat tercatat', () => {
		expect(ikutiRiwayat(bukaLapisan(TUMPUKAN_KOSONG, LEMBAR), 0).ditutup).toEqual([]);
	});
});

describe('lembar yang digantikan lembar lain', () => {
	it('memakai langkah yang sudah ada, tanpa menambah atau membuang riwayat', () => {
		const t = bukaLapisan(tutupLapisan(tercatat(LEMBAR), LEMBAR), PENGGANTI);
		expect(aksiRiwayat(t, 1)).toEqual({ jenis: 'diam' });
		const diikat = ikutiRiwayat(t, 1).tumpukan;
		expect(ikutiRiwayat(diikat, 0).ditutup).toEqual([PENGGANTI]);
	});

	it('lapisan bawah yang ditutup duluan tidak ikut menutup lapisan di atasnya', () => {
		const t = tutupLapisan(tercatat(LEMBAR, FORMULIR), LEMBAR);
		expect(aksiRiwayat(t, 2)).toEqual({ jenis: 'mundur', langkah: 1 });
		expect(ikutiRiwayat(t, 1)).toEqual({ tumpukan: tercatat(FORMULIR), ditutup: [] });
	});
});

describe('langkah yang tidak ada lapisannya', () => {
	it('dibuang saat pengguna menekan Maju, memuat ulang, atau kembali dari halaman lain', () => {
		expect(ikutiRiwayat(TUMPUKAN_KOSONG, 1)).toEqual({ tumpukan: TUMPUKAN_KOSONG, ditutup: [] });
		expect(aksiRiwayat(TUMPUKAN_KOSONG, 1)).toEqual({ jenis: 'mundur', langkah: 1 });
	});
});
