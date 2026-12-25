import { describe, expect, it } from 'vitest';
import metaMushaf from '../../../static/data/quran/meta.json';
import {
	angkaArab,
	ayatDariPosisiBaris,
	bersihkanTanda,
	DAFTAR_JENIS_TANDA,
	DAFTAR_QARI,
	hitungDraftKotakKata,
	JENIS_TANDA,
	jumlahTandaLama,
	juzHalaman,
	kelompokSurahPerJuz,
	manzilHariIni,
	qariTerpakai,
	susunDaftarQari,
	susunGarisTanda,
	tambahQariTambahan,
	tandaKoordinat,
	urlAudioAyat,
	type HalamanQuranData,
	type SurahMeta
} from './waqaf';
import {
	adaHurufArab,
	ayatDiTitik,
	bacaRujukan,
	cariArab,
	cariSurah,
	cariTerjemah,
	kotakAyat,
	rapikanKueri,
	siapkanIndeksArab,
	sorotArab,
	sorotLatin,
	type BatasHalaman
} from './cari';

const CONTOH_SURAH: SurahMeta[] = [
	{ no: 1, nama: 'Al-Fatihah', arab: 'الفاتحة', arti: 'Pembukaan', tempat: 'Mekah', ayat: 7, hal: 1, juz: 1 },
	{ no: 2, nama: 'Al-Baqarah', arab: 'البقرة', arti: 'Sapi', tempat: 'Madinah', ayat: 286, hal: 2, juz: 1 },
	{ no: 18, nama: 'Al-Kahf', arab: 'الكهف', arti: 'Gua', tempat: 'Mekah', ayat: 110, hal: 293, juz: 15 },
	{ no: 36, nama: 'Yasin', arab: 'يس', arti: 'Yasin', tempat: 'Mekah', ayat: 83, hal: 440, juz: 22 },
	{ no: 94, nama: 'Asy-Syarh', arab: 'الشرح', arti: 'Kelapangan', tempat: 'Mekah', ayat: 8, hal: 596, juz: 30 }
];

describe('Tanda waqaf metode Ibu Sa\'ad dan utilitas mushaf', () => {
	it('menjaga empat warna sakral tanda waqaf tetap persis sama dengan Ammu', () => {
		expect(DAFTAR_JENIS_TANDA).toHaveLength(4);
		expect(JENIS_TANDA.waqaf.warna).toBe('#EF4444');
		expect(JENIS_TANDA.waqaf.rata).toBe('left');
		expect(JENIS_TANDA.waqaf_ibtida.warna).toBe('#4285F4');
		expect(JENIS_TANDA.waqaf_ibtida.tombol).toBe("Waqaf + Ibtida'");
		expect(JENIS_TANDA.washal.warna).toBe('#84CC16');
		expect(JENIS_TANDA.washal.rata).toBe('right');
		expect(JENIS_TANDA.ibtida.warna).toBe('#EAB308');
		expect(JENIS_TANDA.ibtida.rata).toBe('right');
	});

	it('menormalisasi koordinat persen, membalik x1/x2, dan membuang input tak sah', () => {
		expect(bersihkanTanda({ jenis: 'tidak_ada', x1: 10, x2: 20, y: 30 })).toBeNull();
		expect(bersihkanTanda(null)).toBeNull();

		const normal = bersihkanTanda({ id: 't1', jenis: 'WAQAF', x1: 42, x2: 18, y: 120 });
		expect(normal).toEqual({ id: 't1', jenis: 'waqaf', x1: 18, x2: 42, y: 100 });

		// Lebar terlalu sempit (< 0.8%) otomatis diperlebar minimal 3% di sekitar titik tengah
		const sempit = bersihkanTanda({ jenis: 'washal', x1: 50, x2: 50.2, y: 25 });
		expect(sempit && 'x1' in sempit && sempit.x2 - sempit.x1).toBeGreaterThanOrEqual(2.9);

		// Format lama berbasis nomor kata tetap dikenali dan terhitung oleh jumlahTandaLama
		const campuran = [
			{ jenis: 'waqaf', x1: 10, x2: 25, y: 40 },
			{ jenis: 'ibtida', surah: 2, ayat: 1, kata_awal: 1, kata_akhir: 2 }
		];
		expect(tandaKoordinat(campuran)).toHaveLength(1);
		expect(jumlahTandaLama(campuran)).toBe(1);
	});

	it('menggabungkan Waqaf dan Ibtida\' pada koordinat sama menjadi satu garis belah', () => {
		const daftar = [
			{ id: 'ib-1', jenis: 'ibtida', x1: 20, x2: 38, y: 45 },
			{ id: 'wq-1', jenis: 'waqaf_ibtida', x1: 20.2, x2: 37.8, y: 45.2 },
			{ id: 'ws-1', jenis: 'washal', x1: 60, x2: 75, y: 60 }
		];
		const garis = susunGarisTanda(daftar);
		expect(garis).toHaveLength(2);
		const belah = garis.find((g) => g.belah);
		expect(belah).toBeDefined();
		expect(belah?.belah).toEqual({ kiri: 'waqaf_ibtida', kanan: 'ibtida' });
		expect(belah?.ids).toEqual(['wq-1', 'ib-1']);
	});

	it('menghitung 7 Manzil Fami Bisyauqin untuk ketujuh hari dalam sepekan', () => {
		expect(manzilHariIni(new Date(2026, 11, 25))).toBe(1); // Jumat
		expect(manzilHariIni(new Date(2026, 11, 26))).toBe(2); // Sabtu
		expect(manzilHariIni(new Date(2026, 11, 27))).toBe(3); // Ahad
		expect(manzilHariIni(new Date(2026, 11, 28))).toBe(4); // Senin
		expect(manzilHariIni(new Date(2026, 11, 29))).toBe(5); // Selasa
		expect(manzilHariIni(new Date(2026, 11, 30))).toBe(6); // Rabu
		expect(manzilHariIni(new Date(2026, 11, 31))).toBe(7); // Kamis
	});

	it('mengubah angka Latin ke Arab-Indik dan mengelompokkan surah per Juz', () => {
		expect(angkaArab(0)).toBe('٠');
		expect(angkaArab(7)).toBe('٧');
		expect(angkaArab(255)).toBe('٢٥٥');
		expect(angkaArab(604)).toBe('٦٠٤');

		const kelompok = kelompokSurahPerJuz(CONTOH_SURAH);
		expect(kelompok.map((g) => g.juz)).toEqual([1, 15, 22, 30]);
		expect(kelompok[0]?.surah).toHaveLength(2);
	});

	it('memvalidasi folder qari tambahan dan menyusun URL audio', () => {
		const tambah = tambahQariTambahan([], {
			id: 'Abdul_Basit_Murattal_192kbps',
			nama: 'Abdul Basith'
		});
		expect(tambah.galat).toBeUndefined();
		const daftar = susunDaftarQari([...DAFTAR_QARI, ...tambah.daftar!]);
		expect(daftar.length).toBe(DAFTAR_QARI.length + 1);
		expect(urlAudioAyat(2, 255, 'Abdul_Basit_Murattal_192kbps', daftar)).toBe(
			'https://everyayah.com/data/Abdul_Basit_Murattal_192kbps/002255.mp3'
		);

		const buruk = tambahQariTambahan([], { id: '../hack', nama: 'Salah' });
		expect(buruk.galat).toBeDefined();
	});

	it('mengikuti urutan cabang dan menyembunyikan qari yang dinonaktifkan', () => {
		const [afasy, husary, sudais] = DAFTAR_QARI;
		const daftar = susunDaftarQari([
			{ ...husary, aktif: true },
			{ ...afasy, aktif: false },
			{ ...sudais, aktif: true },
			{ ...husary, aktif: true },
			{ id: '../hack', nama: 'Salah', aktif: true }
		]);
		expect(daftar.map((q) => q.id)).toEqual([husary!.id, sudais!.id]);
		expect(qariTerpakai(daftar, sudais!.id)).toBe(sudais!.id);
		// Qari pilihan guru yang sudah dinonaktifkan diganti qari teratas, juga untuk suaranya
		expect(qariTerpakai(daftar, afasy!.id)).toBe(husary!.id);
		expect(urlAudioAyat(1, 1, afasy!.id, daftar)).toContain(`/${husary!.id}/`);
	});

	it('memakai daftar bawaan selama cabang belum menyusun apa pun', () => {
		expect(susunDaftarQari([])).toEqual(DAFTAR_QARI);
		expect(susunDaftarQari([{ ...DAFTAR_QARI[0], aktif: false }])).toEqual(DAFTAR_QARI);
	});

	it('memperkirakan ayat dari posisi sentuhan baris secara RTL', () => {
		const contohHalaman: HalamanQuranData = {
			p: 3,
			j: 1,
			l: [
				{
					t: 'a',
					n: 1,
					w: [
						[2, 6, 1, 'كلمة'],
						[2, 7, 1, 'أخرى']
					]
				}
			]
		};
		expect(ayatDariPosisiBaris(contohHalaman, 4, 90)?.key).toBe('2:6');
		expect(ayatDariPosisiBaris(contohHalaman, 4, 10)?.key).toBe('2:7');
	});

	it('menghitung posisi garis waqaf presisi di bawah kotak kata (rumus Ammu)', () => {
		const baris: Array<[number, number, number, number]> = [
			[70, 12, 88, 18.5],
			[52, 12.2, 68.5, 18.8],
			[34, 12, 50, 18.4]
		];

		// Satu kata: y = 18.5 - 1.05 = 17.45
		expect(hitungDraftKotakKata(baris, 0, 0)).toEqual({ x1: 70, x2: 88, y: 17.45 });

		// Rentang kata maju & terbalik menghasilkan hasil identik
		expect(hitungDraftKotakKata(baris, 0, 2)).toEqual({ x1: 34, x2: 88, y: 17.75 });
		expect(hitungDraftKotakKata(baris, 2, 0)).toEqual({ x1: 34, x2: 88, y: 17.75 });

		// Geser Naik (-0.4) dan Turun (+0.4)
		expect(hitungDraftKotakKata(baris, 1, 1, -0.4)).toEqual({ x1: 52, x2: 68.5, y: 17.35 });
		expect(hitungDraftKotakKata(baris, 1, 1, 0.4)).toEqual({ x1: 52, x2: 68.5, y: 18.15 });

		// Batas clamp 0..100 & input tidak valid
		expect(hitungDraftKotakKata([[10, 0, 20, 0.5]], 0, 0, -5)).toEqual({ x1: 10, x2: 20, y: 0 });
		expect(hitungDraftKotakKata([[10, 95, 20, 99.8]], 0, 0, 10)).toEqual({ x1: 10, x2: 20, y: 100 });
		expect(hitungDraftKotakKata([], 0, 0)).toBeNull();
		expect(hitungDraftKotakKata(undefined, 0, 0)).toBeNull();
		expect(hitungDraftKotakKata(baris, 9, 10)).toBeNull();
	});
});

describe('Pencarian Al-Qur\'an (Latin, Arab tanpa harakat, rujukan, dan batas ayat)', () => {
	it('merapikan kueri angka Arab-Indik dan mengenali huruf Arab', () => {
		expect(rapikanKueri('٢:٢٥٥')).toBe('2:255');
		expect(adaHurufArab('العسر')).toBe(true);
		expect(adaHurufArab('Al-Kahfi')).toBe(false);
	});

	it('mencari surah dengan ejaan Indonesia longgar, nomor, maupun huruf Arab', () => {
		expect(cariSurah(CONTOH_SURAH, 'Al Kahfi')[0]?.no).toBe(18);
		expect(cariSurah(CONTOH_SURAH, 'Yaasiin')[0]?.no).toBe(36);
		expect(cariSurah(CONTOH_SURAH, 'alam nasyrah')[0]?.no).toBe(94);
		expect(cariSurah(CONTOH_SURAH, '2')[0]?.no).toBe(2);
		expect(cariSurah(CONTOH_SURAH, 'البقرة')[0]?.no).toBe(2);
	});

	it('membaca rujukan ayat dan menandai bila nomor ayat melebihi jumlah ayat surah', () => {
		expect(bacaRujukan('2:255', CONTOH_SURAH)).toEqual({ surah: 2, ayat: 255 });
		expect(bacaRujukan('baqarah 255', CONTOH_SURAH)).toEqual({ surah: 2, ayat: 255 });
		expect(bacaRujukan('Ayat Kursi', CONTOH_SURAH)).toEqual({ surah: 2, ayat: 255 });
		expect(bacaRujukan('1:99', CONTOH_SURAH)).toEqual({ surah: 1, ayat: 99, lebih: true });
	});

	it('mencari dan menyorot teks Arab tanpa harakat serta terjemahan Latin', () => {
		const indeks = siapkanIndeksArab([
			[94, 5, 596, 30, 'فَاِنَّ مَعَ الْعُسْرِ يُسْرًا'],
			[1, 2, 1, 1, 'اَلْحَمْدُ لِلّٰهِ رَبِّ الْعٰلَمِيْنَ']
		]);
		const hasilArab = cariArab(indeks, 'العسر يسرا');
		expect(hasilArab).toHaveLength(1);
		expect(hasilArab[0]?.surah).toBe(94);

		const potonganArab = sorotArab('فَاِنَّ مَعَ الْعُسْرِ يُسْرًا', 'العسر');
		expect(potonganArab.some((p) => p.sorot)).toBe(true);

		const barisTr: Array<[number, number, number, string]> = [
			[94, 5, 596, 'Maka sesungguhnya beserta kesulitan ada kemudahan.']
		];
		expect(cariTerjemah(barisTr, 'kesulitan')).toHaveLength(1);
		const potonganLatin = sorotLatin(barisTr[0]![3], 'kesulitan');
		expect(potonganLatin.some((p) => p.sorot && p.teks === 'kesulitan')).toBe(true);
	});

	it('memetakan titik sentuhan dan kotak sorotan dari data batas ayat', () => {
		const batas: BatasHalaman = {
			y: [
				[10, 20],
				[22, 32]
			],
			a: {
				'1:1': [[0, 30, 80]],
				'1:2': [[1, 10, 90]]
			}
		};
		expect(ayatDiTitik(batas, 50, 15)?.key).toBe('1:1');
		expect(ayatDiTitik(batas, 50, 25)?.key).toBe('1:2');
		expect(ayatDiTitik(batas, 5, 15)).toBeNull();
		expect(kotakAyat(batas, '1:1')).toEqual([{ x: 30, y: 10, w: 50, h: 10 }]);
	});
});

describe('Juz dari nomor halaman mushaf', () => {
	it('mengikuti indeks mushaf, termasuk tepat di batas juz', () => {
		const juz = [1, 21, 22, 300, 581, 582, 604].map((p) => juzHalaman(metaMushaf, p));
		expect(juz).toEqual([1, 1, 2, 15, 29, 30, 30]);
	});

	it('kosong bila indeksnya belum dimuat, bukan menebak Juz 1', () => {
		expect(juzHalaman({ p2j: {} }, 300)).toBeNull();
	});
});
