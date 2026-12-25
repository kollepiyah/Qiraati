// Store reaktif Svelte 5 untuk seluruh isi web publik & panel pengaturan admin.
// Memuat instan dari simpanan lokal agar bebas kedip, lalu menyinkronkan data terbitan resmi
// dari Supabase (dengan fallback halus bila migrasi tabel belum dijalankan).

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
import { KUNCI_QARI, KUNCI_WAQAF_TERBIT } from '#lib/data/waqafBawaan';
import { ambilSesiAmanah, ambilSupabase } from '#lib/supabase/client';
import {
	agendaDariBaris,
	agendaKeBaris,
	albumDariBaris,
	albumKeBaris,
	artikelDariBaris,
	artikelKeBaris,
	pesanGalatSupabase,
	petaWaqafDariBaris,
	qariDariBaris,
	tabelBelumSiap,
	type BarisAgendaDb,
	type BarisAlbumDb,
	type BarisArtikelDb,
	type BarisQariDb,
	type BarisWaqafHalamanDb
} from '#lib/supabase/pemetaan';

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

export interface HasilSinkron {
	ok: boolean;
	tersinkron: boolean;
	galat?: string;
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
	sudahMuatSupabase = $state(false);
	sumberData = $state<'lokal' | 'supabase'>('lokal');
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
	private _memuatSupabase: Promise<void> | null = null;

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

	async muatDariSupabase(paksa = false): Promise<void> {
		if (!browser) return;
		if (this.sudahMuatSupabase && !paksa) return;
		if (this._memuatSupabase && !paksa) return this._memuatSupabase;

		const sb = ambilSupabase();
		if (!sb) return;

		const kerja = (async () => {
			try {
				const [resPengaturan, resAgenda, resArtikel, resAlbum, resWaqaf, resQari] =
					await Promise.all([
						sb.from('pengaturan_web').select('data').eq('id', 'utama').maybeSingle(),
						sb.from('agenda').select('*').order('mulai', { ascending: true }),
						sb.from('artikel').select('*').order('tanggal', { ascending: false }),
						sb.from('album_dokumentasi').select('*').order('tanggal_mulai', { ascending: false }),
						sb.from('waqaf_halaman').select('halaman, tanda'),
						sb.from('qari_murottal').select('id, nama, aktif, bawaan, urutan').order('urutan', {
							ascending: true
						})
					]);

				let adaTabelSiap = false;

				if (!resPengaturan.error) {
					adaTabelSiap = true;
					const dataWeb = resPengaturan.data?.data as Partial<PengaturanWeb> | undefined;
					if (dataWeb && typeof dataWeb === 'object' && Object.keys(dataWeb).length > 0) {
						this.pengaturan = gabungPengaturan(PENGATURAN_BAWAAN, dataWeb);
						tulisLokal(KUNCI_PENGATURAN, $state.snapshot(this.pengaturan));
					}
				} else if (!tabelBelumSiap(resPengaturan.error)) {
					// Abaikan diam-diam untuk pembaca publik agar tampilan tetap stabil
				}

				if (!resAgenda.error) {
					adaTabelSiap = true;
					const daftar = (resAgenda.data as BarisAgendaDb[] | null) ?? [];
					if (daftar.length > 0) {
						this.agenda = daftar.map(agendaDariBaris);
						tulisLokal(KUNCI_AGENDA, $state.snapshot(this.agenda));
					}
				}

				if (!resArtikel.error) {
					adaTabelSiap = true;
					const daftar = (resArtikel.data as BarisArtikelDb[] | null) ?? [];
					if (daftar.length > 0) {
						this.artikel = daftar.map(artikelDariBaris);
						tulisLokal(KUNCI_ARTIKEL, $state.snapshot(this.artikel));
					}
				}

				if (!resAlbum.error) {
					adaTabelSiap = true;
					const daftar = (resAlbum.data as BarisAlbumDb[] | null) ?? [];
					if (daftar.length > 0) {
						this.album = daftar.map(albumDariBaris);
						tulisLokal(KUNCI_ALBUM, $state.snapshot(this.album));
					}
				}

				// Cerminkan tanda waqaf & daftar qari terbitan cabang ke localStorage untuk baca offline /app/quran
				if (!resWaqaf.error) {
					adaTabelSiap = true;
					const barisWaqaf = (resWaqaf.data as BarisWaqafHalamanDb[] | null) ?? [];
					if (barisWaqaf.length > 0) {
						tulisLokal(KUNCI_WAQAF_TERBIT, petaWaqafDariBaris(barisWaqaf));
					}
				}

				if (!resQari.error) {
					adaTabelSiap = true;
					const barisQari = (resQari.data as BarisQariDb[] | null) ?? [];
					if (barisQari.length > 0) {
						tulisLokal(KUNCI_QARI, barisQari.map(qariDariBaris));
					}
				}

				if (adaTabelSiap) {
					this.sumberData = 'supabase';
				}
				this.sudahMuatSupabase = true;
			} catch {
				// Tetap pakai simpanan lokal / bawaan bila sedang offline
			} finally {
				this._memuatSupabase = null;
			}
		})();

		this._memuatSupabase = kerja;
		return kerja;
	}

	async muatRiwayatPengaturanSupabase(): Promise<void> {
		if (!browser) return;
		const sb = ambilSupabase();
		const sesi = sb ? await ambilSesiAmanah() : null;
		if (!sb || !sesi) return;
		try {
			const { data, error } = await sb
				.from('pengaturan_web_riwayat')
				.select('id, disimpan_pada, ringkasan, data')
				.order('disimpan_pada', { ascending: false })
				.limit(12);
			if (error || !data || data.length === 0) return;
			this.riwayat = data.map((r) => ({
				id: String(r.id),
				disimpan_pada: String(r.disimpan_pada),
				ringkasan: String(r.ringkasan ?? ''),
				data: gabungPengaturan(PENGATURAN_BAWAAN, (r.data ?? {}) as Partial<PengaturanWeb>)
			}));
			tulisLokal(KUNCI_RIWAYAT, $state.snapshot(this.riwayat));
		} catch {
			// Abaikan bila offline
		}
	}

	async simpanPengaturan(
		baru: PengaturanWeb,
		catatan = 'Pembaruan pengaturan web'
	): Promise<HasilSinkron> {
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
		const snapshotPengaturan = $state.snapshot(this.pengaturan);
		tulisLokal(KUNCI_PENGATURAN, snapshotPengaturan);
		tulisLokal(KUNCI_RIWAYAT, $state.snapshot(this.riwayat));

		const sb = ambilSupabase();
		const sesi = sb ? await ambilSesiAmanah() : null;
		if (!sb || !sesi) return { ok: true, tersinkron: false };

		const oleh = sesi.user.email || 'Amanah Cabang';
		const { error } = await sb.from('pengaturan_web').upsert({
			id: 'utama',
			versi: snapshotPengaturan.versi,
			data: snapshotPengaturan,
			diperbarui_pada: waktu,
			diperbarui_oleh: oleh
		});
		if (error) {
			return { ok: false, tersinkron: false, galat: pesanGalatSupabase(error) };
		}
		await sb.from('pengaturan_web_riwayat').insert({
			id: cadangan.id,
			disimpan_pada: waktu,
			ringkasan: catatan,
			data: sebelum,
			disimpan_oleh: oleh
		});
		this.sumberData = 'supabase';
		return { ok: true, tersinkron: true };
	}

	async pulihkanPengaturanBawaan(): Promise<HasilSinkron> {
		return this.simpanPengaturan(structuredClone(PENGATURAN_BAWAAN), 'Kembali ke bawaan awal');
	}

	simpanAgenda(daftar: AgendaItem[]): void {
		this.agenda = structuredClone($state.snapshot(daftar));
		tulisLokal(KUNCI_AGENDA, $state.snapshot(this.agenda));
	}

	async simpanSatuAgenda(item: AgendaItem): Promise<HasilSinkron> {
		const bersih = structuredClone($state.snapshot(item));
		const daftarLama = $state.snapshot(this.agenda);
		const ada = daftarLama.some((a) => a.id === bersih.id);
		const daftarBaru = ada
			? daftarLama.map((a) => (a.id === bersih.id ? bersih : a))
			: [bersih, ...daftarLama];
		this.simpanAgenda(daftarBaru);

		const sb = ambilSupabase();
		const sesi = sb ? await ambilSesiAmanah() : null;
		if (!sb || !sesi) return { ok: true, tersinkron: false };

		const { error } = await sb.from('agenda').upsert({
			...agendaKeBaris(bersih),
			diperbarui_pada: new Date().toISOString()
		});
		if (error) {
			return { ok: false, tersinkron: false, galat: pesanGalatSupabase(error) };
		}
		this.sumberData = 'supabase';
		return { ok: true, tersinkron: true };
	}

	async hapusSatuAgenda(id: string): Promise<HasilSinkron> {
		this.simpanAgenda($state.snapshot(this.agenda).filter((a) => a.id !== id));

		const sb = ambilSupabase();
		const sesi = sb ? await ambilSesiAmanah() : null;
		if (!sb || !sesi) return { ok: true, tersinkron: false };

		const { error } = await sb.from('agenda').delete().eq('id', id);
		if (error) {
			return { ok: false, tersinkron: false, galat: pesanGalatSupabase(error) };
		}
		return { ok: true, tersinkron: true };
	}

	simpanArtikel(daftar: ArtikelItem[]): void {
		this.artikel = structuredClone($state.snapshot(daftar));
		tulisLokal(KUNCI_ARTIKEL, $state.snapshot(this.artikel));
	}

	async simpanSatuArtikel(item: ArtikelItem, slugLama = ''): Promise<HasilSinkron> {
		const bersih = structuredClone($state.snapshot(item));
		const daftarLama = $state.snapshot(this.artikel);
		const indeksAda = daftarLama.findIndex(
			(a) =>
				(bersih.id && (a.id === bersih.id || a.slug === slugLama)) ||
				(slugLama && a.slug === slugLama) ||
				a.slug === bersih.slug
		);
		const daftarBaru =
			indeksAda >= 0
				? daftarLama.map((a, idx) => (idx === indeksAda ? bersih : a))
				: [bersih, ...daftarLama];
		this.simpanArtikel(daftarBaru);

		const sb = ambilSupabase();
		const sesi = sb ? await ambilSesiAmanah() : null;
		if (!sb || !sesi) return { ok: true, tersinkron: false };

		const { error } = await sb.from('artikel').upsert({
			...artikelKeBaris(bersih),
			diperbarui_pada: new Date().toISOString()
		});
		if (error) {
			return { ok: false, tersinkron: false, galat: pesanGalatSupabase(error) };
		}
		this.sumberData = 'supabase';
		return { ok: true, tersinkron: true };
	}

	async hapusSatuArtikel(item: Pick<ArtikelItem, 'id' | 'slug'>): Promise<HasilSinkron> {
		this.simpanArtikel($state.snapshot(this.artikel).filter((a) => a.slug !== item.slug));

		const sb = ambilSupabase();
		const sesi = sb ? await ambilSesiAmanah() : null;
		if (!sb || !sesi) return { ok: true, tersinkron: false };

		const query = item.id
			? sb.from('artikel').delete().eq('id', item.id)
			: sb.from('artikel').delete().eq('slug', item.slug);
		const { error } = await query;
		if (error) {
			return { ok: false, tersinkron: false, galat: pesanGalatSupabase(error) };
		}
		return { ok: true, tersinkron: true };
	}

	simpanAlbum(daftar: AlbumDokumentasi[]): void {
		this.album = structuredClone($state.snapshot(daftar));
		tulisLokal(KUNCI_ALBUM, $state.snapshot(this.album));
	}

	async simpanSatuAlbum(item: AlbumDokumentasi): Promise<HasilSinkron> {
		const bersih = structuredClone($state.snapshot(item));
		const daftarLama = $state.snapshot(this.album);
		const ada = daftarLama.some((a) => a.slug === bersih.slug);
		const daftarBaru = ada
			? daftarLama.map((a) => (a.slug === bersih.slug ? bersih : a))
			: [bersih, ...daftarLama];
		this.simpanAlbum(daftarBaru);

		const sb = ambilSupabase();
		const sesi = sb ? await ambilSesiAmanah() : null;
		if (!sb || !sesi) return { ok: true, tersinkron: false };

		const { error } = await sb.from('album_dokumentasi').upsert({
			...albumKeBaris(bersih),
			diperbarui_pada: new Date().toISOString()
		});
		if (error) {
			return { ok: false, tersinkron: false, galat: pesanGalatSupabase(error) };
		}
		this.sumberData = 'supabase';
		return { ok: true, tersinkron: true };
	}

	async hapusSatuAlbum(slug: string): Promise<HasilSinkron> {
		this.simpanAlbum($state.snapshot(this.album).filter((a) => a.slug !== slug));

		const sb = ambilSupabase();
		const sesi = sb ? await ambilSesiAmanah() : null;
		if (!sb || !sesi) return { ok: true, tersinkron: false };

		const { error } = await sb.from('album_dokumentasi').delete().eq('slug', slug);
		if (error) {
			return { ok: false, tersinkron: false, galat: pesanGalatSupabase(error) };
		}
		return { ok: true, tersinkron: true };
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
