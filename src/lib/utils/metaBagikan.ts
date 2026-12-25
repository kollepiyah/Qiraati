// Judul, ringkasan, dan gambar pratinjau saat tautan situs dibagikan (WhatsApp, Telegram, Facebook).

import type { AlbumDokumentasi, ArtikelItem } from '#lib/data/konten';
import type { PengaturanWeb } from '#lib/data/pengaturan';
import { sampulAlbum } from '#lib/utils/album';
import { urlAman } from '#lib/utils/keamanan';

/** 1200 x 630 dan di bawah 300 KB, supaya WhatsApp menampilkannya sebagai gambar besar. */
export const GAMBAR_BAGIKAN = '/img/bagikan-iqiraati.jpg';

export interface MetaBagikan {
	judul: string;
	ringkasan: string;
	jenis: 'website' | 'article';
	alamat: string;
	gambar: string;
	gambarBawaan: boolean;
}

interface BahanMeta {
	url: Pick<URL, 'origin' | 'pathname'>;
	pengaturan: PengaturanWeb;
	artikel?: ArtikelItem | null;
	album?: AlbumDokumentasi | null;
}

function judulDanRingkasan({ url, pengaturan, artikel, album }: BahanMeta): [string, string] {
	const { identitas: idt, profil, halaman_lain: lain, aplikasi } = pengaturan;
	if (artikel) return [artikel.judul, artikel.ringkasan];
	if (album) return [album.judul, album.ringkasan];

	const [, bagian = ''] = url.pathname.split('/');
	switch (bagian) {
		case 'app':
			return [`${idt.nama_navbar} - ${idt.cabang}`, aplikasi.deskripsi_modal];
		case 'profil':
			return [profil.judul_halaman, profil.ringkasan];
		case 'kalender':
			return [lain.kalender.judul, lain.kalender.subjudul];
		case 'dokumentasi':
			return [lain.dokumentasi.judul, lain.dokumentasi.subjudul];
		case 'artikel':
			return [lain.artikel.judul, lain.artikel.subjudul];
		case 'kebijakan-privasi':
			return [lain.kebijakan_privasi.judul, lain.kebijakan_privasi.subjudul];
		default:
			return [idt.nama_situs, idt.deskripsi_seo];
	}
}

export function susunMetaBagikan(bahan: BahanMeta): MetaBagikan {
	const { url, pengaturan, artikel, album } = bahan;
	const [judul, ringkasan] = judulDanRingkasan(bahan);
	// Gambar base64 ditolak urlAman: pratinjau tautan hanya bisa mengambil gambar yang punya alamat
	const gambar = urlAman(artikel ? artikel.gambarUrl : album ? sampulAlbum(album) : '', {
		izinkanRelatif: true
	});

	return {
		judul: judul || pengaturan.identitas.nama_situs,
		ringkasan: ringkasan || pengaturan.identitas.deskripsi_seo,
		jenis: artikel ? 'article' : 'website',
		alamat: `${url.origin}${url.pathname}`,
		gambar: new URL(gambar || GAMBAR_BAGIKAN, url.origin).href,
		gambarBawaan: !gambar
	};
}
