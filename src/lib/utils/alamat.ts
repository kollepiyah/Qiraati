// Alamat situs untuk teks yang dibagikan (WhatsApp, berkas kalender, laci panel).

/** Alamat yang benar-benar terbuka sekarang, dipakai selama cabang belum punya domain sendiri. */
export const ALAMAT_TAYANG = 'qiraati-sidoarjo.qiraati.workers.dev';

/** Domain isian Amanah bila ada, selain itu alamat tayang. Tanpa https:// dan garis miring akhir. */
export function alamatSitus(domain?: string | null): string {
	const bersih = String(domain ?? '')
		.trim()
		.replace(/^https?:\/\//i, '')
		.replace(/\/+$/, '');
	return bersih || ALAMAT_TAYANG;
}
