// Draf otomatis artikel di peramban. Panel /admin dan formulir /app memakai kunci yang sama,
// jadi tulisan yang dimulai di satu tempat bisa dilanjutkan di tempat lain.

import type { ReferensiArtikel } from '#lib/data/konten';

export interface DrafArtikel {
	id: string;
	judul: string;
	slug: string;
	kategori: string;
	penulis: string;
	penulisKeterangan: string;
	penulisFotoUrl: string;
	ringkasan: string;
	gambarUrl: string;
	isiHtml: string;
	referensi: ReferensiArtikel[];
	status: 'draf' | 'terbit';
	tanggal: string;
	unggulan: boolean;
	ringkasDaftar?: string[];
	disimpanPada: string;
}

/** Artikel baru belum punya id, jadi semuanya berbagi satu draf "baru". */
function kunciDraf(id: string): string {
	return `qiraati_sidoarjo_draf_artikel_${id || 'baru'}`;
}

export function bacaDrafArtikel(id = ''): DrafArtikel | null {
	try {
		const isi = JSON.parse(localStorage.getItem(kunciDraf(id)) ?? 'null') as DrafArtikel | null;
		return isi && typeof isi === 'object' ? isi : null;
	} catch {
		return null;
	}
}

/** Mengembalikan waktu simpan, atau '' bila perangkat menolak (penyimpanan penuh atau dibatasi). */
export function simpanDrafArtikel(isi: Omit<DrafArtikel, 'disimpanPada'>): string {
	const disimpanPada = new Date().toISOString();
	try {
		localStorage.setItem(kunciDraf(isi.id), JSON.stringify({ ...isi, disimpanPada }));
		return disimpanPada;
	} catch {
		return '';
	}
}

export function hapusDrafArtikel(id = ''): void {
	try {
		localStorage.removeItem(kunciDraf(id));
	} catch {
		// Penyimpanan perangkat dibatasi: tidak ada draf yang perlu dihapus
	}
}

export function labelWaktuDraf(iso: string): string {
	const waktu = new Date(iso);
	if (Number.isNaN(waktu.getTime())) return '';
	return new Intl.DateTimeFormat('id-ID', {
		day: '2-digit',
		month: 'short',
		hour: '2-digit',
		minute: '2-digit',
		timeZone: 'Asia/Jakarta'
	}).format(waktu);
}
