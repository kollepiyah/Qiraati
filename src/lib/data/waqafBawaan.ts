// Data bawaan tanda waqaf cabang (koordinat persen saja, tanpa mengetik teks Al-Qur'an),
// daftar 5 qari resmi Ammu, dan contoh akun pengurus cabang untuk pratinjau lokal.

export type JenisWaqaf = 'waqaf' | 'waqaf_ibtida' | 'washal' | 'ibtida';

export interface TandaWaqaf {
	id: string;
	jenis: JenisWaqaf;
	x1: number;
	x2: number;
	y: number;
}

export type PetaWaqaf = Record<string, TandaWaqaf[]>;

export interface InfoJenisWaqaf {
	key: JenisWaqaf;
	label: string;
	tombol: string;
	warna: string;
	rata: 'left' | 'right';
	ket: string;
}

export interface RiwayatWaqafItem {
	id: string;
	halaman: number;
	oleh: string;
	waktu: string;
	ringkas: string;
	catatan: string;
	snapshot: TandaWaqaf[];
	aktif: boolean;
}

export interface QariItem {
	id: string;
	nama: string;
	aktif: boolean;
	bawaan?: boolean;
}

export type PeranPengurus =
	| 'Amanah Tashih'
	| 'Amanah Buku'
	| 'Amanah Metodologi'
	| 'Amanah Sekretaris'
	| 'Operator Cabang';

export interface AkunPengurusItem {
	id: string;
	nama: string;
	username?: string;
	surel: string;
	peran: PeranPengurus;
	status: 'aktif' | 'nonaktif' | 'menunggu';
	akunSaya?: boolean;
}

// Kunci penyimpanan lokal bersama antara aplikasi guru (/app) dan panel admin (/admin)
export const KUNCI_WAQAF_TERBIT = 'qiraati_sidoarjo_waqaf_v1';
export const KUNCI_WAQAF_RIWAYAT = 'qiraati_sidoarjo_waqaf_riwayat_v1';
export const KUNCI_QARI = 'qiraati_sidoarjo_qari_v1';
export const KUNCI_PENGURUS = 'qiraati_sidoarjo_pengurus_v1';

// Alamat gambar mushaf 15 baris resmi yang sama persis dengan Ammu (versi 3)
export const URL_GAMBAR_MUSHAF_BASIS = 'https://ammu.almanshur.id/data/quran/pages';
export const VERSI_GAMBAR_MUSHAF = 3;

// Empat warna sakral metode Ibu Sa'ad, wajib identik dengan Ammu
export const JENIS_TANDA_WAQAF: Record<JenisWaqaf, InfoJenisWaqaf> = {
	waqaf: {
		key: 'waqaf',
		label: 'Waqaf',
		tombol: 'Waqaf',
		warna: '#EF4444',
		rata: 'left',
		ket: 'Waqaf asli yang ada di teks mushaf'
	},
	waqaf_ibtida: {
		key: 'waqaf_ibtida',
		label: 'Waqaf',
		tombol: "Waqaf + Ibtida'",
		warna: '#4285F4',
		rata: 'left',
		ket: "Waqaf yang diulang dengan Ibtida'"
	},
	washal: {
		key: 'washal',
		label: 'Washal',
		tombol: 'Washal',
		warna: '#84CC16',
		rata: 'right',
		ket: 'Terus, bacaan disambung'
	},
	ibtida: {
		key: 'ibtida',
		label: "Ibtida'",
		tombol: "Ibtida'",
		warna: '#EAB308',
		rata: 'right',
		ket: 'Titik mulai mengulang'
	}
};

export const DAFTAR_JENIS_WAQAF: InfoJenisWaqaf[] = [
	JENIS_TANDA_WAQAF.waqaf,
	JENIS_TANDA_WAQAF.waqaf_ibtida,
	JENIS_TANDA_WAQAF.washal,
	JENIS_TANDA_WAQAF.ibtida
];

// Batas halaman awal untuk 30 Juz mushaf 15 baris standar 604 halaman (sumber: meta Ammu)
export const BATAS_HALAMAN_JUZ: ReadonlyArray<{ juz: number; hal: number }> = [
	{ juz: 1, hal: 1 },
	{ juz: 2, hal: 22 },
	{ juz: 3, hal: 42 },
	{ juz: 4, hal: 62 },
	{ juz: 5, hal: 82 },
	{ juz: 6, hal: 102 },
	{ juz: 7, hal: 121 },
	{ juz: 8, hal: 142 },
	{ juz: 9, hal: 162 },
	{ juz: 10, hal: 182 },
	{ juz: 11, hal: 201 },
	{ juz: 12, hal: 222 },
	{ juz: 13, hal: 242 },
	{ juz: 14, hal: 262 },
	{ juz: 15, hal: 282 },
	{ juz: 16, hal: 302 },
	{ juz: 17, hal: 322 },
	{ juz: 18, hal: 342 },
	{ juz: 19, hal: 362 },
	{ juz: 20, hal: 382 },
	{ juz: 21, hal: 402 },
	{ juz: 22, hal: 422 },
	{ juz: 23, hal: 442 },
	{ juz: 24, hal: 462 },
	{ juz: 25, hal: 482 },
	{ juz: 26, hal: 502 },
	{ juz: 27, hal: 522 },
	{ juz: 28, hal: 542 },
	{ juz: 29, hal: 562 },
	{ juz: 30, hal: 582 }
];

// Daftar halaman pilihan cepat pada pemilih editor (label surah tanpa teks Al-Qur'an)
export const HALAMAN_PILIHAN_CEPAT: ReadonlyArray<{ halaman: number; label: string }> = [
	{ halaman: 1, label: 'Al-Fatihah' },
	{ halaman: 2, label: 'Al-Baqarah (awal)' },
	{ halaman: 24, label: 'Al-Baqarah (contoh lengkap)' },
	{ halaman: 604, label: 'Al-Ikhlas, Al-Falaq, An-Nas' }
];

// Contoh tanda waqaf awal cabang: koordinat persen x1, x2, y saja (tanpa teks Al-Qur'an).
// Halaman 24 memakai salinan koordinat resmi dari Ammu (termasuk 1 pasangan garis belah).
export const WAQAF_BAWAAN: PetaWaqaf = {
	'1': [
		{ id: 'w-1-1', jenis: 'waqaf', x1: 22.5, x2: 39.2, y: 46.2 },
		{ id: 'w-1-2', jenis: 'washal', x1: 58.0, x2: 75.5, y: 63.4 }
	],
	'2': [
		{ id: 'w-2-1', jenis: 'waqaf', x1: 30.4, x2: 47.8, y: 39.5 },
		{ id: 'w-2-2', jenis: 'waqaf_ibtida', x1: 42.0, x2: 56.5, y: 55.2 },
		{ id: 'w-2-3', jenis: 'ibtida', x1: 60.2, x2: 76.4, y: 55.2 }
	],
	'24': [
		{ id: 'waqaf_ibtida-66-19.08', jenis: 'waqaf_ibtida', x1: 66, x2: 79.39, y: 19.08 },
		{ id: 'ibtida-86.92-19.08', jenis: 'ibtida', x1: 86.92, x2: 98.48, y: 19.08 },
		{ id: 'washal-1.67-19.08', jenis: 'washal', x1: 1.67, x2: 20.18, y: 19.08 },
		{ id: 'washal-89.67-25.71', jenis: 'washal', x1: 89.67, x2: 98.49, y: 25.71 },
		{ id: 'waqaf_ibtida-43.33-25.71', jenis: 'waqaf_ibtida', x1: 43.33, x2: 50.79, y: 25.71 },
		{ id: 'ibtida-43.33-25.71', jenis: 'ibtida', x1: 43.33, x2: 50.79, y: 25.71 },
		{ id: 'waqaf_ibtida-48.17-58.89', jenis: 'waqaf_ibtida', x1: 48.17, x2: 68.61, y: 58.89 },
		{ id: 'waqaf_ibtida-32.08-65.52', jenis: 'waqaf_ibtida', x1: 32.08, x2: 50.85, y: 65.52 },
		{ id: 'ibtida-51.69-65.52', jenis: 'ibtida', x1: 51.69, x2: 63.84, y: 65.52 },
		{ id: 'waqaf_ibtida-39.67-72.16', jenis: 'waqaf_ibtida', x1: 39.67, x2: 50.27, y: 72.16 },
		{ id: 'ibtida-51.11-72.16', jenis: 'ibtida', x1: 51.11, x2: 66.88, y: 72.16 },
		{ id: 'waqaf_ibtida-44.33-85.43', jenis: 'waqaf_ibtida', x1: 44.33, x2: 58.48, y: 85.43 },
		{ id: 'ibtida-72.33-85.43', jenis: 'ibtida', x1: 72.33, x2: 83.29, y: 85.43 },
		{ id: 'washal-80.75-92.06', jenis: 'washal', x1: 80.75, x2: 98.49, y: 92.06 },
		{ id: 'washal-1.69-85.43', jenis: 'washal', x1: 1.69, x2: 12.77, y: 85.43 }
	],
	'604': [
		{ id: 'w-604-1', jenis: 'waqaf', x1: 18.4, x2: 36.8, y: 26.5 },
		{ id: 'w-604-2', jenis: 'washal', x1: 54.0, x2: 72.6, y: 78.2 }
	]
};

export const RIWAYAT_WAQAF_BAWAAN: RiwayatWaqafItem[] = [
	{
		id: 'rev-3',
		halaman: 24,
		oleh: 'Amanah Tashih Cabang',
		waktu: '22 Des 2026, 19.40 WIB',
		ringkas: '2 ditambah di bagian bawah halaman',
		catatan: 'Penyesuaian setelah tashih rutin cabang.',
		snapshot: structuredClone(WAQAF_BAWAAN['24'] ?? []),
		aktif: true
	},
	{
		id: 'rev-2',
		halaman: 24,
		oleh: 'Amanah Sekretaris Cabang',
		waktu: '18 Des 2026, 14.15 WIB',
		ringkas: 'Salinan awal 13 tanda dari Ammu',
		catatan: 'Salinan awal untuk pemeriksaan cabang.',
		snapshot: structuredClone((WAQAF_BAWAAN['24'] ?? []).slice(0, 13)),
		aktif: false
	},
	{
		id: 'rev-1',
		halaman: 24,
		oleh: 'Amanah Tashih Cabang',
		waktu: '10 Des 2026, 09.00 WIB',
		ringkas: 'Belum ada tanda (keadaan awal)',
		catatan: 'Keadaan awal sebelum pemasangan tanda.',
		snapshot: [],
		aktif: false
	}
];

// Daftar 5 qari resmi bawaan Ammu (folder sumber EveryAyah)
export const QARI_BAWAAN: QariItem[] = [
	{ id: 'Alafasy_128kbps', nama: 'Misyari Rasyid Al-Afasy', aktif: true, bawaan: true },
	{ id: 'Husary_128kbps', nama: 'Mahmud Khalil Al-Husary', aktif: true, bawaan: true },
	{ id: 'Abdurrahmaan_As-Sudais_192kbps', nama: 'Abdurrahman As-Sudais', aktif: true, bawaan: true },
	{ id: 'Ayman_Sowaid_64kbps', nama: 'Ayman Suwaid', aktif: true, bawaan: true },
	{ id: 'Hudhaify_128kbps', nama: 'Ali Al-Hudzaifi', aktif: true, bawaan: true }
];

// Daftar awal akun Empat Amanah Koordinator Cabang Sidoarjo untuk pratinjau pengelolaan
export const PENGURUS_BAWAAN: AkunPengurusItem[] = [
	{
		id: 'adm-1',
		nama: 'Ustadzah Hj. Siti Rufaidah',
		username: 'tashih',
		surel: 'tashih@iqiraati.local',
		peran: 'Amanah Tashih',
		status: 'aktif',
		akunSaya: true
	},
	{
		id: 'adm-2',
		nama: 'Ustadzah Hj. Hanif Mufidah',
		username: 'buku',
		surel: 'buku@iqiraati.local',
		peran: 'Amanah Buku',
		status: 'aktif',
		akunSaya: false
	},
	{
		id: 'adm-3',
		nama: "Ustadzah Hj. Mas'adah",
		username: 'metodologi',
		surel: 'metodologi@iqiraati.local',
		peran: 'Amanah Metodologi',
		status: 'aktif',
		akunSaya: false
	},
	{
		id: 'adm-4',
		nama: 'Ustadz Anas Bachtiar',
		username: 'sekretariat',
		surel: 'sekretariat@iqiraati.local',
		peran: 'Amanah Sekretaris',
		status: 'aktif',
		akunSaya: false
	}
];
