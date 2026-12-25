// Fungsi pure satu sumber untuk pemetaan baris database Supabase (snake_case)
// <-> model domain TypeScript iQiraati (camelCase) serta penerjemah galat ramah Bahasa Indonesia.

import type {
	AgendaItem,
	AlbumDokumentasi,
	ArtikelItem,
	FotoAlbum,
	ReferensiArtikel
} from '#lib/data/konten';
import type {
	AkunPengurusItem,
	PeranPengurus,
	PetaWaqaf,
	QariItem,
	RiwayatWaqafItem,
	TandaWaqaf
} from '#lib/data/waqafBawaan';
import { bersihkanTandaWaqaf } from '#lib/utils/waqafAdmin';

export interface BarisAgendaDb {
	id: string;
	judul: string;
	mulai: string;
	akhir: string;
	jam: string | null;
	tempat: string | null;
	peserta: string | null;
	catatan: string | null;
	jenis: string;
	korcam: string | null;
}

export interface BarisArtikelDb {
	id: string;
	slug: string;
	judul: string;
	kategori: string | null;
	tanggal: string;
	waktu_baca: string | null;
	ringkasan: string | null;
	isi: unknown;
	isi_html: string | null;
	penulis: string | null;
	penulis_keterangan: string | null;
	penulis_foto_url: string | null;
	gambar_url: string | null;
	unggulan: boolean | null;
	referensi: unknown;
	ringkas_daftar: unknown;
	tautan_terkait: unknown;
	status: string | null;
}

export interface BarisAlbumDb {
	slug: string;
	judul: string;
	kategori: string | null;
	tanggal_mulai: string;
	tanggal_akhir: string;
	tempat: string | null;
	ringkasan: string | null;
	sampul_url: string | null;
	warna_sampul: string | null;
	foto: unknown;
}

export interface BarisWaqafHalamanDb {
	halaman: number;
	tanda: unknown;
	diperbarui_pada?: string;
	diperbarui_oleh?: string | null;
}

export interface BarisWaqafRiwayatDb {
	id: string;
	halaman: number;
	oleh: string;
	waktu: string;
	ringkas: string;
	catatan: string | null;
	snapshot: unknown;
	aktif: boolean | null;
}

export interface BarisQariDb {
	id: string;
	nama: string;
	aktif: boolean | null;
	bawaan: boolean | null;
	urutan: number | null;
}

export const DOMAIN_EMAIL_AMANAH = '@iqiraati.local';
const POLA_USERNAME_SAH = /^[a-z0-9][a-z0-9._-]{1,39}$/;

/** Membersihkan masukan username (huruf kecil, tanpa spasi/simbol selain . _ -). */
export function bersihkanUsername(masukan: string): string {
	return String(masukan || '')
		.trim()
		.toLowerCase()
		.replace(/^@+/, '')
		.replace(/[^a-z0-9._-]/g, '');
}

/**
 * Mengubah username polos menjadi alamat Auth internal (`<username>@iqiraati.local`),
 * menyamai pola `@ammu.local` di Ammu. Masukan yang sudah berupa surel lengkap tetap diterima.
 */
export function bangunEmailAuthAmanah(masukan: string): string {
	const mentah = String(masukan || '').trim().toLowerCase();
	if (!mentah) return '';
	if (mentah.includes('@')) {
		return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mentah) ? mentah : '';
	}
	const bersih = bersihkanUsername(mentah);
	if (!POLA_USERNAME_SAH.test(bersih)) return '';
	return `${bersih}${DOMAIN_EMAIL_AMANAH}`;
}

/** Menampilkan username bersih bila memakai domain internal `@iqiraati.local`. */
export function tampilUsernameAmanah(emailAtauUsername: string): string {
	const mentah = String(emailAtauUsername || '').trim().toLowerCase();
	if (!mentah) return '';
	if (mentah.endsWith(DOMAIN_EMAIL_AMANAH)) {
		return mentah.slice(0, -DOMAIN_EMAIL_AMANAH.length);
	}
	return mentah;
}

export interface BarisAmanahDb {
	id: string;
	user_id?: string | null;
	nama: string;
	username?: string | null;
	surel: string;
	peran: string | null;
	status: string | null;
}

const KATEGORI_ALBUM_SAH = new Set<AlbumDokumentasi['kategori']>([
	'Pembinaan',
	'Tashih',
	'Pelatihan',
	'Rapat'
]);

const WARNA_SAMPUL_SAH = new Set<FotoAlbum['warnaContoh']>([
	'tembaga',
	'cokelat',
	'midnight',
	'slate',
	'krem',
	'pasir'
]);

const PERAN_AMANAH_SAH = new Set<PeranPengurus>([
	'Amanah Tashih',
	'Amanah Buku',
	'Amanah Metodologi',
	'Amanah Sekretaris',
	'Operator Cabang'
]);

/** Mendeteksi galat tabel/fungsi belum tersedia karena migrasi SQL belum dijalankan di Supabase. */
export function tabelBelumSiap(err: unknown): boolean {
	if (!err || typeof err !== 'object') return false;
	const rec = err as { code?: unknown; message?: unknown; details?: unknown };
	const code = String(rec.code ?? '');
	const msg = `${String(rec.message ?? '')} ${String(rec.details ?? '')}`.toLowerCase();
	if (code === '42P01' || code === '42883' || code === 'PGRST205' || code === 'PGRST202') {
		return true;
	}
	return (
		msg.includes('could not find the table') ||
		msg.includes('could not find the function') ||
		msg.includes('does not exist')
	);
}

/** Menerjemahkan galat Supabase/PostgREST/Auth menjadi kalimat Bahasa Indonesia yang ramah. */
export function pesanGalatSupabase(
	err: unknown,
	bawaan = 'Perubahan belum tersimpan ke Supabase.'
): string {
	if (!err) return bawaan;
	if (tabelBelumSiap(err)) {
		return 'Skema tabel Supabase belum terpasang. Jalankan migrasi SQL awal di Supabase terlebih dahulu.';
	}
	const rec = typeof err === 'object' ? (err as { code?: unknown; message?: unknown }) : null;
	const code = String(rec?.code ?? '');
	const msg = String(rec?.message ?? (typeof err === 'string' ? err : '')).trim();
	const rendah = msg.toLowerCase();

	if (rendah.includes('invalid login credentials')) {
		return 'Username atau kata sandi Amanah Cabang belum sesuai.';
	}
	if (rendah.includes('email not confirmed')) {
		return 'Surel akun ini belum dikonfirmasi di Supabase Auth.';
	}
	if (rendah.includes('too many requests') || rendah.includes('rate limit')) {
		return 'Terlalu banyak percobaan masuk. Tunggu beberapa saat lalu coba lagi.';
	}
	if (
		code === '42501' ||
		rendah.includes('row-level security') ||
		rendah.includes('permission denied')
	) {
		return 'Akun Anda belum terdaftar sebagai Amanah Cabang aktif untuk menyimpan perubahan ini.';
	}
	if (code === '23505' || rendah.includes('duplicate key')) {
		return 'Data dengan identitas atau alamat tautan tersebut sudah ada.';
	}
	// Safari menyebutnya "Load failed"
	if (/failed to fetch|load failed|network/.test(rendah)) {
		return 'Sambungan ke layanan data sedang terputus. Periksa internet lalu coba lagi.';
	}
	return msg || bawaan;
}

/**
 * RLS menolak hapus dan ubah tanpa galat (0 baris berubah), jadi baris yang kembali ikut diperiksa.
 * Pakai pada hasil `.delete()` / `.update()` yang diakhiri `.select(...)`.
 */
export function galatTanpaBaris(res: { data: unknown[] | null; error: unknown }): unknown {
	if (res.error) return res.error;
	if (res.data && res.data.length > 0) return null;
	return {
		message:
			'Database tidak mengubah apa pun. Muat ulang halaman; bila datanya masih ada, akun ini belum terdaftar sebagai Amanah Cabang aktif.'
	};
}

export function agendaDariBaris(row: BarisAgendaDb): AgendaItem {
	const jenis = row.jenis === 'korcam' ? 'korcam' : 'umum';
	return {
		id: String(row.id),
		judul: String(row.judul ?? ''),
		mulai: String(row.mulai).slice(0, 10),
		akhir: String(row.akhir || row.mulai).slice(0, 10),
		jam: String(row.jam ?? ''),
		tempat: String(row.tempat ?? ''),
		peserta: String(row.peserta ?? ''),
		catatan: String(row.catatan ?? ''),
		jenis,
		korcam: jenis === 'korcam' && row.korcam ? String(row.korcam) : undefined
	};
}

export function agendaKeBaris(item: AgendaItem): BarisAgendaDb {
	const jenis = item.jenis === 'korcam' ? 'korcam' : 'umum';
	return {
		id: item.id,
		judul: item.judul,
		mulai: item.mulai,
		akhir: item.akhir || item.mulai,
		jam: item.jam || '',
		tempat: item.tempat || '',
		peserta: item.peserta || '',
		catatan: item.catatan || '',
		jenis,
		korcam: jenis === 'korcam' ? (item.korcam?.trim() || null) : null
	};
}

export function artikelDariBaris(row: BarisArtikelDb): ArtikelItem {
	const isi = Array.isArray(row.isi)
		? row.isi.map((x) => String(x)).filter(Boolean)
		: [];
	const ringkasDaftar = Array.isArray(row.ringkas_daftar)
		? row.ringkas_daftar.map((x) => String(x)).filter(Boolean)
		: [];
	const referensi = Array.isArray(row.referensi)
		? (row.referensi as ReferensiArtikel[]).filter(
				(r) => r && typeof r === 'object' && typeof r.judul === 'string' && typeof r.url === 'string'
			)
		: [];
	const tt =
		row.tautan_terkait &&
		typeof row.tautan_terkait === 'object' &&
		typeof (row.tautan_terkait as { teks?: unknown }).teks === 'string' &&
		typeof (row.tautan_terkait as { href?: unknown }).href === 'string'
			? {
					teks: String((row.tautan_terkait as { teks: string }).teks),
					href: String((row.tautan_terkait as { href: string }).href)
				}
			: undefined;

	return {
		id: String(row.id),
		slug: String(row.slug),
		judul: String(row.judul ?? ''),
		kategori: String(row.kategori || 'Kajian'),
		tanggal: String(row.tanggal).slice(0, 10),
		waktuBaca: String(row.waktu_baca || '3 menit baca'),
		ringkasan: String(row.ringkasan ?? ''),
		isi,
		isiHtml: row.isi_html ? String(row.isi_html) : undefined,
		penulis: row.penulis ? String(row.penulis) : undefined,
		penulisKeterangan: row.penulis_keterangan ? String(row.penulis_keterangan) : undefined,
		penulisFotoUrl: row.penulis_foto_url ? String(row.penulis_foto_url) : undefined,
		gambarUrl: row.gambar_url ? String(row.gambar_url) : undefined,
		unggulan: Boolean(row.unggulan),
		referensi,
		ringkasDaftar,
		tautanTerkait: tt,
		status: row.status === 'terbit' ? 'terbit' : 'draf'
	};
}

export function artikelKeBaris(item: ArtikelItem): BarisArtikelDb {
	return {
		id: item.id || item.slug,
		slug: item.slug,
		judul: item.judul,
		kategori: item.kategori || 'Kajian',
		tanggal: item.tanggal,
		waktu_baca: item.waktuBaca || '3 menit baca',
		ringkasan: item.ringkasan || '',
		isi: Array.isArray(item.isi) ? item.isi : [],
		isi_html: item.isiHtml || '',
		penulis: item.penulis || null,
		penulis_keterangan: item.penulisKeterangan || null,
		penulis_foto_url: item.penulisFotoUrl || null,
		gambar_url: item.gambarUrl || null,
		unggulan: Boolean(item.unggulan),
		referensi: Array.isArray(item.referensi) ? item.referensi : [],
		ringkas_daftar: Array.isArray(item.ringkasDaftar) ? item.ringkasDaftar : [],
		tautan_terkait: item.tautanTerkait ?? null,
		status: item.status === 'terbit' ? 'terbit' : 'draf'
	};
}

export function albumDariBaris(row: BarisAlbumDb): AlbumDokumentasi {
	const kat = KATEGORI_ALBUM_SAH.has(row.kategori as AlbumDokumentasi['kategori'])
		? (row.kategori as AlbumDokumentasi['kategori'])
		: 'Pembinaan';
	const warna = WARNA_SAMPUL_SAH.has(row.warna_sampul as FotoAlbum['warnaContoh'])
		? (row.warna_sampul as FotoAlbum['warnaContoh'])
		: 'tembaga';
	const foto = Array.isArray(row.foto) ? (row.foto as FotoAlbum[]) : [];
	return {
		slug: String(row.slug),
		judul: String(row.judul ?? ''),
		kategori: kat,
		tanggalMulai: String(row.tanggal_mulai).slice(0, 10),
		tanggalAkhir: String(row.tanggal_akhir || row.tanggal_mulai).slice(0, 10),
		tempat: String(row.tempat ?? ''),
		ringkasan: String(row.ringkasan ?? ''),
		sampulUrl: String(row.sampul_url ?? ''),
		warnaSampul: warna,
		foto
	};
}

export function albumKeBaris(item: AlbumDokumentasi): BarisAlbumDb {
	return {
		slug: item.slug,
		judul: item.judul,
		kategori: item.kategori,
		tanggal_mulai: item.tanggalMulai,
		tanggal_akhir: item.tanggalAkhir || item.tanggalMulai,
		tempat: item.tempat || '',
		ringkasan: item.ringkasan || '',
		sampul_url: item.sampulUrl || '',
		warna_sampul: item.warnaSampul || 'tembaga',
		foto: Array.isArray(item.foto) ? item.foto : []
	};
}

export function qariDariBaris(row: BarisQariDb): QariItem {
	return {
		id: String(row.id),
		nama: String(row.nama),
		aktif: row.aktif !== false,
		bawaan: Boolean(row.bawaan)
	};
}

export function qariKeBaris(item: QariItem, urutan: number): BarisQariDb {
	return {
		id: item.id,
		nama: item.nama,
		aktif: Boolean(item.aktif),
		bawaan: Boolean(item.bawaan),
		urutan
	};
}

export function amanahDariBaris(row: BarisAmanahDb, surelAktif = ''): AkunPengurusItem {
	const peran = PERAN_AMANAH_SAH.has(row.peran as PeranPengurus)
		? (row.peran as PeranPengurus)
		: 'Amanah Tashih';
	const status: AkunPengurusItem['status'] =
		row.status === 'nonaktif'
			? 'nonaktif'
			: row.status === 'menunggu'
				? 'menunggu'
				: 'aktif';
	const surel = String(row.surel ?? '').trim().toLowerCase();
	const username = row.username
		? bersihkanUsername(String(row.username))
		: tampilUsernameAmanah(surel);
	const aktifBersih = surelAktif.trim().toLowerCase();
	const aktifUser = tampilUsernameAmanah(aktifBersih);
	const cocok =
		Boolean(aktifBersih) &&
		(surel === aktifBersih || (Boolean(username) && username === aktifUser));
	return {
		id: String(row.id),
		nama: String(row.nama ?? ''),
		username,
		surel,
		peran,
		status,
		akunSaya: cocok
	};
}

export function amanahKeBaris(item: AkunPengurusItem): BarisAmanahDb {
	const surel = bangunEmailAuthAmanah(item.surel || item.username || '') || item.surel.trim().toLowerCase();
	const username = item.username
		? bersihkanUsername(item.username)
		: tampilUsernameAmanah(surel);
	return {
		id: item.id,
		nama: item.nama.trim(),
		username,
		surel,
		peran: item.peran,
		status: item.status
	};
}

/** Halaman yang sengaja dikosongkan tetap dicatat sebagai [], supaya bedanya dengan "belum dimuat" jelas. */
export function petaWaqafDariBaris(rows: BarisWaqafHalamanDb[]): PetaWaqaf {
	const peta: PetaWaqaf = {};
	for (const row of rows) {
		const hal = Math.trunc(Number(row.halaman) || 0);
		if (hal < 1 || hal > 604) continue;
		const daftarMentah = Array.isArray(row.tanda) ? row.tanda : [];
		peta[String(hal)] = daftarMentah
			.map((t) => bersihkanTandaWaqaf(t as Partial<TandaWaqaf>))
			.filter((t): t is TandaWaqaf => t !== null);
	}
	return peta;
}

export function waqafRiwayatDariBaris(row: BarisWaqafRiwayatDb): RiwayatWaqafItem {
	const snap = Array.isArray(row.snapshot)
		? row.snapshot
				.map((t) => bersihkanTandaWaqaf(t as Partial<TandaWaqaf>))
				.filter((t): t is TandaWaqaf => t !== null)
		: [];
	return {
		id: String(row.id),
		halaman: Math.trunc(Number(row.halaman) || 1),
		oleh: String(row.oleh ?? 'Amanah Cabang'),
		waktu: String(row.waktu ?? ''),
		ringkas: String(row.ringkas ?? ''),
		catatan: String(row.catatan ?? ''),
		snapshot: snap,
		aktif: Boolean(row.aktif)
	};
}

export function waqafRiwayatKeBaris(item: RiwayatWaqafItem): BarisWaqafRiwayatDb {
	return {
		id: item.id,
		halaman: item.halaman,
		oleh: item.oleh,
		waktu: item.waktu,
		ringkas: item.ringkas,
		catatan: item.catatan || '',
		snapshot: item.snapshot,
		aktif: Boolean(item.aktif)
	};
}
