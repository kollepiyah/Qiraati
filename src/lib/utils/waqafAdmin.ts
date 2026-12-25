// Utilitas murni pengelolaan tanda waqaf cabang (normalisasi, garis belah, diff, undo/redo, riwayat),
// pengelolaan qari murottal, dan validasi akun pengurus. Semua fungsi inti bersifat PURE agar mudah diuji.

import {
	BATAS_HALAMAN_JUZ,
	JENIS_TANDA_WAQAF,
	KUNCI_PENGURUS,
	KUNCI_QARI,
	KUNCI_WAQAF_RIWAYAT,
	KUNCI_WAQAF_TERBIT,
	PENGURUS_BAWAAN,
	QARI_BAWAAN,
	RIWAYAT_WAQAF_BAWAAN,
	URL_GAMBAR_MUSHAF_BASIS,
	VERSI_GAMBAR_MUSHAF,
	WAQAF_BAWAAN,
	type AkunPengurusItem,
	type JenisWaqaf,
	type PeranPengurus,
	type PetaWaqaf,
	type QariItem,
	type RiwayatWaqafItem,
	type TandaWaqaf
} from '#lib/data/waqafBawaan';
import {
	bangunEmailAuthAmanah,
	bersihkanUsername,
	tampilUsernameAmanah
} from '#lib/supabase/pemetaan';

export interface GarisWaqaf {
	id: string;
	ids: string[];
	jenis: JenisWaqaf;
	x1: number;
	x2: number;
	y: number;
	belah?: {
		kiri: JenisWaqaf;
		kanan: 'ibtida';
	};
}

export interface DiffWaqaf {
	ditambah: TandaWaqaf[];
	diganti: Array<{ lama: TandaWaqaf; baru: TandaWaqaf }>;
	dihapus: TandaWaqaf[];
	total: number;
}

export interface HasilGabung {
	tanda: TandaWaqaf[];
	/** Id tanda yang diubah dua orang dengan hasil berbeda */
	bentrok: string[];
}

export interface RingkasanDiffSemua {
	totalPerubahan: number;
	halamanBerubah: number[];
	rincianPerHalaman: Record<string, DiffWaqaf>;
}

const POLA_FOLDER_QARI = /^[A-Za-z0-9][A-Za-z0-9_.-]{2,79}$/;
const POLA_SUREL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalisasiHalaman(halaman: number): number {
	const n = Math.trunc(Number(halaman) || 1);
	return Math.min(604, Math.max(1, n));
}

export function urlGambarMushaf(halaman: number): string {
	const p = normalisasiHalaman(halaman);
	return `${URL_GAMBAR_MUSHAF_BASIS}/${String(p).padStart(3, '0')}.webp?v=${VERSI_GAMBAR_MUSHAF}`;
}

export function perkiraanJuz(halaman: number): number {
	const p = normalisasiHalaman(halaman);
	let juz = 1;
	for (const b of BATAS_HALAMAN_JUZ) {
		if (p >= b.hal) juz = b.juz;
		else break;
	}
	return juz;
}

/**
 * Normalisasi satu tanda koordinat persen (0..100). Aturan identik dengan Ammu quranWaqaf.js:
 * x1 <= x2, lebar minimum diperluas agar tetap terlihat, dibulatkan ke 2 desimal.
 */
export function bersihkanTandaWaqaf(item: Partial<TandaWaqaf> | null | undefined): TandaWaqaf | null {
	if (!item || typeof item !== 'object') return null;
	const jenisRaw = String(item.jenis || '').toLowerCase() as JenisWaqaf;
	if (!JENIS_TANDA_WAQAF[jenisRaw]) return null;

	const x1Num = Number(item.x1);
	const x2Num = Number(item.x2);
	const yNum = Number(item.y);
	if (!Number.isFinite(x1Num) || !Number.isFinite(x2Num) || !Number.isFinite(yNum)) return null;

	let x1 = Math.min(100, Math.max(0, x1Num));
	let x2 = Math.min(100, Math.max(0, x2Num));
	const y = Math.min(100, Math.max(0, yNum));
	if (x1 > x2) [x1, x2] = [x2, x1];

	if (x2 - x1 < 0.8) {
		const tengah = (x1 + x2) / 2;
		x1 = Math.max(0, tengah - 1.5);
		x2 = Math.min(100, tengah + 1.5);
	}

	x1 = Math.round(x1 * 100) / 100;
	x2 = Math.round(x2 * 100) / 100;
	const yFix = Math.round(y * 100) / 100;
	const id = String(item.id || `xy:${x1}-${x2}@${yFix}:${jenisRaw}`).trim();

	return { id, jenis: jenisRaw, x1, x2, y: yFix };
}

export function bersihkanDaftarTanda(daftar: Array<Partial<TandaWaqaf>> | null | undefined): TandaWaqaf[] {
	if (!Array.isArray(daftar)) return [];
	const hasil: TandaWaqaf[] = [];
	const idTerpakai = new Set<string>();
	for (const item of daftar) {
		const bersih = bersihkanTandaWaqaf(item);
		if (!bersih || idTerpakai.has(bersih.id)) continue;
		idTerpakai.add(bersih.id);
		hasil.push(bersih);
	}
	return hasil;
}

function rentangSama(a: TandaWaqaf, b: TandaWaqaf): boolean {
	return Math.abs(a.x1 - b.x1) <= 0.5 && Math.abs(a.x2 - b.x2) <= 0.5 && Math.abs(a.y - b.y) <= 0.6;
}

/** Jenis dan letaknya sama; selisih pembulatan tidak dihitung sebagai perubahan. */
export function tandaSama(a: TandaWaqaf | undefined, b: TandaWaqaf | undefined): boolean {
	if (!a || !b) return !a && !b;
	return (
		a.jenis === b.jenis &&
		Math.abs(a.x1 - b.x1) <= 0.01 &&
		Math.abs(a.x2 - b.x2) <= 0.01 &&
		Math.abs(a.y - b.y) <= 0.01
	);
}

/**
 * Susun tanda halaman menjadi garis siap gambar. Menggabungkan pasangan Waqaf/Waqaf+Ibtida'
 * dan Ibtida' pada rentang koordinat yang sama menjadi satu garis belah 2 warna (kiri=Waqaf, kanan=Ibtida').
 */
export function susunGarisWaqaf(itemsHalaman: TandaWaqaf[] = []): GarisWaqaf[] {
	const tanda = bersihkanDaftarTanda(itemsHalaman);
	const pasangan = new Map<string, TandaWaqaf>();
	const terpakai = new Set<string>();

	for (const t of tanda) {
		if (JENIS_TANDA_WAQAF[t.jenis].rata !== 'left') continue;
		const ib = tanda.find((o) => o.jenis === 'ibtida' && !terpakai.has(o.id) && rentangSama(t, o));
		if (!ib) continue;
		terpakai.add(t.id);
		terpakai.add(ib.id);
		pasangan.set(t.id, ib);
	}

	const keluar: GarisWaqaf[] = [];
	for (const t of tanda) {
		const ib = pasangan.get(t.id);
		if (ib) {
			keluar.push({
				id: `${t.id}|${ib.id}`,
				ids: [t.id, ib.id],
				jenis: t.jenis,
				x1: t.x1,
				x2: t.x2,
				y: t.y,
				belah: { kiri: t.jenis, kanan: 'ibtida' }
			});
		} else if (!terpakai.has(t.id)) {
			keluar.push({ ...t, ids: [t.id] });
		}
	}
	return keluar;
}

/** Bandingkan tanda terbitan dan draf pada satu halaman untuk ringkasan perubahan per tanda. */
export function hitungDiffWaqafHalaman(terbit: TandaWaqaf[] = [], draf: TandaWaqaf[] = []): DiffWaqaf {
	const awal = bersihkanDaftarTanda(terbit);
	const kini = bersihkanDaftarTanda(draf);
	const petaAwal = new Map(awal.map((t) => [t.id, t]));
	const petaKini = new Map(kini.map((t) => [t.id, t]));

	const ditambah: TandaWaqaf[] = [];
	const diganti: Array<{ lama: TandaWaqaf; baru: TandaWaqaf }> = [];
	const dihapus: TandaWaqaf[] = [];

	for (const t of kini) {
		const lama = petaAwal.get(t.id);
		if (!lama) {
			ditambah.push(t);
		} else if (!tandaSama(lama, t)) {
			diganti.push({ lama, baru: t });
		}
	}

	for (const t of awal) {
		if (!petaKini.has(t.id)) dihapus.push(t);
	}

	return {
		ditambah,
		diganti,
		dihapus,
		total: ditambah.length + diganti.length + dihapus.length
	};
}

export function isiHalamanSama(a: TandaWaqaf[] = [], b: TandaWaqaf[] = []): boolean {
	return hitungDiffWaqafHalaman(a, b).total === 0;
}

/**
 * Menyatukan suntingan saya dengan keadaan terbaru milik orang lain, tanda demi tanda. Dibanding menulis
 * satu halaman utuh, cara ini tidak menghapus tanda yang baru dipasang orang lain di halaman yang sama.
 */
export function gabungkanSuntingan(
	dasar: TandaWaqaf[],
	saya: TandaWaqaf[],
	terbaru: TandaWaqaf[],
	utamakan: 'saya' | 'terbaru'
): HasilGabung {
	const petaDasar = new Map(bersihkanDaftarTanda(dasar).map((t) => [t.id, t]));
	const petaSaya = new Map(bersihkanDaftarTanda(saya).map((t) => [t.id, t]));
	const petaTerbaru = new Map(bersihkanDaftarTanda(terbaru).map((t) => [t.id, t]));
	const tanda: TandaWaqaf[] = [];
	const bentrok: string[] = [];

	for (const id of new Set([...petaTerbaru.keys(), ...petaSaya.keys(), ...petaDasar.keys()])) {
		const awal = petaDasar.get(id);
		const milikSaya = petaSaya.get(id);
		const milikTerbaru = petaTerbaru.get(id);

		let pilihan = milikTerbaru;
		if (!tandaSama(awal, milikSaya)) {
			if (tandaSama(awal, milikTerbaru)) {
				pilihan = milikSaya;
			} else if (!tandaSama(milikSaya, milikTerbaru)) {
				bentrok.push(id);
				if (utamakan === 'saya') pilihan = milikSaya;
			}
		}
		if (!pilihan) continue;

		// Dua orang memasang tanda yang sama di kata yang sama: cukup satu yang tampil
		const tambahanSaya = !awal && !milikTerbaru;
		const kembar = tanda.some((t) => t.jenis === pilihan.jenis && rentangSama(t, pilihan));
		if (!(tambahanSaya && kembar)) tanda.push(pilihan);
	}
	return { tanda, bentrok };
}

/** Urungkan dan Ulangi ikut pindah ke isi terbaru, supaya tidak menghapus tanda milik orang lain. */
export function geserTumpukan(
	tumpukan: TandaWaqaf[][],
	dasar: TandaWaqaf[],
	terbaru: TandaWaqaf[]
): TandaWaqaf[][] {
	return tumpukan.map((isi) => gabungkanSuntingan(dasar, isi, terbaru, 'saya').tanda);
}

export function hitungDiffSemuaHalaman(terbit: PetaWaqaf, draf: PetaWaqaf): RingkasanDiffSemua {
	const kunciSet = new Set([...Object.keys(terbit), ...Object.keys(draf)]);
	const rincianPerHalaman: Record<string, DiffWaqaf> = {};
	const halamanBerubah: number[] = [];
	let totalPerubahan = 0;

	for (const k of kunciSet) {
		const diff = hitungDiffWaqafHalaman(terbit[k] ?? [], draf[k] ?? []);
		if (diff.total > 0) {
			rincianPerHalaman[k] = diff;
			halamanBerubah.push(Number(k));
			totalPerubahan += diff.total;
		}
	}

	halamanBerubah.sort((a, b) => a - b);
	return { totalPerubahan, halamanBerubah, rincianPerHalaman };
}

export function ringkasTeksDiff(diff: DiffWaqaf): string {
	const bagian: string[] = [];
	if (diff.ditambah.length) bagian.push(`${diff.ditambah.length} ditambah`);
	if (diff.diganti.length) bagian.push(`${diff.diganti.length} diganti`);
	if (diff.dihapus.length) bagian.push(`${diff.dihapus.length} dihapus`);
	return bagian.join(', ');
}

/** Tumpukan Undo/Redo murni (batas default 50 langkah agar ringan di memori). */
export function dorongTumpukanUndo<T>(tumpukan: T[], kondisiSebelum: T, batas = 50): T[] {
	const salinan = [...tumpukan, structuredClone(kondisiSebelum)];
	return salinan.length > batas ? salinan.slice(salinan.length - batas) : salinan;
}

export function lakukanUndo<T>(
	undoStack: T[],
	redoStack: T[],
	kondisiKini: T
): { kondisi: T; undo: T[]; redo: T[] } | null {
	if (undoStack.length === 0) return null;
	const undoBaru = undoStack.slice(0, -1);
	const kondisiBaru = structuredClone(undoStack[undoStack.length - 1]!);
	const redoBaru = [...redoStack, structuredClone(kondisiKini)];
	return { kondisi: kondisiBaru, undo: undoBaru, redo: redoBaru };
}

export function lakukanRedo<T>(
	undoStack: T[],
	redoStack: T[],
	kondisiKini: T
): { kondisi: T; undo: T[]; redo: T[] } | null {
	if (redoStack.length === 0) return null;
	const redoBaru = redoStack.slice(0, -1);
	const kondisiBaru = structuredClone(redoStack[redoStack.length - 1]!);
	const undoBaru = [...undoStack, structuredClone(kondisiKini)];
	return { kondisi: kondisiBaru, undo: undoBaru, redo: redoBaru };
}

/** Nomor halaman dan bagian acak ikut masuk: banyak halaman bisa terbit pada milidetik yang sama. */
export function idRiwayatBaru(halaman: number, kini = Date.now()): string {
	const acak = Math.random().toString(36).slice(2, 7);
	return `rev-${kini.toString(36)}-${normalisasiHalaman(halaman)}-${acak}`;
}

export function buatEntriRiwayat(params: {
	halaman: number;
	oleh: string;
	ringkas: string;
	catatan: string;
	snapshot: TandaWaqaf[];
	id?: string;
	kini?: number;
}): RiwayatWaqafItem {
	const kini = params.kini ?? Date.now();
	return {
		id: params.id || idRiwayatBaru(params.halaman, kini),
		halaman: normalisasiHalaman(params.halaman),
		oleh: params.oleh.trim() || 'Amanah Cabang',
		waktu: `${new Date(kini).toLocaleString('id-ID', {
			day: 'numeric',
			month: 'short',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
			timeZone: 'Asia/Jakarta'
		})} WIB`,
		ringkas: params.ringkas.trim() || 'Pembaruan tanda waqaf',
		catatan: params.catatan.trim(),
		snapshot: bersihkanDaftarTanda(params.snapshot),
		aktif: false
	};
}

/** Entri baru di atas; entri ber-id sama diganti, karena satu rangkaian suntingan memakai satu baris. */
export function sisipkanRiwayat(
	riwayatLama: RiwayatWaqafItem[],
	entriBaru: RiwayatWaqafItem[],
	batas = 80
): RiwayatWaqafItem[] {
	const idBaru = new Set(entriBaru.map((r) => r.id));
	return [...entriBaru, ...riwayatLama.filter((r) => !idBaru.has(r.id))].slice(0, batas);
}

/** "Versi terbit saat ini" dihitung dari isi yang tayang; penanda tersimpan bisa basi bila gagal dicatat. */
export function tandaiVersiTerbit(
	riwayat: RiwayatWaqafItem[],
	terbit: PetaWaqaf
): RiwayatWaqafItem[] {
	const sudahKetemu = new Set<number>();
	return riwayat.map((r) => {
		const aktif =
			!sudahKetemu.has(r.halaman) && isiHalamanSama(r.snapshot, terbit[String(r.halaman)]);
		if (aktif) sudahKetemu.add(r.halaman);
		return r.aktif === aktif ? r : { ...r, aktif };
	});
}

/** Pulihkan snapshot riwayat sebagai daftar tanda baru (siap dimuat menjadi draf untuk diperiksa). */
export function pulihkanSnapshotRiwayat(
	riwayat: RiwayatWaqafItem[],
	idRiwayat: string
): { halaman: number; tanda: TandaWaqaf[]; entri: RiwayatWaqafItem } | null {
	const entri = riwayat.find((r) => r.id === idRiwayat);
	if (!entri) return null;
	return {
		halaman: normalisasiHalaman(entri.halaman),
		tanda: bersihkanDaftarTanda(entri.snapshot),
		entri
	};
}

// ── Utilitas Qari Murottal & Pengurus Cabang ──

export function urlAudioContohQari(qariId: string): string {
	const id = String(qariId || '').trim();
	if (!POLA_FOLDER_QARI.test(id)) return '';
	return `https://everyayah.com/data/${id}/001001.mp3`;
}

export function validasiQariBaru(
	daftarLama: QariItem[],
	masukan: { id: string; nama: string }
): { daftar?: QariItem[]; galat?: string } {
	const idBersih = String(masukan.id || '').trim();
	const namaBersih = String(masukan.nama || '').trim().slice(0, 60);
	if (!namaBersih) return { galat: 'Nama qari yang tampil wajib diisi.' };
	if (!POLA_FOLDER_QARI.test(idBersih)) {
		return { galat: 'Nama folder audio tidak sah (huruf, angka, _ . - dengan panjang 3 sampai 80 karakter).' };
	}
	if (daftarLama.some((q) => q.id.toLowerCase() === idBersih.toLowerCase())) {
		return { galat: 'Qari dengan nama folder audio ini sudah ada di daftar.' };
	}
	return {
		daftar: [...daftarLama, { id: idBersih, nama: namaBersih, aktif: true, bawaan: false }]
	};
}

export function geserUrutan<T>(daftar: T[], indeks: number, arah: -1 | 1): T[] {
	const tujuan = indeks + arah;
	if (indeks < 0 || indeks >= daftar.length || tujuan < 0 || tujuan >= daftar.length) {
		return [...daftar];
	}
	const hasil = [...daftar];
	const sementara = hasil[indeks]!;
	hasil[indeks] = hasil[tujuan]!;
	hasil[tujuan] = sementara;
	return hasil;
}

export function validasiPengurusBaru(
	daftarLama: AkunPengurusItem[],
	masukan: { nama: string; surel: string; peran: PeranPengurus }
): { daftar?: AkunPengurusItem[]; galat?: string } {
	const nama = String(masukan.nama || '').trim();
	const mentah = String(masukan.surel || '').trim().toLowerCase();
	if (!nama) return { galat: 'Nama amanah wajib diisi.' };

	const surel = bangunEmailAuthAmanah(mentah);
	if (!surel) {
		return {
			galat:
				'Masukkan username yang sah (huruf, angka, titik, garis bawah, atau tanda hubung, minimal 2 karakter).'
		};
	}
	const username = mentah.includes('@') ? tampilUsernameAmanah(surel) : bersihkanUsername(mentah);
	if (
		daftarLama.some((p) => {
			const uLama = p.username ? bersihkanUsername(p.username) : tampilUsernameAmanah(p.surel);
			return p.surel.toLowerCase() === surel || (Boolean(username) && uLama === username);
		})
	) {
		return { galat: 'Username atau akun ini sudah terdaftar dalam daftar amanah.' };
	}
	return {
		daftar: [
			...daftarLama,
			{
				id: `adm-${Date.now().toString(36)}`,
				nama,
				username,
				surel,
				peran: masukan.peran,
				status: 'menunggu',
				akunSaya: false
			}
		]
	};
}

// ── Baca & Tulis Penyimpanan Lokal Aman (tanpa menyentuh server produksi) ──

function bisaPakaiStorage(): boolean {
	return typeof localStorage !== 'undefined';
}

/**
 * Tanda terbitan yang tersimpan di perangkat. Begitu simpanan ada, isinya dipakai apa adanya: halaman yang
 * tidak tercantum memang kosong, jadi tidak diisi ulang dari bawaan (tanda yang sudah dihapus akan muncul lagi).
 */
export function muatWaqafTerbitLokal(): PetaWaqaf {
	if (!bisaPakaiStorage()) return structuredClone(WAQAF_BAWAAN);
	try {
		const mentah = localStorage.getItem(KUNCI_WAQAF_TERBIT);
		if (!mentah) return structuredClone(WAQAF_BAWAAN);
		const parsed = JSON.parse(mentah) as Record<string, unknown>;
		if (!parsed || typeof parsed !== 'object') return structuredClone(WAQAF_BAWAAN);
		const hasil: PetaWaqaf = {};
		for (const [k, v] of Object.entries(parsed)) {
			if (Array.isArray(v)) {
				hasil[String(normalisasiHalaman(Number(k)))] = bersihkanDaftarTanda(v as Partial<TandaWaqaf>[]);
			}
		}
		return hasil;
	} catch {
		return structuredClone(WAQAF_BAWAAN);
	}
}

export function simpanWaqafTerbitLokal(peta: PetaWaqaf): void {
	if (!bisaPakaiStorage()) return;
	try {
		const bersih: PetaWaqaf = {};
		for (const [k, v] of Object.entries(peta)) {
			bersih[String(normalisasiHalaman(Number(k)))] = bersihkanDaftarTanda(v);
		}
		localStorage.setItem(KUNCI_WAQAF_TERBIT, JSON.stringify(bersih));
	} catch {
		// Abaikan bila penyimpanan perangkat penuh
	}
}

/** Mengganti satu halaman saja; halaman lain ikut ditulis supaya simpanan perangkat selalu utuh. */
export function simpanHalamanTerbitLokal(halaman: number, tanda: TandaWaqaf[]): void {
	const peta = muatWaqafTerbitLokal();
	peta[String(normalisasiHalaman(halaman))] = tanda;
	simpanWaqafTerbitLokal(peta);
}

export function muatRiwayatWaqafLokal(): RiwayatWaqafItem[] {
	if (!bisaPakaiStorage()) return structuredClone(RIWAYAT_WAQAF_BAWAAN);
	try {
		const mentah = localStorage.getItem(KUNCI_WAQAF_RIWAYAT);
		if (!mentah) return structuredClone(RIWAYAT_WAQAF_BAWAAN);
		const parsed = JSON.parse(mentah) as RiwayatWaqafItem[];
		return Array.isArray(parsed) ? parsed : structuredClone(RIWAYAT_WAQAF_BAWAAN);
	} catch {
		return structuredClone(RIWAYAT_WAQAF_BAWAAN);
	}
}

export function simpanRiwayatWaqafLokal(daftar: RiwayatWaqafItem[]): void {
	if (!bisaPakaiStorage()) return;
	try {
		localStorage.setItem(KUNCI_WAQAF_RIWAYAT, JSON.stringify(daftar));
	} catch {
		// Abaikan bila penyimpanan perangkat penuh
	}
}

export function muatQariLokal(): QariItem[] {
	if (!bisaPakaiStorage()) return structuredClone(QARI_BAWAAN);
	try {
		const mentah = localStorage.getItem(KUNCI_QARI);
		if (!mentah) return structuredClone(QARI_BAWAAN);
		const parsed = JSON.parse(mentah) as QariItem[];
		if (!Array.isArray(parsed) || parsed.length === 0) return structuredClone(QARI_BAWAAN);
		return parsed
			.filter((q) => q && typeof q.id === 'string' && typeof q.nama === 'string')
			.map((q) => ({
				id: q.id,
				nama: q.nama,
				aktif: q.aktif !== false,
				bawaan: QARI_BAWAAN.some((b) => b.id === q.id)
			}));
	} catch {
		return structuredClone(QARI_BAWAAN);
	}
}

export function simpanQariLokal(daftar: QariItem[]): void {
	if (!bisaPakaiStorage()) return;
	try {
		// Simpan sesuai kontrak Worker 1: { id, nama, aktif }
		const ringkas = daftar.map((q) => ({ id: q.id, nama: q.nama, aktif: Boolean(q.aktif) }));
		localStorage.setItem(KUNCI_QARI, JSON.stringify(ringkas));
	} catch {
		// Abaikan bila penyimpanan perangkat penuh
	}
}

const PETA_PERAN_LAMA: Record<string, PeranPengurus> = {
	Ketua: 'Amanah Tashih',
	'Tim Tashih': 'Amanah Tashih',
	Sekretaris: 'Amanah Sekretaris',
	Pengurus: 'Operator Cabang',
	'Amanah Tashih': 'Amanah Tashih',
	'Amanah Buku': 'Amanah Buku',
	'Amanah Metodologi': 'Amanah Metodologi',
	'Amanah Sekretaris': 'Amanah Sekretaris',
	'Operator Cabang': 'Operator Cabang'
};

export function muatPengurusLokal(): AkunPengurusItem[] {
	if (!bisaPakaiStorage()) return structuredClone(PENGURUS_BAWAAN);
	try {
		const mentah = localStorage.getItem(KUNCI_PENGURUS);
		if (!mentah) return structuredClone(PENGURUS_BAWAAN);
		const parsed = JSON.parse(mentah) as Array<Omit<AkunPengurusItem, 'peran'> & { peran: string }>;
		if (!Array.isArray(parsed) || parsed.length === 0) return structuredClone(PENGURUS_BAWAAN);
		return parsed.map((p) => ({
			...p,
			peran: PETA_PERAN_LAMA[p.peran] ?? 'Operator Cabang'
		}));
	} catch {
		return structuredClone(PENGURUS_BAWAAN);
	}
}

export function simpanPengurusLokal(daftar: AkunPengurusItem[]): void {
	if (!bisaPakaiStorage()) return;
	try {
		localStorage.setItem(KUNCI_PENGURUS, JSON.stringify(daftar));
	} catch {
		// Abaikan bila penyimpanan perangkat penuh
	}
}
