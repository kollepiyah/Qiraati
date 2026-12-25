// Klien Supabase resmi iQiraati Cabang Sidoarjo (Auth Amanah, Database, dan Storage Media).
// Memakai import.meta.env.VITE_* agar stabil di SvelteKit 3.7, Vite 8, Vitest, dan Cloudflare Workers.

import { browser } from '$app/env';
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { bangunEmailAuthAmanah, pesanGalatSupabase } from './pemetaan';

export const BUCKET_MEDIA_QIRAATI = 'media-qiraati';
export type FolderMediaQiraati = 'hero' | 'artikel' | 'album' | 'identitas' | 'umum';

const MIME_GAMBAR_SAH = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const MAKS_UKURAN_GAMBAR = 3 * 1024 * 1024;

function bacaEnv(kunci: 'VITE_SUPABASE_URL' | 'VITE_SUPABASE_ANON_KEY'): string {
	const env = import.meta.env as Record<string, string | undefined>;
	return String(env[kunci] ?? '').trim();
}

export const supabaseUrl = bacaEnv('VITE_SUPABASE_URL');
export const supabaseAnonKey = bacaEnv('VITE_SUPABASE_ANON_KEY');

let klienBrowser: SupabaseClient | null = null;

/** Mengembalikan true jika URL & anon key Supabase terkonfigurasi. */
export function supabaseTersedia(): boolean {
	return Boolean(supabaseUrl && supabaseAnonKey);
}

/** Singleton klien Supabase untuk browser (sesi tersimpan) atau stateless saat SSR. */
export function ambilSupabase(): SupabaseClient | null {
	if (!supabaseTersedia()) return null;
	if (!browser) {
		return createClient(supabaseUrl, supabaseAnonKey, {
			auth: { persistSession: false, autoRefreshToken: false }
		});
	}
	if (!klienBrowser) {
		klienBrowser = createClient(supabaseUrl, supabaseAnonKey, {
			auth: {
				persistSession: true,
				autoRefreshToken: true,
				detectSessionInUrl: true,
				storageKey: 'iqiraati-supabase-auth-v1'
			}
		});
	}
	return klienBrowser;
}

/** Membuat klien stateless khusus endpoint server (+server.ts), opsional dengan token Bearer Amanah. */
export function buatSupabaseServer(accessToken?: string): SupabaseClient | null {
	if (!supabaseTersedia()) return null;
	const headers: Record<string, string> = {};
	if (accessToken) {
		headers.Authorization = `Bearer ${accessToken}`;
	}
	return createClient(supabaseUrl, supabaseAnonKey, {
		auth: { persistSession: false, autoRefreshToken: false },
		global: accessToken ? { headers } : undefined
	});
}

export async function ambilSesiAmanah(): Promise<Session | null> {
	const sb = ambilSupabase();
	if (!sb || !browser) return null;
	try {
		const { data, error } = await sb.auth.getSession();
		if (error) return null;
		return data.session ?? null;
	} catch {
		return null;
	}
}

export type AksesTulis =
	| { jenis: 'pratinjau' }
	| { jenis: 'siap'; sb: SupabaseClient; sesi: Session }
	| { jenis: 'galat'; galat: string };

/**
 * Pintu tunggal sebelum menulis data cabang. Tanpa sesi, simpanan di perangkat saja tidak pernah
 * sampai ke pengunjung, jadi dilaporkan gagal dan bukan berhasil.
 */
export async function siapkanTulisAmanah(): Promise<AksesTulis> {
	const sb = ambilSupabase();
	if (!sb) return { jenis: 'pratinjau' };
	const sesi = await ambilSesiAmanah();
	if (!sesi) {
		return {
			jenis: 'galat',
			galat: 'Sesi masuk sudah habis atau sambungan terputus. Masuk lagi, lalu simpan ulang.'
		};
	}
	return { jenis: 'siap', sb, sesi };
}

export async function masukAmanah(
	masukanAkun: string,
	sandi: string
): Promise<{ sesi: Session | null; galat?: string }> {
	const sb = ambilSupabase();
	if (!sb) {
		return { sesi: null, galat: 'Konfigurasi Supabase belum tersedia.' };
	}
	const emailAuth = bangunEmailAuthAmanah(masukanAkun);
	if (!emailAuth) {
		return {
			sesi: null,
			galat:
				'Username hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung (minimal 2 karakter).'
		};
	}
	try {
		const { data, error } = await sb.auth.signInWithPassword({
			email: emailAuth,
			password: sandi
		});
		if (error || !data.session) {
			return {
				sesi: null,
				galat: pesanGalatSupabase(error, 'Username atau kata sandi Amanah Cabang belum sesuai.')
			};
		}
		return { sesi: data.session };
	} catch (err) {
		return {
			sesi: null,
			galat: pesanGalatSupabase(err, 'Gagal menghubungi layanan masuk Amanah Cabang.')
		};
	}
}

export async function keluarAmanah(): Promise<void> {
	const sb = ambilSupabase();
	if (!sb || !browser) return;
	try {
		await sb.auth.signOut();
	} catch {
		// Tetap lanjutkan pembersihan sesi lokal meski jaringan terputus
	}
}

export function pantauSesiAmanah(cb: (sesi: Session | null) => void): () => void {
	const sb = ambilSupabase();
	if (!sb || !browser) return () => {};
	const { data } = sb.auth.onAuthStateChange((_event, sesi) => {
		cb(sesi ?? null);
	});
	return () => data.subscription.unsubscribe();
}

function bacaFileSebagaiDataUrl(file: File): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => {
			if (typeof reader.result === 'string') resolve(reader.result);
			else reject(new Error('Gagal membaca berkas gambar.'));
		};
		reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
		reader.readAsDataURL(file);
	});
}

function ekstensiDariFile(file: File): string {
	if (file.type === 'image/png') return 'png';
	if (file.type === 'image/webp') return 'webp';
	if (file.type === 'image/gif') return 'gif';
	return 'jpg';
}

/**
 * Mengunggah gambar ke Supabase Storage (bucket media-qiraati) saat Amanah sudah masuk.
 * Data URL lokal hanya untuk mode pratinjau: gambar sebesar itu tidak boleh ikut masuk ke tabel.
 */
export async function unggahMediaQiraati(
	file: File,
	folder: FolderMediaQiraati = 'umum'
): Promise<{ url: string; sumber: 'storage' | 'lokal'; galat?: string }> {
	if (!MIME_GAMBAR_SAH.has(file.type)) {
		return {
			url: '',
			sumber: 'lokal',
			galat: 'Pilih berkas gambar PNG, JPG, WebP, atau GIF.'
		};
	}
	if (file.size > MAKS_UKURAN_GAMBAR) {
		return {
			url: '',
			sumber: 'lokal',
			galat: 'Ukuran gambar melebihi 3 MB. Perkecil gambar terlebih dahulu.'
		};
	}

	const akses = await siapkanTulisAmanah();
	if (akses.jenis === 'galat') return { url: '', sumber: 'lokal', galat: akses.galat };
	if (akses.jenis === 'siap') {
		const media = akses.sb.storage.from(BUCKET_MEDIA_QIRAATI);
		const acak = Math.random().toString(36).slice(2, 8);
		const pathTujuan = `${folder}/${Date.now()}-${acak}.${ekstensiDariFile(file)}`;
		try {
			const { error } = await media.upload(pathTujuan, file, {
				cacheControl: '31536000',
				contentType: file.type,
				upsert: false
			});
			if (!error) return { url: media.getPublicUrl(pathTujuan).data.publicUrl, sumber: 'storage' };
			return { url: '', sumber: 'lokal', galat: pesanGalatSupabase(error, 'Gambar gagal diunggah.') };
		} catch (err) {
			return { url: '', sumber: 'lokal', galat: pesanGalatSupabase(err, 'Gambar gagal diunggah.') };
		}
	}

	try {
		const dataUrl = await bacaFileSebagaiDataUrl(file);
		return { url: dataUrl, sumber: 'lokal' };
	} catch {
		return {
			url: '',
			sumber: 'lokal',
			galat: 'Gagal membaca berkas gambar.'
		};
	}
}
