// Baca satu artikel/album terbit untuk load halaman, yang juga berjalan di server: tautan yang
// dibagikan ke WhatsApp hanya punya judul dan gambar kalau isinya sudah ada di HTML pertama.

import type { AlbumDokumentasi, ArtikelItem } from '#lib/data/konten';
import { supabaseAnonKey, supabaseTersedia, supabaseUrl } from '#lib/supabase/client';
import {
	albumDariBaris,
	artikelDariBaris,
	type BarisAlbumDb,
	type BarisArtikelDb
} from '#lib/supabase/pemetaan';

const BATAS_TUNGGU_MS = 2500;

/**
 * REST polos, bukan supabase-js: kepala X-Client-Info-nya berbeda di server dan peramban, sehingga
 * SvelteKit tidak mengenali jawaban server dan peramban menarik baris yang sama sekali lagi.
 * Gagal atau lambat = null; daftar lengkap tetap ditarik store sesudah halaman terbuka.
 */
async function bacaSatuBaris<B>(
	ambil: typeof fetch,
	tabel: string,
	saring: Record<string, string>
): Promise<B | null> {
	if (!supabaseTersedia()) return null;
	const kueri = new URLSearchParams({ select: '*', limit: '1' });
	for (const [kolom, nilai] of Object.entries(saring)) kueri.set(kolom, `eq.${nilai}`);
	try {
		const res = await ambil(`${supabaseUrl}/rest/v1/${tabel}?${kueri}`, {
			headers: { apikey: supabaseAnonKey },
			signal: AbortSignal.timeout(BATAS_TUNGGU_MS)
		});
		if (!res.ok) return null;
		const baris = (await res.json()) as B[];
		return baris[0] ?? null;
	} catch {
		return null;
	}
}

export async function bacaArtikelTerbit(
	ambil: typeof fetch,
	slug: string
): Promise<ArtikelItem | null> {
	const baris = await bacaSatuBaris<BarisArtikelDb>(ambil, 'artikel', { slug, status: 'terbit' });
	return baris ? artikelDariBaris(baris) : null;
}

export async function bacaAlbumTerbit(
	ambil: typeof fetch,
	slug: string
): Promise<AlbumDokumentasi | null> {
	const baris = await bacaSatuBaris<BarisAlbumDb>(ambil, 'album_dokumentasi', { slug });
	return baris ? albumDariBaris(baris) : null;
}
