// Aturan murni pencarian Al-Qur'an tanpa jaringan: teks Arab tanpa harakat,
// rujukan "2:255" atau "baqarah 255", nama surah ejaan longgar, dan kata terjemahan.

import type { AyatPosisi, SurahMeta } from './waqaf';

export type BarisArabMentah = [number, number, number, number, string];
export type BarisTerjemahMentah = [number, number, number, string];

export interface IndeksArabItem {
	surah: number;
	ayat: number;
	hal: number;
	juz: number;
	teks: string;
	k: [string, string, string, string];
}

export interface PotonganSorot {
	teks: string;
	sorot: boolean;
}

export interface RujukanAyat {
	surah: number;
	ayat: number;
	lebih?: boolean;
}

export interface BatasHalaman {
	y: Array<[number, number]>;
	a: Record<string, Array<[number, number, number]>>;
}

export interface KotakSorotAyat {
	x: number;
	y: number;
	w: number;
	h: number;
}

const ANGKA_ARAB = /[\u0660-\u0669\u06F0-\u06F9]/g;
const HURUF_ARAB = /[\u0621-\u063A\u0641-\u064A]/;

/** Menyamakan angka Arab-Indik ke Latin dan merapikan spasi berlebih. */
export function rapikanKueri(teks: unknown): string {
	return String(teks || '')
		.replace(ANGKA_ARAB, (c) => String(c.charCodeAt(0) & 0xf))
		.replace(/\s+/g, ' ')
		.trim();
}

export function adaHurufArab(teks: unknown): boolean {
	return HURUF_ARAB.test(String(teks || ''));
}

/**
 * Menyusun kerangka huruf Arab tanpa harakat/alif/hamzah agar cocok lintas rasm mushaf
 * dengan papan ketik biasa, sekaligus menyimpan peta posisi huruf untuk sorotan hasil.
 */
export function kerangkaArab(
	teks: unknown,
	{ kursi = false }: { kursi?: boolean } = {}
): { huruf: string; peta: number[] } {
	const t = String(teks || '');
	let huruf = '';
	const peta: number[] = [];

	const taruh = (c: string, i: number) => {
		huruf += c;
		peta.push(i);
	};

	const berikut = (i: number): string => {
		for (let k = i + 1; k < t.length; k++) {
			const ch = t[k]!;
			if (ch === ' ') return '';
			if (HURUF_ARAB.test(ch) && ch !== '\u0640') return ch;
		}
		return '';
	};

	for (let i = 0; i < t.length; i++) {
		const c = t[i]!;
		if (c === ' ') {
			if (huruf && !huruf.endsWith(' ')) taruh(' ', i);
		} else if (c === '\u0656') {
			if (berikut(i)) taruh('ي', i);
		} else if (!HURUF_ARAB.test(c) || 'اأإآء\u0640'.includes(c)) {
			continue;
		} else if (c === 'ؤ' || c === 'ئ') {
			if (kursi) taruh(c === 'ؤ' ? 'و' : 'ي', i);
		} else if (c === 'و' && t[i - 1] === '\u0670' && 'ةا'.includes(berikut(i) || '-')) {
			continue;
		} else if (c === 'ى') {
			if (!berikut(i)) taruh('ي', i);
		} else {
			taruh(c === 'ة' ? 'ه' : c, i);
		}
	}

	if (huruf.endsWith(' ')) {
		huruf = huruf.slice(0, -1);
		peta.pop();
	}
	return { huruf, peta };
}

const rapat = (s: string) => s.replace(/ /g, '');

/** Menyiapkan indeks pencarian Arab sekali per sesi dari baris [surah, ayat, hal, juz, teks]. */
export function siapkanIndeksArab(baris: BarisArabMentah[] = []): IndeksArabItem[] {
	return baris.map(([surah, ayat, hal, juz, teks]) => {
		const a = kerangkaArab(teks).huruf;
		const b = kerangkaArab(teks, { kursi: true }).huruf;
		return { surah, ayat, hal, juz, teks, k: [a, rapat(a), b, rapat(b)] };
	});
}

function kunciCari(kueri: string): [string, string] {
	const satuKata = !kueri.includes(' ');
	const a = kerangkaArab(kueri, { kursi: false }).huruf;
	const b = kerangkaArab(kueri, { kursi: true }).huruf;
	return [satuKata ? a : rapat(a), satuKata ? b : rapat(b)];
}

export function cariArab(indeks: IndeksArabItem[], kueri: string): IndeksArabItem[] {
	const q = rapikanKueri(kueri);
	const [a, b] = kunciCari(q);
	if (rapat(a).length < 2 && rapat(b).length < 2) return [];
	const g = q.includes(' ') ? 1 : 0;
	return indeks.filter(
		(r) => (a.length > 1 && r.k[g]!.includes(a)) || (b.length > 1 && r.k[2 + g]!.includes(b))
	);
}

const TANDA_IKUT = /[^\u0621-\u063A\u0641-\u064A ]/;

function potong(teks: string, rentang: Array<[number, number]>): PotonganSorot[] {
	const hasil: PotonganSorot[] = [];
	let pos = 0;
	for (const [a, b] of rentang) {
		if (a > pos) hasil.push({ teks: teks.slice(pos, a), sorot: false });
		hasil.push({ teks: teks.slice(Math.max(a, pos), b), sorot: true });
		pos = b;
	}
	if (pos < teks.length) hasil.push({ teks: teks.slice(pos), sorot: false });
	return hasil;
}

/** Memotong teks Arab menjadi bagian tersorot dan biasa sesuai kueri. */
export function sorotArab(teks: string, kueri: string): PotonganSorot[] {
	const q = rapikanKueri(kueri);
	const longgar = q.includes(' ');
	const kunci = kunciCari(q);
	for (const kursi of [false, true]) {
		const cari = kunci[kursi ? 1 : 0];
		if (cari.length < 2) continue;
		let { huruf, peta } = kerangkaArab(teks, { kursi });
		if (longgar) {
			peta = peta.filter((_, i) => huruf[i] !== ' ');
			huruf = rapat(huruf);
		}
		const rentang: Array<[number, number]> = [];
		for (let i = huruf.indexOf(cari); i >= 0; i = huruf.indexOf(cari, i + cari.length)) {
			let dari = peta[i] ?? 0;
			let sampai = (peta[i + cari.length - 1] ?? dari) + 1;
			const awalKata = teks.lastIndexOf(' ', dari) + 1;
			if (!rapat(kerangkaArab(teks.slice(awalKata, dari), { kursi }).huruf)) dari = awalKata;
			while (
				sampai < teks.length &&
				(TANDA_IKUT.test(teks[sampai]!) || 'اىء'.includes(teks[sampai]!))
			) {
				sampai++;
			}
			rentang.push([dari, sampai]);
		}
		if (rentang.length) return potong(teks, rentang);
	}
	return [{ teks, sorot: false }];
}

const ratakanLatin = (s: unknown) =>
	String(s || '')
		.replace(/[\u2018\u2019\u02BC`]/g, "'")
		.toLowerCase();

export function cariTerjemah(
	baris: BarisTerjemahMentah[] | null | undefined,
	kueri: string
): BarisTerjemahMentah[] {
	const q = ratakanLatin(rapikanKueri(kueri));
	if (q.length < 3 || !/[a-z]/.test(q) || !Array.isArray(baris)) return [];
	return baris.filter((r) => ratakanLatin(r[3]).includes(q));
}

export function sorotLatin(teks: string, kueri: string): PotonganSorot[] {
	const t = String(teks || '');
	const q = ratakanLatin(rapikanKueri(kueri));
	const dasar = ratakanLatin(t);
	if (!q || dasar.length !== t.length) return [{ teks: t, sorot: false }];
	const rentang: Array<[number, number]> = [];
	for (let i = dasar.indexOf(q); i >= 0; i = dasar.indexOf(q, i + q.length)) {
		rentang.push([i, i + q.length]);
	}
	return rentang.length ? potong(t, rentang) : [{ teks: t, sorot: false }];
}

// Ejaan nama surah berbahasa Indonesia sangat beragam (Yaasiin, Al Kahfi, Adh-Dhuha, Thaha)
const KATA_SANDANG = /^(al|an|as|asy|ash|at|ath|ar|ad|adh|az|adz)[\s-]+/;

function lipatNama(s: string): string {
	return s
		.replace(/[^a-z]/g, '')
		.replace(/sy|sh|ts/g, 's')
		.replace(/dz|zh/g, 'z')
		.replace(/dh/g, 'd')
		.replace(/th/g, 't')
		.replace(/kh/g, 'h')
		.replace(/gh/g, 'g')
		.replace(/ee|ii/g, 'i')
		.replace(/oo|uu/g, 'u')
		.replace(/(.)\1+/g, '$1');
}

const NAMA_LAIN: Record<number, string[]> = {
	9: ['baraah'],
	17: ['bani israil'],
	40: ['al mukmin'],
	41: ['ha mim sajdah'],
	76: ['ad dahr'],
	94: ['alam nasyrah', 'asy syarh'],
	111: ['al masad']
};

function bentukNama(nama: string): string[] {
	const n = nama.toLowerCase().trim();
	return [...new Set([lipatNama(n), lipatNama(n.replace(KATA_SANDANG, ''))])].filter(Boolean);
}

function skorNama(surah: SurahMeta, kueri: string): number {
	const q = bentukNama(kueri);
	const n = [surah.nama, ...(NAMA_LAIN[surah.no] || [])].flatMap(bentukNama);
	let skor = 0;
	for (const a of q) {
		for (const b of n) {
			if (a === b) return 3;
			if (a.length >= 3 && b.startsWith(a)) skor = Math.max(skor, 2);
			else if (b.length >= 3 && a.startsWith(b) && /^[aiuh]{1,2}$/.test(a.slice(b.length))) {
				skor = Math.max(skor, 2);
			} else if (a.length >= 3 && b.includes(a)) skor = Math.max(skor, 1);
		}
	}
	return skor;
}

const AWALAN_SURAH = /^(q\.?\s?s\.?|surah|surat)\s+/i;

export function cariSurah(daftar: SurahMeta[] = [], kueri = ''): SurahMeta[] {
	const q = rapikanKueri(kueri).replace(AWALAN_SURAH, '');
	if (!q) return [];
	if (/^\d+$/.test(q)) return daftar.filter((s) => s.no === Number(q));
	if (adaHurufArab(q)) {
		const k = rapat(kerangkaArab(q.replace(/^سورة\s+/, '')).huruf);
		return k.length < 2 ? [] : daftar.filter((s) => rapat(kerangkaArab(s.arab).huruf).includes(k));
	}
	const kecil = q.toLowerCase();
	return daftar
		.map((s) => ({
			s,
			skor: skorNama(s, q) || (kecil.length >= 3 && s.arti.toLowerCase().includes(kecil) ? 1 : 0)
		}))
		.filter((x) => x.skor > 0)
		.sort((x, y) => y.skor - x.skor || x.s.no - y.s.no)
		.map((x) => x.s);
}

const AYAT_TERKENAL = [
	{ pola: /^(ayat\s+)?(al\s+)?kursi+y?$/i, surah: 2, ayat: 255 },
	{ pola: /^(ayat\s+)?(seribu|1000)\s+dinar$/i, surah: 65, ayat: 2 }
];

/** Membaca rujukan ayat seperti "2:255", "baqarah 255", atau "Ayat Kursi". */
export function bacaRujukan(kueri: string, daftarSurah: SurahMeta[] = []): RujukanAyat | null {
	const q = rapikanKueri(kueri).replace(AWALAN_SURAH, '');
	const kenal = AYAT_TERKENAL.find((x) => x.pola.test(q));
	if (kenal) return { surah: kenal.surah, ayat: kenal.ayat };

	let surah: SurahMeta | undefined;
	let ayat = 0;
	const angka = q.match(/^(\d{1,3})\s*[:.,/\s-]\s*(\d{1,3})$/);
	if (angka) {
		surah = daftarSurah.find((s) => s.no === Number(angka[1]));
		ayat = Number(angka[2]);
	} else {
		const nama = q.match(/^(.*?[^\d\s:.,-])\s*[:.,-]?\s*(?:ayat\s*)?(\d{1,3})$/i);
		if (!nama) return null;
		surah = cariSurah(daftarSurah, nama[1]!.replace(/[\s:]*ayat$/i, ''))[0];
		ayat = Number(nama[2]);
	}
	if (!surah || !ayat) return null;
	return ayat > surah.ayat ? { surah: surah.no, ayat, lebih: true } : { surah: surah.no, ayat };
}

/** Menentukan ayat pada titik koordinat (x, y) persen di atas gambar halaman mushaf. */
export function ayatDiTitik(batas: BatasHalaman | null | undefined, x: number, y: number): AyatPosisi | null {
	if (!batas?.y?.length) return null;
	const br = batas.y.findIndex(([a, b]) => y >= a && y <= b);
	if (br < 0) return null;
	for (const [key, seg] of Object.entries(batas.a || {})) {
		if (seg.some(([i, x1, x2]) => i === br && x >= x1 && x <= x2)) {
			const [surah, ayat] = key.split(':').map(Number);
			if (surah && ayat) return { surah, ayat, key };
		}
	}
	return null;
}

/** Mengembalikan kotak sorotan satu ayat dalam koordinat persen pada gambar halaman. */
export function kotakAyat(batas: BatasHalaman | null | undefined, key: string): KotakSorotAyat[] {
	return (batas?.a?.[key] || [])
		.map(([i, x1, x2]) => {
			const baris = batas?.y?.[i];
			if (!baris) return null;
			return {
				x: x1,
				y: baris[0],
				w: x2 - x1,
				h: baris[1] - baris[0]
			};
		})
		.filter((k): k is KotakSorotAyat => k !== null);
}
