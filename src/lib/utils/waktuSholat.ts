// Jadwal sholat satu sumber kebenaran (fungsi murni tanpa pustaka luar, sama dengan Ammu)
// serta pemetaan lokasi pengguna ke 15 Korcam Qiraati Cabang Sidoarjo untuk kalender.
// Khusus jadwal sholat informatif: tanpa notifikasi adzan.

import type { AgendaItem } from '#lib/data/konten';
import { hitungHijriah } from '#lib/utils/tanggal';

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;
const sin = (d: number) => Math.sin(d * D2R);
const cos = (d: number) => Math.cos(d * D2R);
const tan = (d: number) => Math.tan(d * D2R);
const asin = (x: number) => Math.asin(x) * R2D;
const acos = (x: number) => Math.acos(Math.max(-1, Math.min(1, x))) * R2D;
const atan2 = (y: number, x: number) => Math.atan2(y, x) * R2D;
const acot = (x: number) => Math.atan(1 / x) * R2D;
const putar = (a: number, b: number) => a - b * Math.floor(a / b);

export type MetodeSholatKey = 'nu' | 'kemenag' | 'ummulqura';
export type SumberLokasi = 'bawaan' | 'gps' | 'kota';

export type KunciWaktuSholat =
	| 'imsak'
	| 'subuh'
	| 'terbit'
	| 'dhuha'
	| 'dzuhur'
	| 'ashar'
	| 'maghrib'
	| 'isya';

export type KunciWaktuWajib = 'subuh' | 'dzuhur' | 'ashar' | 'maghrib' | 'isya';

export interface LokasiSholat {
	lat: number;
	lon: number;
	nama: string;
	desa?: string;
	kecamatan?: string;
	kabupaten?: string;
	akurasi?: number | null;
	sumber?: SumberLokasi;
	diperbarui?: string;
}

export interface KotaManual {
	nama: string;
	lat: number;
	lon: number;
	desa?: string;
	kecamatan?: string;
	kabupaten?: string;
}

export interface SpesifikasiMetode {
	kunci: MetodeSholatKey;
	label: string;
	keterangan: string;
	subuh: number;
	isya?: number;
	isyaMenit?: number;
	terbit: number;
	dhuha: number;
	imsakMenit: number;
	ihtiyath: Record<Exclude<KunciWaktuSholat, 'imsak'>, number>;
	ramadhanMaghrib?: number;
	bulat: 'atas' | 'ihtiyath' | 'terdekat';
	bulatTerbit?: 'atas' | 'ihtiyath' | 'terdekat';
}

export interface HasilJadwalSholat {
	metode: MetodeSholatKey;
	menit: Record<KunciWaktuSholat, number>;
	jam: Record<KunciWaktuSholat, string>;
}

export interface WaktuBerikutnyaInfo {
	kunci: KunciWaktuWajib;
	menit: number;
	sisa: number;
	besok: boolean;
}

/** Titik bawaan cabang (Kepuhkiriman, Waru, Sidoarjo) dipakai bila lokasi HP belum aktif. */
export const LOKASI_BAWAAN: Readonly<LokasiSholat> = Object.freeze({
	lat: -7.352,
	lon: 112.729,
	nama: 'Kepuhkiriman, Waru',
	desa: 'Kepuhkiriman',
	kecamatan: 'Waru',
	kabupaten: 'Sidoarjo',
	sumber: 'bawaan' as const,
	diperbarui: ''
});

/** Pilihan manual: 18 kecamatan Sidoarjo (15 Korcam) diikuti kota utama sekitar. */
export const DAFTAR_KOTA: readonly KotaManual[] = Object.freeze([
	{ nama: 'Waru, Sidoarjo', lat: -7.352, lon: 112.729, desa: 'Kepuhkiriman', kecamatan: 'Waru', kabupaten: 'Sidoarjo' },
	{ nama: 'Gedangan, Sidoarjo', lat: -7.3894, lon: 112.7269, kecamatan: 'Gedangan', kabupaten: 'Sidoarjo' },
	{ nama: 'Buduran, Sidoarjo', lat: -7.4235, lon: 112.7242, kecamatan: 'Buduran', kabupaten: 'Sidoarjo' },
	{ nama: 'Sidoarjo (Kota)', lat: -7.4478, lon: 112.7183, kecamatan: 'Sidoarjo', kabupaten: 'Sidoarjo' },
	{ nama: 'Candi, Sidoarjo', lat: -7.4792, lon: 112.7155, kecamatan: 'Candi', kabupaten: 'Sidoarjo' },
	{ nama: 'Taman, Sidoarjo', lat: -7.3547, lon: 112.6952, kecamatan: 'Taman', kabupaten: 'Sidoarjo' },
	{ nama: 'Sukodono, Sidoarjo', lat: -7.3941, lon: 112.6716, kecamatan: 'Sukodono', kabupaten: 'Sidoarjo' },
	{ nama: 'Krian, Sidoarjo', lat: -7.4092, lon: 112.5838, kecamatan: 'Krian', kabupaten: 'Sidoarjo' },
	{ nama: 'Balongbendo, Sidoarjo', lat: -7.4193, lon: 112.5218, kecamatan: 'Balongbendo', kabupaten: 'Sidoarjo' },
	{ nama: 'Prambon, Sidoarjo', lat: -7.4694, lon: 112.5625, kecamatan: 'Prambon', kabupaten: 'Sidoarjo' },
	{ nama: 'Tulangan, Sidoarjo', lat: -7.4757, lon: 112.6462, kecamatan: 'Tulangan', kabupaten: 'Sidoarjo' },
	{ nama: 'Wonoayu, Sidoarjo', lat: -7.4281, lon: 112.6458, kecamatan: 'Wonoayu', kabupaten: 'Sidoarjo' },
	{ nama: 'Krembung, Sidoarjo', lat: -7.5152, lon: 112.6258, kecamatan: 'Krembung', kabupaten: 'Sidoarjo' },
	{ nama: 'Porong, Sidoarjo', lat: -7.5393, lon: 112.7031, kecamatan: 'Porong', kabupaten: 'Sidoarjo' },
	{ nama: 'Tanggulangin, Sidoarjo', lat: -7.5036, lon: 112.7048, kecamatan: 'Tanggulangin', kabupaten: 'Sidoarjo' },
	{ nama: 'Jabon, Sidoarjo', lat: -7.5515, lon: 112.7524, kecamatan: 'Jabon', kabupaten: 'Sidoarjo' },
	{ nama: 'Sedati, Sidoarjo', lat: -7.3869, lon: 112.7717, kecamatan: 'Sedati', kabupaten: 'Sidoarjo' },
	{ nama: 'Tarik, Sidoarjo', lat: -7.4547, lon: 112.5192, kecamatan: 'Tarik', kabupaten: 'Sidoarjo' },
	{ nama: 'Surabaya', lat: -7.2575, lon: 112.7521, kabupaten: 'Surabaya' },
	{ nama: 'Gresik', lat: -7.1566, lon: 112.6555, kabupaten: 'Gresik' },
	{ nama: 'Mojokerto', lat: -7.4722, lon: 112.4338, kabupaten: 'Mojokerto' },
	{ nama: 'Pasuruan', lat: -7.6453, lon: 112.9075, kabupaten: 'Pasuruan' },
	{ nama: 'Malang', lat: -7.9666, lon: 112.6326, kabupaten: 'Malang' },
	{ nama: 'Lamongan', lat: -7.1167, lon: 112.4167, kabupaten: 'Lamongan' },
	{ nama: 'Jombang', lat: -7.5459, lon: 112.2335, kabupaten: 'Jombang' },
	{ nama: 'Bangkalan', lat: -7.0455, lon: 112.7351, kabupaten: 'Bangkalan' },
	{ nama: 'Kediri', lat: -7.8166, lon: 112.0119, kabupaten: 'Kediri' },
	{ nama: 'Jember', lat: -8.1724, lon: 113.6995, kabupaten: 'Jember' },
	{ nama: 'Banyuwangi', lat: -8.2191, lon: 114.3691, kabupaten: 'Banyuwangi' },
	{ nama: 'Semarang', lat: -6.9932, lon: 110.4203, kabupaten: 'Semarang' },
	{ nama: 'Yogyakarta', lat: -7.7956, lon: 110.3695, kabupaten: 'Yogyakarta' },
	{ nama: 'Jakarta', lat: -6.1754, lon: 106.8272, kabupaten: 'Jakarta' }
]);

// Batas ketelitian GPS agar nama desa tidak melompat ke desa tetangga saat izin lokasi perkiraan
export const AKURASI_DESA_M = 1000;
export const AMBANG_PINDAH_OTOMATIS_KM = 2;

export function desaTerpercaya(l: LokasiSholat | null | undefined): string {
	if (!l?.desa) return '';
	return typeof l.akurasi === 'number' && Number.isFinite(l.akurasi) && l.akurasi > AKURASI_DESA_M
		? ''
		: l.desa;
}

/** Nama tempat ringkas untuk tajuk kecil (desa -> kecamatan -> nama). */
export function namaTempatPendek(l: LokasiSholat | null | undefined): string {
	return (l && (desaTerpercaya(l) || l.kecamatan || l.nama)) || 'Lokasi HP';
}

/** "Kepuhkiriman, Waru" atau "Waru, Sidoarjo" untuk beranda & layar Jadwal Sholat. */
export function namaTempatPanjang(l: LokasiSholat | null | undefined): string {
	if (!l) return 'Lokasi HP';
	const desa = desaTerpercaya(l);
	const bagian = desa
		? [desa, l.kecamatan].filter(Boolean)
		: [l.kecamatan, l.kabupaten].filter(Boolean);
	if (!bagian.length) return l.kabupaten || l.nama || 'Lokasi HP';
	return bagian.join(', ');
}

/** Pembaruan otomatis menahan titik lama bila pergeseran masih di bawah ambang 2 km. */
export function pakaiTitikBaru({
	lama,
	baru,
	paksa = false
}: {
	lama: LokasiSholat | null | undefined;
	baru: { lat: number; lon: number };
	paksa?: boolean;
}): boolean {
	if (paksa || !lama || lama.sumber !== 'gps') return true;
	return jarakKm(lama, baru) > AMBANG_PINDAH_OTOMATIS_KM;
}

export const METODE: Readonly<Record<MetodeSholatKey, SpesifikasiMetode>> = Object.freeze({
	nu: {
		kunci: 'nu',
		label: 'Falakiyah NU',
		keterangan: 'Subuh 20°, Isya 18°, ihtiyath 2 menit (Dzuhur 3)',
		subuh: 20,
		isya: 18,
		terbit: 0.8333 + 0.0347 * Math.sqrt(5),
		dhuha: 4.5,
		imsakMenit: 10,
		ihtiyath: { subuh: 2, terbit: -2, dhuha: 2, dzuhur: 3, ashar: 2, maghrib: 2, isya: 2 },
		ramadhanMaghrib: 1,
		bulat: 'atas',
		bulatTerbit: 'terdekat'
	},
	kemenag: {
		kunci: 'kemenag',
		label: 'Kemenag RI',
		keterangan: 'Subuh 20°, Isya 18°, ihtiyath 2 menit (Dzuhur 3)',
		subuh: 20,
		isya: 18,
		terbit: 1.0,
		dhuha: 4.5,
		imsakMenit: 10,
		ihtiyath: { subuh: 2, terbit: -2, dhuha: 2, dzuhur: 3, ashar: 2, maghrib: 2, isya: 2 },
		bulat: 'ihtiyath'
	},
	ummulqura: {
		kunci: 'ummulqura',
		label: 'Umm al-Qura (Makkah)',
		keterangan: 'Subuh 18,5°, Isya 90 menit sesudah Maghrib',
		subuh: 18.5,
		isyaMenit: 90,
		terbit: 0.8333,
		dhuha: 4.5,
		imsakMenit: 10,
		ihtiyath: { subuh: 0, terbit: 0, dhuha: 0, dzuhur: 0, ashar: 0, maghrib: 0, isya: 0 },
		bulat: 'terdekat'
	}
});

export const METODE_BAWAAN: MetodeSholatKey = 'nu';

export const NAMA_WAKTU: Readonly<Record<KunciWaktuSholat, string>> = Object.freeze({
	imsak: 'Imsak',
	subuh: 'Subuh',
	terbit: 'Terbit',
	dhuha: 'Dhuha',
	dzuhur: 'Dzuhur',
	ashar: 'Ashar',
	maghrib: 'Maghrib',
	isya: 'Isya'
});

export const WAKTU_WAJIB: readonly KunciWaktuWajib[] = Object.freeze([
	'subuh',
	'dzuhur',
	'ashar',
	'maghrib',
	'isya'
]);

export const URUTAN_WAKTU: readonly KunciWaktuSholat[] = Object.freeze([
	'imsak',
	'subuh',
	'terbit',
	'dhuha',
	'dzuhur',
	'ashar',
	'maghrib',
	'isya'
]);

export function julian(y: number, m: number, d: number): number {
	if (m <= 2) {
		y -= 1;
		m += 12;
	}
	const A = Math.floor(y / 100);
	const B = 2 - A + Math.floor(A / 4);
	return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
}

export function posisiMatahari(jd: number): { decl: number; eqt: number } {
	const D = jd - 2451545.0;
	const g = putar(357.529 + 0.98560028 * D, 360);
	const q = putar(280.459 + 0.98564736 * D, 360);
	const L = putar(q + 1.915 * sin(g) + 0.02 * sin(2 * g), 360);
	const e = 23.439 - 0.00000036 * D;
	const RA = putar(atan2(cos(e) * sin(L), cos(L)) / 15, 24);
	let eqt = q / 15 - RA;
	if (eqt > 12) eqt -= 24;
	if (eqt < -12) eqt += 24;
	return { decl: asin(sin(e) * sin(L)), eqt };
}

function keMenit(jam: number, ihtiyath: number, bulat: 'atas' | 'ihtiyath' | 'terdekat'): number {
	const v = jam * 60 + ihtiyath;
	if (bulat === 'terdekat') return Math.round(v);
	return ihtiyath < 0 ? Math.floor(v) : Math.ceil(v);
}

export function formatMenit(m: number): string {
	const n = putar(Math.round(m), 1440);
	return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
}

/** Label zona waktu Indonesia dari offset UTC jam (7=WIB, 8=WITA, 9=WIT). */
export function labelZonaWaktu(tzJam: number): string {
	if (Math.abs(tzJam - 7) < 0.1) return 'WIB';
	if (Math.abs(tzJam - 8) < 0.1) return 'WITA';
	if (Math.abs(tzJam - 9) < 0.1) return 'WIT';
	const tanda = tzJam >= 0 ? '+' : '';
	return `UTC${tanda}${Math.round(tzJam)}`;
}

/** Menghitung 8 jadwal waktu sholat untuk tanggal 'YYYY-MM-DD' pada koordinat & metode aktif. */
export function hitungWaktuSholat({
	tanggal,
	lat,
	lon,
	tz = 7,
	metode = METODE_BAWAAN
}: {
	tanggal: string;
	lat: number;
	lon: number;
	tz?: number;
	metode?: MetodeSholatKey;
}): HasilJadwalSholat {
	const M = METODE[metode] || METODE[METODE_BAWAAN];
	const [y, m, d] = String(tanggal).split('-').map(Number);
	const jd0 = julian(y || 2026, m || 1, d || 1) - lon / (15 * 24);
	const pada = (jam: number) => posisiMatahari(jd0 + jam / 24);
	const tengahHari = (jam: number) => 12 - pada(jam).eqt;
	const sudutJam = (turun: number, jam: number) => {
		const { decl } = pada(jam);
		return acos((-sin(turun) - sin(decl) * sin(lat)) / (cos(decl) * cos(lat))) / 15;
	};
	const turunAshar = (jam: number) => -acot(1 + tan(Math.abs(lat - pada(jam).decl)));

	let t = { subuh: 5, terbit: 6, dhuha: 6.5, dzuhur: 12, ashar: 15, maghrib: 18, isya: 19 };
	for (let i = 0; i < 2; i++) {
		t = {
			subuh: tengahHari(t.subuh) - sudutJam(M.subuh, t.subuh),
			terbit: tengahHari(t.terbit) - sudutJam(M.terbit, t.terbit),
			dhuha: tengahHari(t.dhuha) - sudutJam(-M.dhuha, t.dhuha),
			dzuhur: tengahHari(t.dzuhur),
			ashar: tengahHari(t.ashar) + sudutJam(turunAshar(t.ashar), t.ashar),
			maghrib: tengahHari(t.maghrib) + sudutJam(M.terbit, t.maghrib),
			isya: M.isyaMenit
				? tengahHari(t.maghrib) + sudutJam(M.terbit, t.maghrib) + M.isyaMenit / 60
				: tengahHari(t.isya) + sudutJam(M.isya ?? 18, t.isya)
		};
	}

	const geser = tz - lon / 15;
	const menit = {} as Record<KunciWaktuSholat, number>;
	for (const k of Object.keys(t) as Array<Exclude<KunciWaktuSholat, 'imsak'>>) {
		const bulat = k === 'terbit' && M.bulatTerbit ? M.bulatTerbit : M.bulat;
		menit[k] = keMenit(t[k] + geser, M.ihtiyath[k] || 0, bulat);
	}

	if (M.ramadhanMaghrib && hitungHijriah(tanggal, 0).bulan === 'Ramadhan') {
		menit.maghrib += M.ramadhanMaghrib;
	}
	menit.imsak = menit.subuh - M.imsakMenit;

	const jam = {} as Record<KunciWaktuSholat, string>;
	for (const k of URUTAN_WAKTU) jam[k] = formatMenit(menit[k]);
	return { metode: M.kunci, menit, jam };
}

export function waktuBerikutnya(
	jadwal: HasilJadwalSholat,
	menitSekarang: number,
	jadwalBesok: HasilJadwalSholat | null = null
): WaktuBerikutnyaInfo {
	for (const k of WAKTU_WAJIB) {
		const m = jadwal.menit[k];
		if (m > menitSekarang) return { kunci: k, menit: m, sisa: m - menitSekarang, besok: false };
	}
	const m = (jadwalBesok || jadwal).menit.subuh;
	return { kunci: 'subuh', menit: m, sisa: m + 1440 - menitSekarang, besok: true };
}

export function formatSisa(menit: number): string {
	const n = Math.max(0, Math.round(menit));
	const j = Math.floor(n / 60);
	const m = n % 60;
	return j ? `${j} j ${m} m` : `${m} m`;
}

export function jarakKm(
	a: { lat: number; lon: number },
	b: { lat: number; lon: number }
): number {
	const dLat = (b.lat - a.lat) * D2R;
	const dLon = (b.lon - a.lon) * D2R;
	const h = Math.sin(dLat / 2) ** 2 + cos(a.lat) * cos(b.lat) * Math.sin(dLon / 2) ** 2;
	return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export function detikMenuju(berikutnya: WaktuBerikutnyaInfo, kini: Date): number {
	const t = new Date(kini);
	t.setHours(0, 0, 0, 0);
	t.setMinutes(berikutnya.menit + (berikutnya.besok ? 1440 : 0));
	return Math.max(0, Math.round((t.getTime() - kini.getTime()) / 1000));
}

export function formatHitungMundur(detik: number): string {
	const n = Math.max(0, Math.floor(detik));
	const p = (x: number) => String(x).padStart(2, '0');
	return `- ${p(Math.floor(n / 3600))} : ${p(Math.floor((n % 3600) / 60))} : ${p(n % 60)}`;
}

// ── Pemetaan Lokasi → 15 Korcam Qiraati Cabang Sidoarjo (01.04.01–01.04.15) ──

const PETA_KECAMATAN_KORCAM: ReadonlyArray<{ pola: RegExp; korcam: string }> = [
	{ pola: /\bwaru\b/i, korcam: 'Waru' },
	{ pola: /\bgedangan\b/i, korcam: 'Gedangan' },
	{ pola: /\bbuduran\b/i, korcam: 'Buduran' },
	{ pola: /\bsidoarjo\b/i, korcam: 'Sidoarjo' },
	{ pola: /\bcandi\b/i, korcam: 'Candi' },
	{ pola: /\btaman\b/i, korcam: 'Taman' },
	{ pola: /\bsukodono\b/i, korcam: 'Sukodono' },
	{ pola: /\b(krian|balongbendo)\b/i, korcam: 'Krian & Balongbendo' },
	{ pola: /\bprambon\b/i, korcam: 'Prambon' },
	{ pola: /\btulangan\b/i, korcam: 'Tulangan' },
	{ pola: /\bwonoayu\b/i, korcam: 'Wonoayu' },
	{ pola: /\b(krembung|porong)\b/i, korcam: 'Krembung & Porong' },
	{ pola: /\b(tanggulangin|jabon)\b/i, korcam: 'Tanggulangin & Jabon' },
	{ pola: /\bsedati\b/i, korcam: 'Sedati' },
	{ pola: /\btarik\b/i, korcam: 'Tarik' }
];

/**
 * Menentukan nama Korcam Sidoarjo dari data lokasi sholat.
 * Mengembalikan null bila pengguna berada di luar Kabupaten Sidoarjo.
 */
export function korcamDariLokasi(lokasi: LokasiSholat | null | undefined): string | null {
	if (!lokasi) return null;
	const kab = String(lokasi.kabupaten || '').trim();
	// Bila kabupaten tercatat tegas selain Sidoarjo, jangan petakan ke Korcam Sidoarjo
	if (kab && !/sidoarjo/i.test(kab)) return null;

	const kec = String(lokasi.kecamatan || '').trim();
	const nama = String(lokasi.nama || '').trim();
	const sumberTeks = kec || nama;
	if (!sumberTeks) return null;

	for (const entri of PETA_KECAMATAN_KORCAM) {
		if (entri.pola.test(sumberTeks)) return entri.korcam;
	}
	return null;
}

function cocokNamaKorcam(korcamAgenda: string, korcamAktif: string): boolean {
	const a = korcamAgenda.toLowerCase().trim();
	const b = korcamAktif.toLowerCase().trim();
	if (!a || !b) return false;
	if (a === b) return true;
	const bagianA = a.split(/\s*(?:&|dan|,|\/)\s*/).filter(Boolean);
	const bagianB = b.split(/\s*(?:&|dan|,|\/)\s*/).filter(Boolean);
	return bagianA.some((x) => bagianB.includes(x));
}

/**
 * Menyaring daftar agenda berdasarkan wilayah Korcam pengguna.
 * Mode 'wilayah': Agenda Umum selalu tampil + Agenda Korcam yang cocok dengan korcamAktif.
 */
export function saringAgendaWilayah(
	daftar: AgendaItem[],
	korcamAktif: string | null,
	mode: 'wilayah' | 'semua' = 'wilayah'
): AgendaItem[] {
	if (mode === 'semua') return [...daftar];
	return daftar.filter((item) => {
		if (item.jenis === 'umum') return true;
		if (!korcamAktif || !item.korcam) return false;
		return cocokNamaKorcam(item.korcam, korcamAktif);
	});
}
