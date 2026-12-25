// Utilitas murni Al-Qur'an 15 baris, indeks Juz/Surah/7 Manzil, dan tanda Waqaf, Washal, Ibtida'.
// Warna dan aturan mengikuti metode Ibu Sa'ad yang sama persis dengan Ammu Online.

export type JenisTandaKey = 'waqaf' | 'waqaf_ibtida' | 'washal' | 'ibtida';

export interface InfoJenisTanda {
	key: JenisTandaKey;
	label: string;
	tombol: string;
	warna: string;
	rata: 'left' | 'right';
	ket: string;
}

export interface TandaKoordinat {
	id: string;
	jenis: JenisTandaKey;
	x1: number;
	x2: number;
	y: number;
}

export interface TandaKata {
	id: string;
	jenis: JenisTandaKey;
	surah: number;
	ayat: number;
	kata_awal: number;
	kata_akhir: number;
}

export type TandaWaqaf = TandaKoordinat | TandaKata;

export interface GarisTanda extends TandaKoordinat {
	ids: string[];
	belah?: {
		kiri: JenisTandaKey;
		kanan: JenisTandaKey;
	};
}

// Kotak klik kata PDF dalam persen: [x1, y1, x2, y2] (sumber sama dengan Ammu)
export type KotakKata = [number, number, number, number];
export type BarisKotakKata = KotakKata[];

export interface DraftGarisKotak {
	x1: number;
	x2: number;
	y: number;
}

/**
 * Menghitung garis lurus otomatis tepat di bawah 1 kata atau rentang beberapa kata dalam 1 baris.
 * Tinta rata-rata mushaf berhenti ~1,05% di atas batas bawah line-box PDF agar garis tidak menabrak huruf.
 */
export function hitungDraftKotakKata(
	baris: BarisKotakKata | undefined,
	idxA: number,
	idxB: number,
	offsetY = 0
): DraftGarisKotak | null {
	if (!baris || !baris.length) return null;
	const a = Math.min(idxA, idxB);
	const b = Math.max(idxA, idxB);
	let x1 = 100;
	let x2 = 0;
	let yBottom = 0;
	let valid = false;
	for (let i = a; i <= b; i++) {
		const box = baris[i];
		if (!box || box.length < 4) continue;
		valid = true;
		if (box[0] < x1) x1 = box[0];
		if (box[2] > x2) x2 = box[2];
		if (box[3] > yBottom) yBottom = box[3];
	}
	if (!valid || x2 <= x1) return null;
	const y = Math.min(100, Math.max(0, yBottom - 1.05 + (Number(offsetY) || 0)));
	return {
		x1: Math.round(x1 * 100) / 100,
		x2: Math.round(x2 * 100) / 100,
		y: Math.round(y * 100) / 100
	};
}

export interface QariItem {
	id: string;
	nama: string;
}

export interface SurahMeta {
	no: number;
	nama: string;
	arab: string;
	arti: string;
	tempat: string;
	ayat: number;
	hal: number;
	halAkhir?: number;
	juz: number;
}

export interface JuzMeta {
	juz: number;
	hal: number;
	halAkhir?: number;
	surah: number;
	ayat: number;
	teks?: string;
}

export interface ManzilMeta {
	no: number;
	hari: string;
	rumus: string;
	dari: number;
	sampai: number;
	ket: string;
	namaDari: string;
	namaSampai: string;
	jmlSurah: number;
	jmlAyat: number;
	halAwal: number;
	halAkhir: number;
}

export interface MetaQuran {
	surah: SurahMeta[];
	juz: JuzMeta[];
	manzil: ManzilMeta[];
	p2j: Record<string, number>;
}

/** Juz tempat sebuah halaman berada. `null` bila indeksnya belum dimuat: label kosong lebih baik daripada juz yang salah. */
export function juzHalaman(meta: Pick<MetaQuran, 'p2j'>, halaman: number): number | null {
	return Number(meta.p2j[String(halaman)]) || null;
}

// Tuple kata dari data halaman resmi: [surah, ayat, kataIdx, teks, isEnd?]
export type KataBaris = [number, number, number, string, number?];

export interface BarisHalamanQuran {
	t: string;
	n?: number;
	w?: KataBaris[];
}

export interface HalamanQuranData {
	p: number;
	j: number;
	s?: number[];
	l?: BarisHalamanQuran[];
	tr?: Record<string, string>;
}

export interface AyatPosisi {
	surah: number;
	ayat: number;
	key: string;
}

// Empat warna sakral tanda waqaf metode Ibu Sa'ad; dilarang dipakai untuk elemen antarmuka lain.
export const JENIS_TANDA: Record<JenisTandaKey, InfoJenisTanda> = {
	waqaf: {
		key: 'waqaf',
		label: 'Waqaf',
		tombol: 'Waqaf',
		warna: '#EF4444',
		rata: 'left',
		ket: 'Waqaf asli (ada di teks mushaf)'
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
		ket: 'Terus / sambung bacaan'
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

export const DAFTAR_JENIS_TANDA: InfoJenisTanda[] = [
	JENIS_TANDA.waqaf,
	JENIS_TANDA.waqaf_ibtida,
	JENIS_TANDA.washal,
	JENIS_TANDA.ibtida
];

export const DAFTAR_QARI: QariItem[] = [
	{ id: 'Alafasy_128kbps', nama: 'Misyari Rasyid Al-Afasy' },
	{ id: 'Husary_128kbps', nama: 'Mahmud Khalil Al-Husary' },
	{ id: 'Abdurrahmaan_As-Sudais_192kbps', nama: 'Abdurrahman As-Sudais' },
	{ id: 'Ayman_Sowaid_64kbps', nama: 'Ayman Suwaid' },
	{ id: 'Hudhaify_128kbps', nama: 'Ali Al-Hudzaifi' }
];

const DIGIT_ARAB = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'] as const;

/** Mengubah angka Latin menjadi angka Arab-Indik untuk nomor ayat mushaf. */
export function angkaArab(n: number | string): string {
	return String(Math.max(0, Math.trunc(Number(n) || 0))).replace(
		/\d/g,
		(d) => DIGIT_ARAB[Number(d)] ?? d
	);
}

/**
 * Nomor Manzil (1 sampai 7) untuk hari berjalan menurut Fami Bisyauqin:
 * Jumat=1, Sabtu=2, Ahad=3, Senin=4, Selasa=5, Rabu=6, Kamis=7.
 */
export function manzilHariIni(d: Date | string | number = new Date()): number {
	const dt = d instanceof Date ? d : new Date(d);
	if (Number.isNaN(dt.getTime())) return 1;
	const dow = dt.getDay(); // 0=Ahad..6=Sabtu
	const peta: Record<number, number> = { 5: 1, 6: 2, 0: 3, 1: 4, 2: 5, 3: 6, 4: 7 };
	return peta[dow] ?? 1;
}

/** Mengelompokkan 114 surah menurut Juz awalnya untuk daftar tab Surah. */
export function kelompokSurahPerJuz(
	surahList: SurahMeta[] = []
): Array<{ juz: number; surah: SurahMeta[] }> {
	const peta = new Map<number, { juz: number; surah: SurahMeta[] }>();
	for (const s of surahList || []) {
		const j = Number(s?.juz) || 1;
		if (!peta.has(j)) peta.set(j, { juz: j, surah: [] });
		peta.get(j)!.surah.push(s);
	}
	return [...peta.values()].sort((a, b) => a.juz - b.juz);
}

function adalahJenisTanda(val: string): val is JenisTandaKey {
	return Object.prototype.hasOwnProperty.call(JENIS_TANDA, val);
}

export function adalahTandaKoordinat(t: TandaWaqaf | null | undefined): t is TandaKoordinat {
	return Boolean(t && typeof (t as TandaKoordinat).x1 === 'number' && typeof (t as TandaKoordinat).x2 === 'number');
}

/**
 * Membersihkan dan menormalisasi satu penanda Waqaf, Washal, atau Ibtida'.
 * Mendukung format koordinat persen (0..100) maupun format lama berbasis nomor kata.
 */
export function bersihkanTanda(item: unknown): TandaWaqaf | null {
	if (!item || typeof item !== 'object') return null;
	const mentah = item as Record<string, unknown>;
	const jenis = String(mentah.jenis || '').toLowerCase();
	if (!adalahJenisTanda(jenis)) return null;

	// Format 1: koordinat persen pada gambar mushaf 15 baris
	if (
		mentah.x1 !== undefined &&
		mentah.x2 !== undefined &&
		mentah.y !== undefined &&
		Number.isFinite(Number(mentah.x1)) &&
		Number.isFinite(Number(mentah.x2)) &&
		Number.isFinite(Number(mentah.y))
	) {
		let x1 = Math.min(100, Math.max(0, Number(mentah.x1)));
		let x2 = Math.min(100, Math.max(0, Number(mentah.x2)));
		const y = Math.min(100, Math.max(0, Number(mentah.y)));
		if (x1 > x2) [x1, x2] = [x2, x1];
		if (x2 - x1 < 0.8) {
			// Jaga lebar minimum garis agar tetap terlihat jelas di layar ponsel
			const mid = (x1 + x2) / 2;
			x1 = Math.max(0, mid - 1.5);
			x2 = Math.min(100, mid + 1.5);
		}
		x1 = Math.round(x1 * 100) / 100;
		x2 = Math.round(x2 * 100) / 100;
		const yFix = Math.round(y * 100) / 100;
		const id = String(mentah.id || `xy:${x1}-${x2}@${yFix}:${jenis}`);
		return { id, jenis, x1, x2, y: yFix };
	}

	// Format 2: berbasis nomor kata (format lama)
	const surah = Number(mentah.surah);
	const ayat = Number(mentah.ayat);
	let a = Number(mentah.kata_awal);
	let b = Number(mentah.kata_akhir ?? mentah.kata_awal);
	if (!Number.isInteger(surah) || surah < 1 || surah > 114) return null;
	if (!Number.isInteger(ayat) || ayat < 1) return null;
	if (!Number.isInteger(a) || a < 1) return null;
	if (!Number.isInteger(b) || b < 1) b = a;
	if (a > b) [a, b] = [b, a];
	const id = String(mentah.id || `${surah}:${ayat}:${a}-${b}:${jenis}`);
	return { id, surah, ayat, kata_awal: a, kata_akhir: b, jenis };
}

/** Mengambil hanya tanda berbasis koordinat persen yang sah dari satu halaman. */
export function tandaKoordinat(itemsHalaman: unknown[] = []): TandaKoordinat[] {
	return (itemsHalaman || []).map(bersihkanTanda).filter(adalahTandaKoordinat);
}

/** Menghitung jumlah tanda format lama berbasis nomor kata yang tidak tergambar di mushaf gambar. */
export function jumlahTandaLama(itemsHalaman: unknown[] = []): number {
	return (itemsHalaman || [])
		.map(bersihkanTanda)
		.filter((t): t is TandaKata => Boolean(t && !adalahTandaKoordinat(t))).length;
}

/**
 * Menyusun daftar garis siap gambar. Waqaf dan Ibtida' pada posisi kata yang sama digabung
 * menjadi satu garis belah (kiri = Waqaf, kanan = Ibtida') agar warna dan label tidak bertumpuk.
 */
export function susunGarisTanda(itemsHalaman: unknown[] = []): GarisTanda[] {
	const tanda = tandaKoordinat(itemsHalaman);
	const sama = (a: TandaKoordinat, b: TandaKoordinat) =>
		Math.abs(a.x1 - b.x1) <= 0.5 && Math.abs(a.x2 - b.x2) <= 0.5 && Math.abs(a.y - b.y) <= 0.6;

	const pasangan = new Map<string, TandaKoordinat>();
	const terpakai = new Set<string>();
	for (const t of tanda) {
		if (JENIS_TANDA[t.jenis].rata !== 'left') continue;
		const ib = tanda.find((o) => o.jenis === 'ibtida' && !terpakai.has(o.id) && sama(t, o));
		if (!ib) continue;
		terpakai.add(t.id);
		terpakai.add(ib.id);
		pasangan.set(t.id, ib);
	}

	const out: GarisTanda[] = [];
	for (const t of tanda) {
		const ib = pasangan.get(t.id);
		if (ib) {
			out.push({
				id: `${t.id}|${ib.id}`,
				ids: [t.id, ib.id],
				jenis: t.jenis,
				x1: t.x1,
				x2: t.x2,
				y: t.y,
				belah: { kiri: t.jenis, kanan: 'ibtida' }
			});
		} else if (!terpakai.has(t.id)) {
			out.push({ ...t, ids: [t.id] });
		}
	}
	return out;
}

/**
 * Memperkirakan ayat dari titik sentuhan persen (yPersen, xPersen: 0..100)
 * sebagai cadangan apabila peta batas ayat belum dimuat.
 */
export function ayatDariPosisiBaris(
	pageData: HalamanQuranData | null | undefined,
	yPersen: number,
	xPersen = 50
): AyatPosisi | null {
	const lines = (pageData?.l || []).filter((l) => l.t === 'a' && l.w?.length);
	if (!lines.length) return null;
	const p = Number(pageData?.p) || 3;

	let targetLine: BarisHalamanQuran | null = null;
	if (p <= 2) {
		const frac = Math.min(0.999, Math.max(0, (yPersen - 26) / 60));
		const idx = Math.min(lines.length - 1, Math.floor(frac * lines.length));
		targetLine = lines[idx] ?? null;
	} else {
		const barisNo = Math.min(15, Math.max(1, Math.floor((yPersen / 100) * 15) + 1));
		let bestDiff = Infinity;
		for (const l of lines) {
			const diff = Math.abs((Number(l.n) || 1) - barisNo);
			if (diff < bestDiff) {
				bestDiff = diff;
				targetLine = l;
			}
		}
	}

	if (!targetLine || !targetLine.w?.length) return null;
	// Arah tulisan Arab kanan ke kiri: x=100 di awal baris, x=0 di akhir baris
	const rtlFrac = Math.min(0.999, Math.max(0, (100 - xPersen) / 100));
	const wIdx = Math.min(targetLine.w.length - 1, Math.floor(rtlFrac * targetLine.w.length));
	const w = targetLine.w[wIdx];
	if (!w) return null;
	return { surah: w[0], ayat: w[1], key: `${w[0]}:${w[1]}` };
}

export interface InfoTandaKataBaris {
	id: string;
	jenis: JenisTandaKey;
	posisi: 'tunggal' | 'awal' | 'tengah' | 'akhir';
	tampilLabel: boolean;
}

/** Peta tanda format kata untuk kompatibilitas mundur. */
export function tandaUntukBaris(
	barisWords: KataBaris[] = [],
	itemsHalaman: unknown[] = []
): Map<string, InfoTandaKataBaris[]> {
	const out = new Map<string, InfoTandaKataBaris[]>();
	const kataDiBaris = (barisWords || []).filter((w) => Array.isArray(w) && !w[4] && w[2] > 0);
	if (!kataDiBaris.length || !Array.isArray(itemsHalaman) || !itemsHalaman.length) return out;

	const bersih = itemsHalaman
		.map(bersihkanTanda)
		.filter((t): t is TandaKata => Boolean(t && !adalahTandaKoordinat(t)));

	for (const t of bersih) {
		const cocok = kataDiBaris.filter(
			(w) => w[0] === t.surah && w[1] === t.ayat && w[2] >= t.kata_awal && w[2] <= t.kata_akhir
		);
		if (!cocok.length) continue;
		for (let i = 0; i < cocok.length; i++) {
			const w = cocok[i]!;
			const key = `${w[0]}:${w[1]}:${w[2]}`;
			const posisi: InfoTandaKataBaris['posisi'] =
				cocok.length === 1
					? 'tunggal'
					: i === 0
						? 'awal'
						: i === cocok.length - 1
							? 'akhir'
							: 'tengah';
			if (!out.has(key)) out.set(key, []);
			out.get(key)!.push({
				id: t.id,
				jenis: t.jenis,
				posisi,
				tampilLabel:
					JENIS_TANDA[t.jenis].rata === 'left'
						? posisi === 'tunggal' || posisi === 'akhir'
						: posisi === 'tunggal' || posisi === 'awal'
			});
		}
	}
	return out;
}

// Validasi nama folder EveryAyah agar tautan audio tidak bisa disusupi karakter berbahaya
const POLA_FOLDER_QARI = /^[A-Za-z0-9][A-Za-z0-9_.-]{2,79}$/;

/**
 * Qari yang boleh dipilih guru: daftar cabang apa adanya (urutannya, tanpa yang dinonaktifkan).
 * Daftar bawaan hanya dipakai selama cabang belum menyusun apa pun.
 */
export function susunDaftarQari(
	cabang: (Partial<QariItem> & { aktif?: boolean })[] = []
): QariItem[] {
	const out: QariItem[] = [];
	for (const q of Array.isArray(cabang) ? cabang : []) {
		const id = String(q?.id || '').trim();
		const nama = String(q?.nama || '')
			.trim()
			.slice(0, 60);
		if (q?.aktif === false || !POLA_FOLDER_QARI.test(id) || !nama) continue;
		if (!out.some((x) => x.id === id)) out.push({ id, nama });
	}
	return out.length > 0 ? out : [...DAFTAR_QARI];
}

/** Pilihan guru selama masih aktif di cabang, selain itu qari teratas. */
export function qariTerpakai(daftar: QariItem[], id: string): string {
	return (daftar.find((q) => q.id === id) ?? daftar[0] ?? DAFTAR_QARI[0]!).id;
}

/** Validasi dan penambahan satu qari tambahan ke daftar cabang. */
export function tambahQariTambahan(
	tambahan: QariItem[] = [],
	masukan: Partial<QariItem> = {}
): { daftar?: QariItem[]; galat?: string } {
	const idBersih = String(masukan.id || '').trim();
	const namaBersih = String(masukan.nama || '')
		.trim()
		.slice(0, 60);
	if (!POLA_FOLDER_QARI.test(idBersih)) {
		return { galat: 'Nama folder tidak sah (huruf, angka, garis bawah, titik, atau tanda hubung; 3 sampai 80 karakter).' };
	}
	if (!namaBersih) return { galat: 'Nama yang tampil wajib diisi.' };
	const lama = Array.isArray(tambahan) ? tambahan : [];
	if (DAFTAR_QARI.some((q) => q.id === idBersih) || lama.some((q) => q?.id === idBersih)) {
		return { galat: 'Qari dengan folder ini sudah ada.' };
	}
	return { daftar: [...lama, { id: idBersih, nama: namaBersih }] };
}

/** Menyusun tautan audio murottal per ayat dari sumber EveryAyah. */
export function urlAudioAyat(
	surah: number,
	ayat: number,
	qariId: string = DAFTAR_QARI[0]!.id,
	daftar: QariItem[] = DAFTAR_QARI
): string {
	const s = String(Number(surah) || 1).padStart(3, '0');
	const a = String(Number(ayat) || 1).padStart(3, '0');
	return `https://everyayah.com/data/${qariTerpakai(daftar, qariId)}/${s}${a}.mp3`;
}
