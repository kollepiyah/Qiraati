// Store reaktif Svelte 5 untuk seluruh isi web publik & panel pengaturan admin.
// Database adalah sumber kebenaran; simpanan peramban hanya salinan supaya tampil seketika dan
// terbaca luring. Data contoh hanya muncul di mode pratinjau (tanpa kunci Supabase).

import { browser } from '$app/env';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import {
	gabungPengaturan,
	pengaturanLokalDikenal,
	PENGATURAN_BAWAAN,
	type PengaturanWeb
} from '#lib/data/pengaturan';
import {
	AGENDA_AWAL,
	ALBUM_AWAL,
	ARTIKEL_AWAL,
	type AgendaItem,
	type AlbumDokumentasi,
	type ArtikelItem
} from '#lib/data/konten';
import { KUNCI_QARI, KUNCI_WAQAF_TERBIT } from '#lib/data/waqafBawaan';
import {
	ambilSesiAmanah,
	ambilSupabase,
	siapkanTulisAmanah,
	supabaseTersedia
} from '#lib/supabase/client';
import {
	agendaDariBaris,
	agendaKeBaris,
	albumDariBaris,
	albumKeBaris,
	artikelDariBaris,
	artikelKeBaris,
	galatTanpaBaris,
	pesanGalatSupabase,
	petaWaqafDariBaris,
	qariDariBaris,
	type BarisAgendaDb,
	type BarisAlbumDb,
	type BarisArtikelDb,
	type BarisQariDb,
	type BarisWaqafHalamanDb
} from '#lib/supabase/pemetaan';

const KUNCI_PENGATURAN = 'qiraati_sidoarjo_pengaturan_v1';
const KUNCI_RIWAYAT = 'qiraati_sidoarjo_riwayat_v1';
// Nomor kunci dinaikkan karena simpanan lama bisa berisi contoh yang bercampur isian sungguhan
const KUNCI_AGENDA = 'qiraati_sidoarjo_agenda_v4';
const KUNCI_ARTIKEL = 'qiraati_sidoarjo_artikel_v4';
const KUNCI_ALBUM = 'qiraati_sidoarjo_album_v3';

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

export type JenisDaftar = 'agenda' | 'artikel' | 'album';
export type StatusMuat = 'memuat' | 'siap' | 'galat';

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

/** Di situs sungguhan daftar mulai dari kosong: contoh yang tampil sebentar pun terbaca sebagai jadwal asli. */
function isiAwal<T>(contoh: T[]): T[] {
	return supabaseTersedia() ? [] : structuredClone(contoh);
}

/** Baris dari jawaban Supabase; null berarti tabelnya gagal dibaca, bukan kosong. */
function barisAtauNull<B>(res: { data: unknown; error: unknown }): B[] | null {
	return res.error ? null : ((res.data as B[] | null) ?? []);
}

function gantiAtauTambah<T>(daftar: T[], baru: T, sama: (lama: T) => boolean): T[] {
	const indeks = daftar.findIndex(sama);
	return indeks >= 0 ? daftar.map((x, i) => (i === indeks ? baru : x)) : [baru, ...daftar];
}

class SitusStore {
	pengaturan = $state<PengaturanWeb>(structuredClone(PENGATURAN_BAWAAN));
	riwayat = $state<RiwayatPengaturan[]>([]);
	agenda = $state<AgendaItem[]>(isiAwal(AGENDA_AWAL));
	artikel = $state<ArtikelItem[]>(isiAwal(ARTIKEL_AWAL));
	album = $state<AlbumDokumentasi[]>(isiAwal(ALBUM_AWAL));
	statusMuat = $state<Record<JenisDaftar, StatusMuat>>({
		agenda: supabaseTersedia() ? 'memuat' : 'siap',
		artikel: supabaseTersedia() ? 'memuat' : 'siap',
		album: supabaseTersedia() ? 'memuat' : 'siap'
	});
	// null = belum tahu; false = database terjangkau tetapi pengaturan belum pernah tersimpan di sana
	pengaturanDiDatabase = $state<boolean | null>(null);
	// Naik tiap daftar qari di simpanan peramban berganti, sebab localStorage tidak reaktif di tab yang sama
	versiQari = $state(0);
	modalAplikasiTerbuka = $state(false);
	rincianAgendaAktif = $state<AgendaItem | null>(null);
	sudahMuatLokal = $state(false);
	sudahMuatSupabase = $state(false);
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
	private _giliranMuat = 0;

	muatDariPeramban() {
		if (!browser || this.sudahMuatLokal) return;
		const tersimpan = bacaLokal<Partial<PengaturanWeb> | null>(KUNCI_PENGATURAN, null);
		if (tersimpan && pengaturanLokalDikenal(tersimpan)) {
			this.pengaturan = gabungPengaturan(PENGATURAN_BAWAAN, tersimpan);
		}
		this.riwayat = bacaLokal<RiwayatPengaturan[]>(KUNCI_RIWAYAT, []);
		this.agenda = bacaLokal<AgendaItem[]>(KUNCI_AGENDA, isiAwal(AGENDA_AWAL));
		this.artikel = bacaLokal<ArtikelItem[]>(KUNCI_ARTIKEL, isiAwal(ARTIKEL_AWAL));
		this.album = bacaLokal<AlbumDokumentasi[]>(KUNCI_ALBUM, isiAwal(ALBUM_AWAL));
		this.sudahMuatLokal = true;
	}

	async muatDariSupabase(paksa = false): Promise<void> {
		if (!browser) return;
		if (this.sudahMuatSupabase && !paksa) return;
		if (this._memuatSupabase && !paksa) return this._memuatSupabase;

		const sb = ambilSupabase();
		if (!sb) return;

		const giliran = ++this._giliranMuat;
		const kerja = this.tarikSemua(sb, giliran).finally(() => {
			if (giliran === this._giliranMuat) this._memuatSupabase = null;
		});
		this._memuatSupabase = kerja;
		return kerja;
	}

	private async tarikSemua(sb: SupabaseClient, giliran: number): Promise<void> {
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
			// Tarikan yang sudah tersusul (baru masuk, baru menyimpan) dibuang: isinya lebih tua dari layar
			if (giliran !== this._giliranMuat) return;

			if (!resPengaturan.error) {
				const dataWeb = resPengaturan.data?.data as Partial<PengaturanWeb> | null | undefined;
				const terisi = Boolean(
					dataWeb && typeof dataWeb === 'object' && Object.keys(dataWeb).length > 0
				);
				this.pengaturanDiDatabase = terisi;
				if (dataWeb && terisi) {
					this.pengaturan = gabungPengaturan(PENGATURAN_BAWAAN, dataWeb);
					tulisLokal(KUNCI_PENGATURAN, $state.snapshot(this.pengaturan));
				}
			}

			const agenda = barisAtauNull<BarisAgendaDb>(resAgenda);
			if (agenda) this.pasangAgenda(agenda.map(agendaDariBaris));
			const artikel = barisAtauNull<BarisArtikelDb>(resArtikel);
			if (artikel) this.pasangArtikel(artikel.map(artikelDariBaris));
			const album = barisAtauNull<BarisAlbumDb>(resAlbum);
			if (album) this.pasangAlbum(album.map(albumDariBaris));
			this.statusMuat = {
				agenda: agenda ? 'siap' : 'galat',
				artikel: artikel ? 'siap' : 'galat',
				album: album ? 'siap' : 'galat'
			};

			// Cerminkan tanda waqaf & daftar qari terbitan cabang ke localStorage untuk baca offline /app/quran
			const waqaf = barisAtauNull<BarisWaqafHalamanDb>(resWaqaf);
			if (waqaf && waqaf.length > 0) tulisLokal(KUNCI_WAQAF_TERBIT, petaWaqafDariBaris(waqaf));
			const qari = barisAtauNull<BarisQariDb>(resQari);
			if (qari && qari.length > 0) {
				tulisLokal(KUNCI_QARI, qari.map(qariDariBaris));
				this.versiQari += 1;
			}

			this.sudahMuatSupabase = true;
		} catch {
			// Sambungan terputus: isi dari peramban tetap dipakai, daftar kosong diberi keterangan jujur
			if (giliran !== this._giliranMuat) return;
			this.statusMuat = { agenda: 'galat', artikel: 'galat', album: 'galat' };
		}
	}

	/** Kalimat daftar kosong: "belum ada" baru boleh diucapkan setelah database benar-benar menjawab. */
	teksKosong(jenis: JenisDaftar, bawaan: string): string {
		if (this.statusMuat[jenis] === 'memuat') return 'Memuat data…';
		if (this.statusMuat[jenis] === 'galat') {
			return 'Data belum bisa dimuat. Periksa sambungan internet, lalu buka ulang halaman ini.';
		}
		return bawaan;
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

	/**
	 * Satu jalur untuk semua penulisan: database dulu, layar dan simpanan peramban baru ikut berubah
	 * setelah database menerima. `kerja` mengembalikan galat, atau nilai kosong bila berhasil.
	 */
	private async tulis(
		kerja: (akses: { sb: SupabaseClient; sesi: Session }) => Promise<unknown>,
		terapkan: () => void
	): Promise<HasilSinkron> {
		const akses = await siapkanTulisAmanah();
		if (akses.jenis === 'galat') return { ok: false, tersinkron: false, galat: akses.galat };
		if (akses.jenis === 'siap') {
			try {
				const galat = await kerja(akses);
				if (galat) return { ok: false, tersinkron: false, galat: pesanGalatSupabase(galat) };
			} catch (err) {
				return { ok: false, tersinkron: false, galat: pesanGalatSupabase(err) };
			}
		}
		terapkan();
		// Tarikan yang sedang berjalan mungkin dibaca sebelum tulisan ini masuk, jadi diulang
		if (this._memuatSupabase) void this.muatDariSupabase(true);
		return { ok: true, tersinkron: akses.jenis === 'siap' };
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
		const bersih = gabungPengaturan(PENGATURAN_BAWAAN, {
			...structuredClone($state.snapshot(baru)),
			diperbarui_pada: waktu
		});

		return this.tulis(
			async ({ sb, sesi }) => {
				const oleh = sesi.user.email || 'Amanah Cabang';
				const { error } = await sb.from('pengaturan_web').upsert({
					id: 'utama',
					versi: bersih.versi,
					data: bersih,
					diperbarui_pada: waktu,
					diperbarui_oleh: oleh
				});
				if (error) return error;
				// Pengaturannya sudah tersimpan; cadangan riwayat yang gagal tidak membatalkannya
				await sb.from('pengaturan_web_riwayat').insert({
					id: cadangan.id,
					disimpan_pada: waktu,
					ringkasan: catatan,
					data: sebelum,
					disimpan_oleh: oleh
				});
				this.pengaturanDiDatabase = true;
				return null;
			},
			() => {
				this.riwayat = [cadangan, ...this.riwayat].slice(0, 12);
				this.pengaturan = bersih;
				tulisLokal(KUNCI_PENGATURAN, bersih);
				tulisLokal(KUNCI_RIWAYAT, $state.snapshot(this.riwayat));
			}
		);
	}

	async pulihkanPengaturanBawaan(): Promise<HasilSinkron> {
		return this.simpanPengaturan(structuredClone(PENGATURAN_BAWAAN), 'Kembali ke bawaan awal');
	}

	private pasangAgenda(daftar: AgendaItem[]): void {
		this.agenda = daftar;
		tulisLokal(KUNCI_AGENDA, daftar);
	}

	async simpanSatuAgenda(item: AgendaItem): Promise<HasilSinkron> {
		const bersih = structuredClone($state.snapshot(item));
		return this.tulis(
			async ({ sb }) => {
				const { error } = await sb.from('agenda').upsert({
					...agendaKeBaris(bersih),
					diperbarui_pada: new Date().toISOString()
				});
				return error;
			},
			() =>
				this.pasangAgenda(
					gantiAtauTambah($state.snapshot(this.agenda), bersih, (a) => a.id === bersih.id)
				)
		);
	}

	async hapusSatuAgenda(id: string): Promise<HasilSinkron> {
		return this.tulis(
			async ({ sb }) => galatTanpaBaris(await sb.from('agenda').delete().eq('id', id).select('id')),
			() => this.pasangAgenda($state.snapshot(this.agenda).filter((a) => a.id !== id))
		);
	}

	private pasangArtikel(daftar: ArtikelItem[]): void {
		this.artikel = daftar;
		tulisLokal(KUNCI_ARTIKEL, daftar);
	}

	async simpanSatuArtikel(item: ArtikelItem, slugLama = ''): Promise<HasilSinkron> {
		const bersih = structuredClone($state.snapshot(item));
		return this.tulis(
			async ({ sb }) => {
				const { error } = await sb.from('artikel').upsert({
					...artikelKeBaris(bersih),
					diperbarui_pada: new Date().toISOString()
				});
				return error;
			},
			() =>
				this.pasangArtikel(
					gantiAtauTambah(
						$state.snapshot(this.artikel),
						bersih,
						(a) =>
							Boolean(bersih.id && a.id === bersih.id) ||
							Boolean(slugLama && a.slug === slugLama) ||
							a.slug === bersih.slug
					)
				)
		);
	}

	async hapusSatuArtikel(item: Pick<ArtikelItem, 'id' | 'slug'>): Promise<HasilSinkron> {
		return this.tulis(
			async ({ sb }) => {
				const hapus = sb.from('artikel').delete();
				return galatTanpaBaris(
					await (item.id ? hapus.eq('id', item.id) : hapus.eq('slug', item.slug)).select('id')
				);
			},
			() => this.pasangArtikel($state.snapshot(this.artikel).filter((a) => a.slug !== item.slug))
		);
	}

	private pasangAlbum(daftar: AlbumDokumentasi[]): void {
		this.album = daftar;
		tulisLokal(KUNCI_ALBUM, daftar);
	}

	async simpanSatuAlbum(item: AlbumDokumentasi): Promise<HasilSinkron> {
		const bersih = structuredClone($state.snapshot(item));
		return this.tulis(
			async ({ sb }) => {
				const { error } = await sb.from('album_dokumentasi').upsert({
					...albumKeBaris(bersih),
					diperbarui_pada: new Date().toISOString()
				});
				return error;
			},
			() =>
				this.pasangAlbum(
					gantiAtauTambah($state.snapshot(this.album), bersih, (a) => a.slug === bersih.slug)
				)
		);
	}

	async hapusSatuAlbum(slug: string): Promise<HasilSinkron> {
		return this.tulis(
			async ({ sb }) =>
				galatTanpaBaris(
					await sb.from('album_dokumentasi').delete().eq('slug', slug).select('slug')
				),
			() => this.pasangAlbum($state.snapshot(this.album).filter((a) => a.slug !== slug))
		);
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
