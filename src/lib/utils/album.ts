// Aturan murni tampilan album dokumentasi, dipakai web publik, /app, dan panel.

import type { AlbumDokumentasi, FotoAlbum } from '#lib/data/konten';

/** Bingkai tanpa berkas gambar bukan foto: tidak ditampilkan dan tidak ikut dihitung. */
export function fotoTampil(album: Pick<AlbumDokumentasi, 'foto'>): FotoAlbum[] {
	return (album.foto ?? []).filter((f) => Boolean(f?.url?.trim()));
}

export function labelJumlahFoto(album: Pick<AlbumDokumentasi, 'foto'>): string {
	const jumlah = fotoTampil(album).length;
	return jumlah > 0 ? `${jumlah} foto` : 'Belum ada foto';
}

/** Sampul pilihan Amanah, atau foto pertama yang sudah terunggah. Kosong bila belum ada foto sama sekali. */
export function sampulAlbum(album: Pick<AlbumDokumentasi, 'foto' | 'sampulUrl'>): string {
	return album.sampulUrl?.trim() || fotoTampil(album)[0]?.url || '';
}
