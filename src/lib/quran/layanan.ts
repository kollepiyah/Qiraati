// Pemuat data resmi Al-Qur'an 15 baris (sumber sama dengan Ammu), tafsir Kemenag,
// simpanan baca tanpa internet di perangkat, serta tanda waqaf dan daftar qari cabang.

import { browser } from '$app/env';
import {
	bersihkanTanda,
	DAFTAR_QARI,
	susunDaftarQari,
	tandaKoordinat,
	type BarisKotakKata,
	type HalamanQuranData,
	type MetaQuran,
	type QariItem,
	type TandaKoordinat
} from './waqaf';
import { ambilSupabase, siapkanTulisAmanah } from '#lib/supabase/client';
import { pesanGalatSupabase } from '#lib/supabase/pemetaan';
import { WAQAF_BAWAAN } from '#lib/data/waqafBawaan';
import { GalatTampil, pesanGagalAmbil } from '#lib/utils/unduhanMushaf';
import {
	siapkanIndeksArab,
	type BarisArabMentah,
	type BarisTerjemahMentah,
	type BatasHalaman,
	type IndeksArabItem
} from './cari';

// Kontrak penyimpanan bersama antara Aplikasi Guru dan Panel Admin cabang
export const KUNCI_WAQAF_CABANG = 'qiraati_sidoarjo_waqaf_v1';
export const KUNCI_QARI_CABANG = 'qiraati_sidoarjo_qari_v1';

const KEY_RECENT = 'qiraati_quran_recent_v1';
const KEY_BOOKMARK = 'qiraati_quran_bookmark_v1';
const KEY_PREFS = 'qiraati_quran_prefs_v1';
const KEY_RIWAYAT_CARI = 'qiraati_quran_cari_v1';
const KEY_SIMPAN_PENUH = 'qiraati_quran_simpan_penuh_v1';

const LOCAL_DATA_BASE = '/data/quran/';
const REMOTE_QURAN_BASE = 'https://ammu.almanshur.id/data/quran/';
const VERSI_DATA_QURAN = 3;
const PREFIKS_USANG = ['boxes-juz-'];
const GAMBAR_DIPERBARUI: Record<number, Array<[number, number]>> = {
	3: [
		[202, 221],
		[322, 341],
		[462, 481],
		[522, 541],
		[562, 604]
	]
};

const IDB_NAME = 'qiraati_quran_simpanan_db';
const IDB_STORE = 'berkas';
const KEY_VERSI_IDB = '__versi_data';
const CACHE_HALAMAN = 'qiraati-quran-halaman-v1';
const MAKS_URL_GAMBAR = 24;

const PONSEL_PENUH = 'Ruang penyimpanan di ponsel penuh. Kosongkan sebagian ruang, lalu coba lagi.';
const TANPA_SIMPANAN = 'Perangkat ini belum mendukung penyimpanan mushaf tanpa internet.';

export interface RiwayatHalaman {
	halaman: number;
	surahNama: string;
	surahArab: string;
	juz: number;
	ts: number;
}

export interface PenandaAyat {
	key: string;
	surah: number;
	ayat: number;
	halaman: number;
	surahNama: string;
	surahArab: string;
	ts: number;
}

export interface PengaturanBacaQuran {
	tampilWaqaf: boolean;
	qari: string;
	temaKertas: 'auto' | 'kertas' | 'gelap';
	layarMenyala: boolean;
}

export interface StatusSimpananQuran {
	siap: boolean;
	jumlahJuz: number;
	jumlahGambar: number;
	total: number;
	juzTersimpan: number[];
	/** Unduhan lengkap pernah diminta; bila belum `siap`, berarti terhenti di tengah. */
	pernahDimulai: boolean;
}

export interface ProgresUnduhQuran {
	selesai: number;
	total: number;
	persen: number;
	label: string;
}

export interface TafsirAyatLengkap {
	tahlili: string;
	wajiz: string;
}

export interface ItemTafsirTersimpan {
	surah: number;
	ayat: number;
	tahlili: string;
	wajiz: string;
}

let _metaMem: MetaQuran | null = null;
const _juzMem = new Map<number, Map<number, HalamanQuranData>>();
const _boxesJuzMem = new Map<number, Record<string, BarisKotakKata[]>>();
const _waqafMem = new Map<number, TandaKoordinat[]>();
let _searchMem: BarisTerjemahMentah[] | null = null;
let _arabMem: IndeksArabItem[] | null = null;
let _batasMem: Record<string, BatasHalaman> | null = null;
const _tafsirMem = new Map<number, Record<string, string>>();
const _tafsirLengkapMem = new Map<number, Record<string, TafsirAyatLengkap>>();
const _imgUrlMem = new Map<number, string>();
const _imgInflight = new Map<number, Promise<string>>();

let _dbPromise: Promise<IDBDatabase | null> | null = null;
let _versiDicek: Promise<void> | null = null;
// Yang sudah diganti pada putaran "Perbarui" ini, supaya putaran yang terhenti tidak mengulang dari awal
const _sudahDiperbarui = new Set<string>();

export function halamanGambarUsang(versiLama: number, versiKini = VERSI_DATA_QURAN): number[] {
	const hasil = new Set<number>();
	for (const [v, rentang] of Object.entries(GAMBAR_DIPERBARUI)) {
		if (Number(v) <= (Number(versiLama) || 0) || Number(v) > versiKini) continue;
		for (const [a, b] of rentang) {
			for (let p = a; p <= b; p++) hasil.add(p);
		}
	}
	return [...hasil].sort((x, y) => x - y);
}

function bukaPenyimpananData(): Promise<IDBDatabase | null> {
	if (!browser || typeof indexedDB === 'undefined') return Promise.resolve(null);
	if (_dbPromise) return _dbPromise;
	_dbPromise = new Promise((resolve) => {
		try {
			const req = indexedDB.open(IDB_NAME, 1);
			req.onupgradeneeded = () => {
				const db = req.result;
				if (!db.objectStoreNames.contains(IDB_STORE)) {
					db.createObjectStore(IDB_STORE);
				}
			};
			req.onsuccess = () => resolve(req.result);
			req.onerror = () => resolve(null);
		} catch {
			resolve(null);
		}
	});
	return _dbPromise;
}

async function idbGet<T>(key: string): Promise<T | null> {
	const db = await bukaPenyimpananData();
	if (!db) return null;
	return new Promise((resolve) => {
		try {
			const tx = db.transaction(IDB_STORE, 'readonly');
			const req = tx.objectStore(IDB_STORE).get(key);
			req.onsuccess = () => resolve((req.result as T) ?? null);
			req.onerror = () => resolve(null);
		} catch {
			resolve(null);
		}
	});
}

async function idbSet(key: string, val: unknown): Promise<boolean> {
	const db = await bukaPenyimpananData();
	if (!db) return false;
	return new Promise((resolve) => {
		try {
			const tx = db.transaction(IDB_STORE, 'readwrite');
			tx.objectStore(IDB_STORE).put(val, key);
			tx.oncomplete = () => resolve(true);
			tx.onerror = () => resolve(false);
		} catch {
			resolve(false);
		}
	});
}

async function idbDel(key: string): Promise<void> {
	const db = await bukaPenyimpananData();
	if (!db) return;
	return new Promise((resolve) => {
		try {
			const tx = db.transaction(IDB_STORE, 'readwrite');
			tx.objectStore(IDB_STORE).delete(key);
			tx.oncomplete = () => resolve();
			tx.onerror = () => resolve();
		} catch {
			resolve();
		}
	});
}

async function idbKeys(): Promise<string[]> {
	const db = await bukaPenyimpananData();
	if (!db) return [];
	return new Promise((resolve) => {
		try {
			const tx = db.transaction(IDB_STORE, 'readonly');
			const req = tx.objectStore(IDB_STORE).getAllKeys();
			req.onsuccess = () =>
				resolve(Array.isArray(req.result) ? req.result.map((k) => String(k)) : []);
			req.onerror = () => resolve([]);
		} catch {
			resolve([]);
		}
	});
}

async function idbClear(): Promise<void> {
	const db = await bukaPenyimpananData();
	if (!db) return;
	return new Promise((resolve) => {
		try {
			const tx = db.transaction(IDB_STORE, 'readwrite');
			tx.objectStore(IDB_STORE).clear();
			tx.oncomplete = () => resolve();
			tx.onerror = () => resolve();
		} catch {
			resolve();
		}
	});
}

function kunciSimpanHalaman(halaman: number): string {
	const p = Math.min(604, Math.max(1, Math.trunc(Number(halaman) || 1)));
	return `${REMOTE_QURAN_BASE}pages/${String(p).padStart(3, '0')}.webp`;
}

async function bukaSimpananHalaman(): Promise<Cache | null> {
	if (!browser || typeof caches === 'undefined') return null;
	try {
		return await caches.open(CACHE_HALAMAN);
	} catch {
		return null;
	}
}

function pastikanVersiData(): Promise<void> {
	if (!browser) return Promise.resolve();
	if (!_versiDicek) {
		_versiDicek = (async () => {
			const versiLama = Number((await idbGet<number>(KEY_VERSI_IDB)) || 0);
			if (versiLama === VERSI_DATA_QURAN) return;
			const keys = await idbKeys();
			const usang = keys.filter((k) => PREFIKS_USANG.some((pre) => k.startsWith(pre)));
			await Promise.all(usang.map((k) => idbDel(k)));
			const simpanan = await bukaSimpananHalaman();
			if (simpanan) {
				await Promise.all(
					halamanGambarUsang(versiLama).map((p) =>
						simpanan.delete(kunciSimpanHalaman(p)).catch(() => {})
					)
				);
			}
			await idbSet(KEY_VERSI_IDB, VERSI_DATA_QURAN);
		})().catch(() => {});
	}
	return _versiDicek;
}

function simpanUrlGambarMem(p: number, url: string): void {
	_imgUrlMem.delete(p);
	_imgUrlMem.set(p, url);
	// Lepas gambar paling lama di memori agar tidak memberatkan ponsel saat membaca banyak halaman
	while (_imgUrlMem.size > MAKS_URL_GAMBAR) {
		const pertama = _imgUrlMem.entries().next().value as [number, string] | undefined;
		if (!pertama) break;
		const [tua, urlTua] = pertama;
		_imgUrlMem.delete(tua);
		try {
			URL.revokeObjectURL(urlTua);
		} catch {
			// Abaikan
		}
	}
}

interface PilihanAmbil {
	paksa?: boolean;
	sinyal?: AbortSignal;
}

/** Mencoba sumbernya satu per satu. Jawaban berupa halaman HTML berarti berkasnya tidak ada di sana. */
async function ambilDariSumber<T>(
	apa: string,
	daftarUrl: string[],
	baca: (res: Response) => Promise<T>,
	{ paksa = false, sinyal }: PilihanAmbil = {}
): Promise<T> {
	let galatAkhir: unknown = null;
	for (const url of daftarUrl) {
		try {
			const res = await fetch(url, { signal: sinyal, cache: paksa ? 'reload' : 'default' });
			const ct = res.headers.get('content-type') || '';
			if (res.ok && !ct.includes('text/html')) return await baca(res);
		} catch (e) {
			if (sinyal?.aborted) throw e;
			galatAkhir = e;
		}
	}
	throw new GalatTampil(pesanGagalAmbil(apa, galatAkhir), { cause: galatAkhir });
}

async function ambilDataResmi<T>(fname: string, pilihan: PilihanAmbil = {}): Promise<T> {
	const q = `?v=${VERSI_DATA_QURAN}`;
	// Hanya meta.json yang dibundel lokal; berkas juz/indeks langsung dari sumber resmi Ammu agar bebas 404
	const daftarUrl =
		fname === 'meta.json'
			? [`${LOCAL_DATA_BASE}${fname}${q}`, `${REMOTE_QURAN_BASE}${fname}${q}`]
			: [`${REMOTE_QURAN_BASE}${fname}${q}`, `${LOCAL_DATA_BASE}${fname}${q}`];
	return ambilDariSumber("Data Al-Qur'an", daftarUrl, (res) => res.json() as Promise<T>, pilihan);
}

async function muatBerkasData<T>(fname: string): Promise<T> {
	await pastikanVersiData();
	const tersimpan = await idbGet<T>(fname);
	if (tersimpan) return tersimpan;
	const data = await ambilDataResmi<T>(fname);
	idbSet(fname, data).catch(() => {});
	return data;
}

async function ambilGambarHalamanMentah(halaman: number, pilihan: PilihanAmbil = {}): Promise<Blob> {
	const p = Math.min(604, Math.max(1, Math.trunc(Number(halaman) || 1)));
	const fname = `${String(p).padStart(3, '0')}.webp?v=${VERSI_DATA_QURAN}`;
	// Utamakan sumber resmi gambar mushaf agar tidak terhambat 404 lokal; fallback lokal tetap dicek
	const daftarUrl = [`${REMOTE_QURAN_BASE}pages/${fname}`, `${LOCAL_DATA_BASE}pages/${fname}`];
	return ambilDariSumber(`Halaman ${p}`, daftarUrl, (res) => res.blob(), pilihan);
}

export function ambilMetaCepat(): MetaQuran | null {
	return _metaMem;
}

export function ambilGambarCepat(halaman: number): string {
	const p = Math.min(604, Math.max(1, Math.trunc(Number(halaman) || 1)));
	return _imgUrlMem.get(p) || '';
}

export function ambilHalamanCepat(halaman: number): HalamanQuranData | null {
	const p = Math.min(604, Math.max(1, Math.trunc(Number(halaman) || 1)));
	if (!_metaMem) return null;
	const juzFile = Number(_metaMem.p2j?.[String(p)]) || 1;
	return _juzMem.get(juzFile)?.get(p) || null;
}

/** Membaca kotak klik kata (bounding box %) halaman dari memori secara sinkron (mode edit). */
export function ambilBoxesCepat(halaman: number): BarisKotakKata[] | null {
	const p = Math.min(604, Math.max(1, Math.trunc(Number(halaman) || 1)));
	if (!_metaMem) return null;
	const juzFile = Number(_metaMem.p2j?.[String(p)]) || 1;
	return _boxesJuzMem.get(juzFile)?.[String(p)] || null;
}

/** Memuat kotak klik kata PDF per juz (sumber Ammu, tersimpan di IndexedDB). */
export async function muatBoxesHalaman(halaman: number): Promise<BarisKotakKata[]> {
	const p = Math.min(604, Math.max(1, Math.trunc(Number(halaman) || 1)));
	const meta = await muatMetaQuran();
	const juzFile = Number(meta.p2j?.[String(p)]) || 1;
	if (!_boxesJuzMem.has(juzFile)) {
		const fname = `boxes-juz-${String(juzFile).padStart(2, '0')}.json`;
		const obj = await muatBerkasData<Record<string, BarisKotakKata[]>>(fname);
		_boxesJuzMem.set(juzFile, obj || {});
	}
	return _boxesJuzMem.get(juzFile)?.[String(p)] || [];
}

export async function muatMetaQuran(): Promise<MetaQuran> {
	if (_metaMem) return _metaMem;
	_metaMem = await muatBerkasData<MetaQuran>('meta.json');
	return _metaMem;
}

export async function muatHalamanQuran(halaman: number): Promise<HalamanQuranData | null> {
	const p = Math.min(604, Math.max(1, Math.trunc(Number(halaman) || 1)));
	const meta = await muatMetaQuran();
	const juzFile = Number(meta.p2j?.[String(p)]) || 1;
	if (!_juzMem.has(juzFile)) {
		const fname = `pages-juz-${String(juzFile).padStart(2, '0')}.json`;
		const arr = await muatBerkasData<HalamanQuranData[]>(fname);
		_juzMem.set(juzFile, new Map(arr.map((pg) => [pg.p, pg])));
	}
	return _juzMem.get(juzFile)?.get(p) || null;
}

/**
 * Memuat gambar halaman mushaf 1..604 dari memori, simpanan perangkat, atau sumber resmi.
 */
export async function muatGambarHalaman(halaman: number): Promise<string> {
	const p = Math.min(604, Math.max(1, Math.trunc(Number(halaman) || 1)));
	if (_imgUrlMem.has(p)) {
		const url = _imgUrlMem.get(p)!;
		simpanUrlGambarMem(p, url);
		return url;
	}
	if (_imgInflight.has(p)) return _imgInflight.get(p)!;

	const tugas = (async () => {
		await pastikanVersiData();
		const kunci = kunciSimpanHalaman(p);
		const simpanan = await bukaSimpananHalaman();
		if (simpanan) {
			try {
				const ada = await simpanan.match(kunci);
				if (ada) {
					const blob = await ada.blob();
					const url = URL.createObjectURL(blob);
					simpanUrlGambarMem(p, url);
					return url;
				}
			} catch {
				// Lanjut unduh bila salinan gagal dibaca
			}
		}
		const blob = await ambilGambarHalamanMentah(p);
		if (simpanan) {
			try {
				await simpanan.put(kunci, new Response(blob, { headers: { 'Content-Type': 'image/webp' } }));
			} catch {
				// Bila ruang ponsel penuh, tetap tampilkan dari memori
			}
		}
		const url = URL.createObjectURL(blob);
		simpanUrlGambarMem(p, url);
		return url;
	})();

	_imgInflight.set(p, tugas);
	try {
		return await tugas;
	} finally {
		_imgInflight.delete(p);
	}
}

/** Memuat di latar halaman sebelah agar pindah halaman terasa langsung terbuka. */
export function pramuatHalaman(halaman: number): void {
	if (!browser) return;
	const p = Math.trunc(Number(halaman) || 0);
	if (p < 1 || p > 604) return;
	muatGambarHalaman(p)
		.then((url) => {
			if (url && typeof Image !== 'undefined') {
				const im = new Image();
				im.src = url;
			}
		})
		.catch(() => {});
	muatHalamanQuran(p).catch(() => {});
}

export async function muatIndeksPencarian(): Promise<BarisTerjemahMentah[]> {
	if (_searchMem) return _searchMem;
	_searchMem = await muatBerkasData<BarisTerjemahMentah[]>('search.json');
	return _searchMem;
}

export async function muatIndeksArab(): Promise<IndeksArabItem[]> {
	if (!_arabMem) {
		const mentah = await muatBerkasData<BarisArabMentah[]>('cari-arab.json');
		_arabMem = siapkanIndeksArab(mentah);
	}
	return _arabMem;
}

export async function muatBatasHalaman(halaman: number): Promise<BatasHalaman | null> {
	if (!_batasMem) {
		_batasMem = await muatBerkasData<Record<string, BatasHalaman>>('batas-ayat.json');
	}
	return _batasMem?.[String(halaman)] || null;
}

/** Memuat tafsir Kemenag per surah dari equran.id dan menyimpannya di perangkat. */
export async function muatTafsirSurah(surahNo: number): Promise<Record<string, string>> {
	const n = Number(surahNo);
	if (!n || n < 1 || n > 114) return {};
	if (_tafsirMem.has(n)) return _tafsirMem.get(n)!;
	const kunci = `tafsir-${n}`;
	const tersimpan = await idbGet<Record<string, string>>(kunci);
	if (tersimpan) {
		_tafsirMem.set(n, tersimpan);
		return tersimpan;
	}
	const data = await ambilDariSumber(
		'Tafsir',
		[`https://equran.id/api/v2/tafsir/${n}`],
		(res) => res.json() as Promise<{ data?: { tafsir?: Array<{ ayat: number; teks: string }> } }>
	);
	const peta: Record<string, string> = {};
	for (const t of data?.data?.tafsir || []) {
		peta[String(t.ayat)] = t.teks || '';
	}
	_tafsirMem.set(n, peta);
	idbSet(kunci, peta).catch(() => {});
	return peta;
}

/**
 * Memuat Tafsir Tahlili dan Tafsir Wajiz Kemenag RI per surah, tersimpan di perangkat.
 * Sumber utama api.quran.gading.dev (memuat Wajiz & Tahlili), dengan cadangan equran.id untuk Tahlili.
 */
export async function muatTafsirLengkapSurah(
	surahNo: number
): Promise<Record<string, TafsirAyatLengkap>> {
	const n = Number(surahNo);
	if (!n || n < 1 || n > 114) return {};
	if (_tafsirLengkapMem.has(n)) return _tafsirLengkapMem.get(n)!;

	const kunci = `tafsir-lengkap-${n}`;
	const tersimpan = await idbGet<Record<string, TafsirAyatLengkap>>(kunci);
	if (tersimpan && Object.keys(tersimpan).length > 0) {
		_tafsirLengkapMem.set(n, tersimpan);
		return tersimpan;
	}

	try {
		const res = await fetch(`https://api.quran.gading.dev/surah/${n}`);
		if (res.ok) {
			const json = (await res.json()) as {
				data?: {
					verses?: Array<{
						number?: { inSurah?: number };
						tafsir?: { id?: { short?: string; long?: string } };
					}>;
				};
			};
			const peta: Record<string, TafsirAyatLengkap> = {};
			for (const v of json?.data?.verses || []) {
				const noAyat = Number(v?.number?.inSurah);
				if (!noAyat) continue;
				peta[String(noAyat)] = {
					wajiz: String(v?.tafsir?.id?.short || '').trim(),
					tahlili: String(v?.tafsir?.id?.long || '').trim()
				};
			}
			if (Object.keys(peta).length > 0) {
				_tafsirLengkapMem.set(n, peta);
				idbSet(kunci, peta).catch(() => {});
				return peta;
			}
		}
	} catch {
		// Lanjut ke cadangan equran.id bila layanan utama sementara tidak terjangkau
	}

	const cadangan = await muatTafsirSurah(n);
	const petaCadangan: Record<string, TafsirAyatLengkap> = {};
	for (const [ayat, teks] of Object.entries(cadangan)) {
		petaCadangan[ayat] = { tahlili: teks, wajiz: '' };
	}
	if (Object.keys(petaCadangan).length > 0) {
		_tafsirLengkapMem.set(n, petaCadangan);
	}
	return petaCadangan;
}

/** Mengambil seluruh tafsir surah yang sudah tersimpan di memori/perangkat untuk pencarian cepat. */
export async function ambilTafsirTersimpanLokal(): Promise<ItemTafsirTersimpan[]> {
	const petaSurah = new Map<number, Record<string, TafsirAyatLengkap>>();
	for (const [s, isi] of _tafsirLengkapMem.entries()) {
		petaSurah.set(s, isi);
	}
	if (browser) {
		const keys = await idbKeys();
		const kunciTafsir = keys.filter((k) => k.startsWith('tafsir-lengkap-'));
		await Promise.all(
			kunciTafsir.map(async (k) => {
				const s = Number(k.replace('tafsir-lengkap-', ''));
				if (!s || petaSurah.has(s)) return;
				const data = await idbGet<Record<string, TafsirAyatLengkap>>(k);
				if (data) {
					_tafsirLengkapMem.set(s, data);
					petaSurah.set(s, data);
				}
			})
		);
	}
	const hasil: ItemTafsirTersimpan[] = [];
	const urutSurah = [...petaSurah.keys()].sort((a, b) => a - b);
	for (const surah of urutSurah) {
		const isi = petaSurah.get(surah) || {};
		const urutAyat = Object.keys(isi)
			.map(Number)
			.filter((a) => a > 0)
			.sort((a, b) => a - b);
		for (const ayat of urutAyat) {
			const entri = isi[String(ayat)];
			if (!entri) continue;
			hasil.push({ surah, ayat, tahlili: entri.tahlili, wajiz: entri.wajiz });
		}
	}
	return hasil;
}

// ── Status & unduh simpanan baca tanpa internet (seluruh mushaf atau per juz) ──

export const SIMPANAN_KOSONG: StatusSimpananQuran = {
	siap: false,
	jumlahJuz: 0,
	jumlahGambar: 0,
	total: 604,
	juzTersimpan: [],
	pernahDimulai: false
};

/** Catatan unduhan lengkap: `null` belum pernah diminta, '0' dimulai, '1' tuntas. */
function bacaCatatanUnduh(): string | null {
	try {
		return localStorage.getItem(KEY_SIMPAN_PENUH);
	} catch {
		return null;
	}
}

function tulisCatatanUnduh(nilai: '0' | '1'): void {
	try {
		localStorage.setItem(KEY_SIMPAN_PENUH, nilai);
	} catch {
		// Abaikan bila penyimpanan lokal dibatasi
	}
}

export async function cekStatusOfflineQuran(): Promise<StatusSimpananQuran> {
	if (!browser) return { ...SIMPANAN_KOSONG };
	const keys = await idbKeys();
	const juzSet = new Set<number>();
	for (const k of keys) {
		if (k.startsWith('pages-juz-')) {
			const no = Number(k.slice(10, 12));
			if (no >= 1 && no <= 30) juzSet.add(no);
		}
	}

	let gambarTersimpan = new Set<number>();
	const simpanan = await bukaSimpananHalaman();
	if (simpanan) {
		try {
			const daftarReq = await simpanan.keys();
			for (const req of daftarReq) {
				const cocok = req.url.match(/\/(\d{3})\.webp/);
				if (cocok) gambarTersimpan.add(Number(cocok[1]));
			}
		} catch {
			gambarTersimpan = new Set();
		}
	}

	// Hitung juz yang teks dan seluruh gambar halamannya sudah lengkap tersimpan
	const juzTersimpan: number[] = [];
	try {
		const meta = _metaMem || (await idbGet<MetaQuran>('meta.json'));
		if (meta?.juz?.length) {
			for (const j of meta.juz) {
				if (!juzSet.has(j.juz)) continue;
				const awal = j.hal;
				const akhir = j.halAkhir || j.hal;
				let lengkap = true;
				for (let p = awal; p <= akhir; p++) {
					if (!gambarTersimpan.has(p)) {
						lengkap = false;
						break;
					}
				}
				if (lengkap) juzTersimpan.push(j.juz);
			}
		}
	} catch {
		// Abaikan bila meta belum tersimpan
	}

	const jumlahGambar = gambarTersimpan.size;
	const catatan = bacaCatatanUnduh();
	const siap =
		juzSet.size >= 30 &&
		jumlahGambar >= 604 &&
		(keys.includes('meta.json') || Boolean(_metaMem)) &&
		catatan === '1';

	return {
		siap,
		jumlahJuz: juzSet.size,
		jumlahGambar,
		total: 604,
		juzTersimpan,
		pernahDimulai: catatan !== null
	};
}

/** Mengunduh satu juz lengkap (data ayat dan seluruh gambar halaman juz tersebut). */
export async function unduhJuzQuran(
	juzNo: number,
	onProgress?: (info: ProgresUnduhQuran) => void,
	{ paksa = false } = {}
): Promise<StatusSimpananQuran> {
	const jNo = Math.min(30, Math.max(1, Math.trunc(Number(juzNo) || 1)));
	const simpanan = await bukaSimpananHalaman();
	if (!simpanan) {
		throw new GalatTampil(TANPA_SIMPANAN);
	}
	await pastikanVersiData();
	const meta = await muatMetaQuran();
	await idbSet('meta.json', meta);
	const infoJuz = meta.juz.find((j) => j.juz === jNo);
	if (!infoJuz) throw new Error(`Juz ${jNo} tidak ditemukan.`);

	const awal = infoJuz.hal;
	const akhir = infoJuz.halAkhir || awal;
	const daftarHal: number[] = [];
	for (let p = awal; p <= akhir; p++) daftarHal.push(p);

	const total = daftarHal.length + 2;
	let selesai = 0;
	const lapor = (label: string) => {
		onProgress?.({
			selesai,
			total,
			persen: Math.min(100, Math.round((selesai / total) * 100)),
			label
		});
	};

	lapor(`Menyimpan teks Juz ${jNo}...`);
	const fnameJuz = `pages-juz-${String(jNo).padStart(2, '0')}.json`;
	const dataJuz = await ambilDataResmi<HalamanQuranData[]>(fnameJuz, { paksa });
	if (!(await idbSet(fnameJuz, dataJuz))) {
		throw new GalatTampil(PONSEL_PENUH);
	}
	_juzMem.set(jNo, new Map(dataJuz.map((pg) => [pg.p, pg])));
	selesai += 1;

	// Simpan peta batas ayat agar ketuk ayat tetap bekerja tanpa internet
	if (!(await idbGet('batas-ayat.json'))) {
		try {
			const batas = await ambilDataResmi<Record<string, BatasHalaman>>('batas-ayat.json');
			await idbSet('batas-ayat.json', batas);
			_batasMem = batas;
		} catch {
			// Tidak memblokir penyimpanan mushaf
		}
	}
	selesai += 1;
	lapor(`Menyimpan halaman Juz ${jNo}...`);

	const adaUrls = new Set(paksa ? [] : (await simpanan.keys()).map((r) => r.url));
	const BATCH = 6;
	for (let i = 0; i < daftarHal.length; i += BATCH) {
		const chunk = daftarHal.slice(i, i + BATCH);
		await Promise.all(
			chunk.map(async (pnum) => {
				const kunci = kunciSimpanHalaman(pnum);
				if (!adaUrls.has(kunci)) {
					const blob = await ambilGambarHalamanMentah(pnum, { paksa });
					try {
						await simpanan.put(kunci, new Response(blob, { headers: { 'Content-Type': 'image/webp' } }));
					} catch {
						throw new GalatTampil(PONSEL_PENUH);
					}
				}
				selesai += 1;
				lapor(`Menyimpan halaman ${pnum} dari Juz ${jNo}...`);
			})
		);
	}

	const status = await cekStatusOfflineQuran();
	if (status.jumlahJuz >= 30 && status.jumlahGambar >= 604) tulisCatatanUnduh('1');
	lapor(`Juz ${jNo} tersimpan di ponsel.`);
	return cekStatusOfflineQuran();
}

/**
 * Mengunduh seluruh 30 Juz dan 604 halaman mushaf agar terbuka penuh tanpa internet.
 * Yang sudah tersimpan dilewati, jadi memanggilnya lagi sesudah terhenti berarti melanjutkan.
 * Layar memanggilnya lewat store `unduhanMushaf`, supaya tidak ada dua unduhan bersamaan.
 */
export async function unduhSemuaDataQuran(
	onProgress: (info: ProgresUnduhQuran) => void,
	{ paksa = false, sinyal }: PilihanAmbil = {}
): Promise<StatusSimpananQuran> {
	const daftarBerkas = [
		'meta.json',
		...Array.from({ length: 30 }, (_, i) => `pages-juz-${String(i + 1).padStart(2, '0')}.json`),
		'search.json',
		'cari-arab.json',
		'batas-ayat.json'
	];
	const total = daftarBerkas.length + 604;
	let selesai = 0;

	const lapor = (label: string) => {
		// Dibulatkan ke bawah: 100% hanya kalau benar-benar tuntas
		onProgress({ selesai, total, persen: Math.floor((selesai / total) * 100), label });
	};
	// Diperiksa juga di luar permintaan jaringan: saat melewati yang sudah tersimpan tidak ada yang bisa diputus
	const pastikanLanjut = () => {
		if (sinyal?.aborted) throw new GalatTampil('Unduhan dibatalkan.');
	};

	lapor("Menyiapkan penyimpanan Al-Qur'an...");
	const simpanan = await bukaSimpananHalaman();
	if (!simpanan) {
		throw new GalatTampil(TANPA_SIMPANAN);
	}
	await pastikanVersiData();
	if (!paksa) tulisCatatanUnduh('0');
	const adaBerkas = paksa ? _sudahDiperbarui : new Set(await idbKeys());

	const BATCH_DATA = 4;
	for (let i = 0; i < daftarBerkas.length; i += BATCH_DATA) {
		const chunk = daftarBerkas.slice(i, i + BATCH_DATA);
		await Promise.all(
			chunk.map(async (fname) => {
				pastikanLanjut();
				if (!adaBerkas.has(fname)) {
					const data = await ambilDataResmi<unknown>(fname, { paksa, sinyal });
					if (!(await idbSet(fname, data))) {
						throw new GalatTampil(PONSEL_PENUH);
					}
					if (fname === 'meta.json') _metaMem = data as MetaQuran;
					else if (fname === 'search.json') _searchMem = data as BarisTerjemahMentah[];
					else if (fname === 'batas-ayat.json') _batasMem = data as Record<string, BatasHalaman>;
					else if (fname.startsWith('pages-juz-')) {
						const juzNo = Number(fname.slice(10, 12));
						if (juzNo && Array.isArray(data)) {
							_juzMem.set(juzNo, new Map((data as HalamanQuranData[]).map((pg) => [pg.p, pg])));
						}
					}
					if (paksa) _sudahDiperbarui.add(fname);
				}
				pastikanLanjut();
				selesai += 1;
				lapor("Menyimpan indeks dan terjemah Al-Qur'an...");
			})
		);
	}

	const adaUrls = paksa ? _sudahDiperbarui : new Set((await simpanan.keys()).map((r) => r.url));
	const BATCH_IMG = 8;
	for (let p = 1; p <= 604; p += BATCH_IMG) {
		const chunk: number[] = [];
		for (let k = p; k < p + BATCH_IMG && k <= 604; k++) chunk.push(k);
		await Promise.all(
			chunk.map(async (pnum) => {
				pastikanLanjut();
				const kunci = kunciSimpanHalaman(pnum);
				if (!adaUrls.has(kunci)) {
					const blob = await ambilGambarHalamanMentah(pnum, { paksa, sinyal });
					try {
						await simpanan.put(kunci, new Response(blob, { headers: { 'Content-Type': 'image/webp' } }));
					} catch {
						throw new GalatTampil(PONSEL_PENUH);
					}
					if (paksa) _sudahDiperbarui.add(kunci);
				}
				pastikanLanjut();
				selesai += 1;
				lapor(`Menyimpan halaman mushaf (${Math.min(604, pnum)} dari 604)...`);
			})
		);
	}

	_sudahDiperbarui.clear();
	tulisCatatanUnduh('1');
	const status = await cekStatusOfflineQuran();
	if (status.jumlahJuz < 30 || status.jumlahGambar < 604) {
		throw new GalatTampil('Sebagian halaman belum tersimpan. Silakan coba lagi.');
	}
	lapor("Seluruh Al-Qur'an tersimpan di ponsel.");
	return status;
}

export async function hapusSimpananQuran(): Promise<void> {
	if (!browser) return;
	await idbClear();
	if (typeof caches !== 'undefined') {
		try {
			await caches.delete(CACHE_HALAMAN);
		} catch {
			// Abaikan
		}
	}
	for (const url of _imgUrlMem.values()) {
		try {
			URL.revokeObjectURL(url);
		} catch {
			// Abaikan
		}
	}
	_imgUrlMem.clear();
	_juzMem.clear();
	_boxesJuzMem.clear();
	_searchMem = null;
	_arabMem = null;
	_batasMem = null;
	try {
		localStorage.removeItem(KEY_SIMPAN_PENUH);
	} catch {
		// Abaikan
	}
}

// ── Tanda Waqaf & Daftar Qari terbitan Cabang (terhubung dengan Panel Admin) ──

/** Membaca seluruh peta tanda waqaf cabang (WAQAF_BAWAAN Ammu ditimpa suntingan lokal/server). */
export function bacaPetaWaqafCabang(): Record<string, TandaKoordinat[]> {
	const hasil: Record<string, TandaKoordinat[]> = {};
	for (const [hal, items] of Object.entries(WAQAF_BAWAAN)) {
		if (Array.isArray(items)) {
			const bersih = tandaKoordinat(items);
			if (bersih.length) hasil[String(hal)] = bersih;
		}
	}
	if (!browser) return hasil;
	try {
		const mentah = localStorage.getItem(KUNCI_WAQAF_CABANG);
		if (!mentah) return hasil;
		const parsed = JSON.parse(mentah) as Record<string, unknown>;
		if (!parsed || typeof parsed !== 'object') return hasil;
		for (const [hal, items] of Object.entries(parsed)) {
			if (Array.isArray(items)) {
				// Simpan juga array kosong [] agar halaman yang sengaja dikosongkan tidak terisi ulang dari bawaan
				hasil[String(hal)] = tandaKoordinat(items);
			}
		}
		return hasil;
	} catch {
		return hasil;
	}
}

/** Membaca tanda waqaf untuk satu halaman mushaf (1..604) dari simpanan lokal & bawaan Ammu. */
export function muatWaqafHalaman(halaman: number): TandaKoordinat[] {
	const p = Math.trunc(Number(halaman) || 0);
	if (p < 1 || p > 604) return [];
	const peta = bacaPetaWaqafCabang();
	const items = peta[String(p)];
	if (!items) return [];
	return items.map(bersihkanTanda).filter((t): t is TandaKoordinat => Boolean(t && 'x1' in t));
}

function bacaPetaWaqafLokalMentah(): Record<string, TandaKoordinat[]> {
	if (!browser) return {};
	try {
		const mentah = localStorage.getItem(KUNCI_WAQAF_CABANG);
		if (!mentah) return {};
		const parsed = JSON.parse(mentah) as Record<string, unknown>;
		if (!parsed || typeof parsed !== 'object') return {};
		const hasil: Record<string, TandaKoordinat[]> = {};
		for (const [hal, items] of Object.entries(parsed)) {
			if (Array.isArray(items)) {
				hasil[String(hal)] = tandaKoordinat(items);
			}
		}
		return hasil;
	} catch {
		return {};
	}
}

function simpanPetaWaqafHalamanLokal(halaman: number, items: TandaKoordinat[]): void {
	if (!browser) return;
	const p = Math.trunc(Number(halaman) || 0);
	if (p < 1 || p > 604) return;
	const peta = bacaPetaWaqafLokalMentah();
	peta[String(p)] = tandaKoordinat(items);
	try {
		localStorage.setItem(KUNCI_WAQAF_CABANG, JSON.stringify(peta));
	} catch {
		// Abaikan bila ruang penyimpanan penuh
	}
}

/** Membaca tanda waqaf secara sinkron (memori dulu, lalu localStorage) agar tampil instan. */
export function ambilWaqafCepat(halaman: number): TandaKoordinat[] {
	const p = Math.trunc(Number(halaman) || 0);
	if (p < 1 || p > 604) return [];
	if (_waqafMem.has(p)) return _waqafMem.get(p)!;
	return muatWaqafHalaman(p);
}

/** True bila tanda halaman ini sudah disegarkan dari server di sesi ini. */
export function waqafSudahSegar(halaman: number): boolean {
	const p = Math.trunc(Number(halaman) || 0);
	return _waqafMem.has(p) || !ambilSupabase();
}

const BATAS_WAKTU_WAQAF_MS = 8000;

/**
 * Memuat tanda waqaf satu halaman langsung dari Supabase (batas waktu 8 dtk).
 * Pada mode ketat (editor), galat dilempar agar suntingan tidak menimpa data server dengan data basi.
 */
export async function muatWaqafHalamanSegar(
	halaman: number,
	{ paksaSegar = false, ketat = false } = {}
): Promise<TandaKoordinat[]> {
	const p = Math.trunc(Number(halaman) || 0);
	if (p < 1 || p > 604) return [];
	if (!paksaSegar && _waqafMem.has(p)) return _waqafMem.get(p)!;

	const sb = ambilSupabase();
	if (!sb) {
		const lokal = muatWaqafHalaman(p);
		_waqafMem.set(p, lokal);
		return lokal;
	}

	const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
	const timer = ctrl ? setTimeout(() => ctrl.abort(), BATAS_WAKTU_WAQAF_MS) : null;
	try {
		let kueri = sb.from('waqaf_halaman').select('tanda').eq('halaman', p);
		if (ctrl) kueri = kueri.abortSignal(ctrl.signal);
		const { data, error } = await kueri.maybeSingle();
		if (error) throw error;
		if (data !== null) {
			const bersih = tandaKoordinat(Array.isArray(data.tanda) ? data.tanda : []);
			_waqafMem.set(p, bersih);
			simpanPetaWaqafHalamanLokal(p, bersih);
			return bersih;
		}
		// Bila baris belum ada di Supabase (mis. sebelum migrasi salinan Ammu dijalankan), pakai bawaan Ammu
		const bawaan = tandaKoordinat(WAQAF_BAWAAN[String(p)] || []);
		_waqafMem.set(p, bawaan);
		return bawaan;
	} catch (err) {
		if (ketat) throw err;
		return muatWaqafHalaman(p);
	} finally {
		if (timer) clearTimeout(timer);
	}
}

/**
 * Menyimpan tanda waqaf satu halaman langsung dari editor di dalam app ke Supabase & cache lokal.
 * Cache lokal ditulis setelah database menerima, supaya suntingan yang gagal tidak terbaca sebagai terbitan.
 */
export async function simpanWaqafHalamanLangsung(
	halaman: number,
	items: TandaKoordinat[],
	oleh = ''
): Promise<{ items: TandaKoordinat[]; tersinkron: boolean }> {
	const p = Math.trunc(Number(halaman) || 0);
	if (p < 1 || p > 604) throw new Error('Nomor halaman tidak sah.');
	const bersih = tandaKoordinat(items || []);
	_waqafMem.set(p, bersih);

	const akses = await siapkanTulisAmanah();
	let galat = akses.jenis === 'galat' ? akses.galat : '';
	if (akses.jenis === 'siap') {
		const { error } = await akses.sb.from('waqaf_halaman').upsert(
			{
				halaman: p,
				tanda: bersih,
				diperbarui_pada: new Date().toISOString(),
				diperbarui_oleh: String(oleh || 'Amanah Cabang')
			},
			{ onConflict: 'halaman' }
		);
		if (error) galat = pesanGalatSupabase(error);
	}
	if (galat) {
		_waqafMem.delete(p);
		throw new Error(galat);
	}
	simpanPetaWaqafHalamanLokal(p, bersih);
	return { items: bersih, tersinkron: akses.jenis === 'siap' };
}

/** Daftar qari aktif susunan cabang, dari simpanan di perangkat. */
export function bacaDaftarQariAktif(): QariItem[] {
	if (!browser) return [...DAFTAR_QARI];
	try {
		const mentah = localStorage.getItem(KUNCI_QARI_CABANG);
		if (!mentah) return [...DAFTAR_QARI];
		const parsed = JSON.parse(mentah) as unknown;
		if (Array.isArray(parsed)) {
			return susunDaftarQari(parsed as Partial<QariItem>[]);
		}
		if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { qari?: unknown }).qari)) {
			return susunDaftarQari((parsed as { qari: Partial<QariItem>[] }).qari);
		}
		return [...DAFTAR_QARI];
	} catch {
		return [...DAFTAR_QARI];
	}
}

// ── Riwayat Terakhir Dibaca, Penanda Ayat, Riwayat Cari & Pengaturan Baca ──

export function bacaRecentPages(): RiwayatHalaman[] {
	if (!browser) return [];
	try {
		const arr = JSON.parse(localStorage.getItem(KEY_RECENT) || '[]') as unknown;
		return Array.isArray(arr) ? (arr as RiwayatHalaman[]) : [];
	} catch {
		return [];
	}
}

export function catatRecentPage(item: Omit<RiwayatHalaman, 'ts'>): void {
	if (!browser) return;
	const p = Math.trunc(Number(item.halaman) || 0);
	if (p < 1 || p > 604) return;
	const daftar = bacaRecentPages().filter((x) => x.halaman !== p);
	daftar.unshift({
		halaman: p,
		surahNama: item.surahNama || '',
		surahArab: item.surahArab || '',
		juz: Number(item.juz) || 1,
		ts: Date.now()
	});
	try {
		localStorage.setItem(KEY_RECENT, JSON.stringify(daftar.slice(0, 5)));
	} catch {
		// Abaikan bila penuh
	}
}

export function bacaBookmarks(): PenandaAyat[] {
	if (!browser) return [];
	try {
		const arr = JSON.parse(localStorage.getItem(KEY_BOOKMARK) || '[]') as unknown;
		return Array.isArray(arr) ? (arr as PenandaAyat[]) : [];
	} catch {
		return [];
	}
}

export function toggleBookmark(item: {
	surah: number;
	ayat: number;
	halaman: number;
	surahNama: string;
	surahArab: string;
}): { added: boolean; list: PenandaAyat[] } {
	const key = `${item.surah}:${item.ayat}`;
	const list = bacaBookmarks();
	const idx = list.findIndex((b) => b.key === key);
	let added = false;
	if (idx >= 0) {
		list.splice(idx, 1);
	} else {
		list.unshift({
			key,
			surah: Number(item.surah),
			ayat: Number(item.ayat),
			halaman: Number(item.halaman),
			surahNama: item.surahNama || '',
			surahArab: item.surahArab || '',
			ts: Date.now()
		});
		added = true;
	}
	if (browser) {
		try {
			localStorage.setItem(KEY_BOOKMARK, JSON.stringify(list.slice(0, 100)));
		} catch {
			// Abaikan bila penuh
		}
	}
	return { added, list };
}

export function bacaRiwayatCari(): string[] {
	if (!browser) return [];
	try {
		const arr = JSON.parse(localStorage.getItem(KEY_RIWAYAT_CARI) || '[]') as unknown;
		return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string') : [];
	} catch {
		return [];
	}
}

export function catatRiwayatCari(teks: string): string[] {
	const bersih = teks.trim();
	if (!bersih || bersih.length < 2) return bacaRiwayatCari();
	const daftar = [bersih, ...bacaRiwayatCari().filter((x) => x.toLowerCase() !== bersih.toLowerCase())].slice(
		0,
		8
	);
	if (browser) {
		try {
			localStorage.setItem(KEY_RIWAYAT_CARI, JSON.stringify(daftar));
		} catch {
			// Abaikan
		}
	}
	return daftar;
}

export function hapusRiwayatCari(teks: string): string[] {
	const daftar = bacaRiwayatCari().filter((x) => x !== teks);
	if (browser) {
		try {
			localStorage.setItem(KEY_RIWAYAT_CARI, JSON.stringify(daftar));
		} catch {
			// Abaikan
		}
	}
	return daftar;
}

const PREFS_BAWAAN: PengaturanBacaQuran = {
	tampilWaqaf: true,
	qari: DAFTAR_QARI[0]!.id,
	temaKertas: 'auto',
	layarMenyala: false
};

export function bacaPrefsQuran(): PengaturanBacaQuran {
	if (!browser) return { ...PREFS_BAWAAN };
	try {
		const mentah = JSON.parse(localStorage.getItem(KEY_PREFS) || '{}') as Partial<
			Omit<PengaturanBacaQuran, 'temaKertas'> & { temaKertas?: string }
		>;
		const temaRaw = mentah.temaKertas;
		const temaKertas: PengaturanBacaQuran['temaKertas'] =
			temaRaw === 'gelap'
				? 'gelap'
				: temaRaw === 'kertas' || temaRaw === 'terang'
					? 'kertas'
					: 'auto';
		return {
			tampilWaqaf: typeof mentah.tampilWaqaf === 'boolean' ? mentah.tampilWaqaf : PREFS_BAWAAN.tampilWaqaf,
			qari: typeof mentah.qari === 'string' && mentah.qari ? mentah.qari : PREFS_BAWAAN.qari,
			temaKertas,
			layarMenyala: typeof mentah.layarMenyala === 'boolean' ? mentah.layarMenyala : PREFS_BAWAAN.layarMenyala
		};
	} catch {
		return { ...PREFS_BAWAAN };
	}
}

export function simpanPrefsQuran(patch: Partial<PengaturanBacaQuran>): PengaturanBacaQuran {
	const next: PengaturanBacaQuran = { ...bacaPrefsQuran(), ...patch };
	if (browser) {
		try {
			localStorage.setItem(KEY_PREFS, JSON.stringify(next));
		} catch {
			// Abaikan
		}
	}
	return next;
}
