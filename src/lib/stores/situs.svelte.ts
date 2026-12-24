// Store reaktif Svelte 5 untuk seluruh isi web publik & panel pengaturan admin.
// Saat Supabase belum terhubung, perubahan dari /admin disimpan di penyimpanan peramban lokal
// (dengan riwayat cadangan) sehingga Boss bisa langsung menguji suntingan tulisan dan gambar
// tanpa menyentuh database produksi mana pun.

import { browser } from '$app/env';
import { gabungPengaturan, PENGATURAN_BAWAAN, type PengaturanWeb } from '#lib/data/pengaturan';
import {
	AGENDA_AWAL,
	ALBUM_AWAL,
	ARTIKEL_AWAL,
	type AgendaItem,
	type AlbumDokumentasi,
	type ArtikelItem
} from '#lib/data/konten';

const KUNCI_PENGATURAN = 'qiraati_sidoarjo_pengaturan_v1';
const KUNCI_RIWAYAT = 'qiraati_sidoarjo_riwayat_v1';
const KUNCI_AGENDA = 'qiraati_sidoarjo_agenda_v3';
const KUNCI_ARTIKEL = 'qiraati_sidoarjo_artikel_v2';
const KUNCI_ALBUM = 'qiraati_sidoarjo_album_v2';

export interface RiwayatPengaturan {
	id: string;
	disimpan_pada: string;
	ringkasan: string;
	data: PengaturanWeb;
}

function bacaLokal<T>(kunci: string, bawaan: T): T {
	if (!browser) return structuredClone(bawaan);
	try {
		const mentah = localStorage.getItem(kunci);
		if (!mentah) return structuredClone(bawaan);
		return JSON.parse(mentah) as T;
	} catch {
		return structuredClone(bawaan);
	}
}

function tulisLokal(kunci: string, nilai: unknown): void {
	if (!browser) return;
	try {
		localStorage.setItem(kunci, JSON.stringify(nilai));
	} catch {
		// Abaikan bila ruang penyimpanan penuh
	}
}

class SitusStore {
	pengaturan = $state<PengaturanWeb>(structuredClone(PENGATURAN_BAWAAN));
	riwayat = $state<RiwayatPengaturan[]>([]);
	agenda = $state<AgendaItem[]>(structuredClone(AGENDA_AWAL));
	artikel = $state<ArtikelItem[]>(structuredClone(ARTIKEL_AWAL));
	album = $state<AlbumDokumentasi[]>(structuredClone(ALBUM_AWAL));
	modalAplikasiTerbuka = $state(false);
	rincianAgendaAktif = $state<AgendaItem | null>(null);
	sudahMuatLokal = $state(false);
	statPengunjung = $state<{
		siap: boolean;
		hariIni: number;
		total: number;
		totalTayangan: number;
	}>({
		siap: false,
		hariIni: 0,
		total: 0,
		totalTayangan: 0
	});

	// Event prompt instalasi aplikasi bawaan peramban (Chrome/Edge Android) bila tersedia
	promptPasang: { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> } | null = null;

	muatDariPeramban() {
		if (!browser || this.sudahMuatLokal) return;
		const tersimpan = bacaLokal<Partial<PengaturanWeb> | null>(KUNCI_PENGATURAN, null);
		// Hanya pakai simpanan lokal bila nomor versinya selaras agar pembaruan bahasa v2 langsung tampil
		if (tersimpan && tersimpan.versi === PENGATURAN_BAWAAN.versi) {
			this.pengaturan = gabungPengaturan(PENGATURAN_BAWAAN, tersimpan);
		}
		this.riwayat = bacaLokal<RiwayatPengaturan[]>(KUNCI_RIWAYAT, []);
		this.agenda = bacaLokal<AgendaItem[]>(KUNCI_AGENDA, AGENDA_AWAL);
		this.artikel = bacaLokal<ArtikelItem[]>(KUNCI_ARTIKEL, ARTIKEL_AWAL);
		this.album = bacaLokal<AlbumDokumentasi[]>(KUNCI_ALBUM, ALBUM_AWAL);
		this.sudahMuatLokal = true;
	}

	simpanPengaturan(baru: PengaturanWeb, catatan = 'Pembaruan pengaturan web'): void {
		const sebelum = structuredClone($state.snapshot(this.pengaturan));
		const waktu = new Date().toISOString();
		const cadangan: RiwayatPengaturan = {
			id: String(Date.now()),
			disimpan_pada: waktu,
			ringkasan: catatan,
			data: sebelum
		};
		this.riwayat = [cadangan, ...this.riwayat].slice(0, 12);
		this.pengaturan = gabungPengaturan(PENGATURAN_BAWAAN, {
			...baru,
			diperbarui_pada: waktu
		});
		tulisLokal(KUNCI_PENGATURAN, $state.snapshot(this.pengaturan));
		tulisLokal(KUNCI_RIWAYAT, $state.snapshot(this.riwayat));
	}

	pulihkanPengaturanBawaan(): void {
		this.simpanPengaturan(structuredClone(PENGATURAN_BAWAAN), 'Kembali ke bawaan awal');
	}

	simpanAgenda(daftar: AgendaItem[]): void {
		this.agenda = structuredClone($state.snapshot(daftar));
		tulisLokal(KUNCI_AGENDA, $state.snapshot(this.agenda));
	}

	simpanArtikel(daftar: ArtikelItem[]): void {
		this.artikel = structuredClone($state.snapshot(daftar));
		tulisLokal(KUNCI_ARTIKEL, $state.snapshot(this.artikel));
	}

	simpanAlbum(daftar: AlbumDokumentasi[]): void {
		this.album = structuredClone($state.snapshot(daftar));
		tulisLokal(KUNCI_ALBUM, $state.snapshot(this.album));
	}

	bukaModalAplikasi(): void {
		this.modalAplikasiTerbuka = true;
	}

	tutupModalAplikasi(): void {
		this.modalAplikasiTerbuka = false;
	}

	bukaRincianAgenda(item: AgendaItem): void {
		this.rincianAgendaAktif = item;
	}

	tutupRincianAgenda(): void {
		this.rincianAgendaAktif = null;
	}

	async segarkanStatPengunjung(): Promise<void> {
		if (!browser) return;
		try {
			const res = await fetch('/api/kunjungan');
			if (!res.ok) return;
			const j = (await res.json()) as {
				ok?: boolean;
				hariIni?: number;
				total?: number;
				totalTayangan?: number;
			};
			if (!j || !j.ok) return;
			this.statPengunjung = {
				siap: true,
				hariIni: Number(j.hariIni) || 0,
				total: Number(j.total) || 0,
				totalTayangan: Number(j.totalTayangan) || 0
			};
		} catch {
			// Abaikan jika endpoint sementara tidak terjangkau
		}
	}
}

export const situs = new SitusStore();
