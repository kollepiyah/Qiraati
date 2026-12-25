// Antrean simpan otomatis penyunting di layar baca. Hidup di luar halamannya, supaya suntingan yang belum
// sampai ke database tetap dikirim walau mushafnya sudah dipindah atau ditutup.

import type { TandaWaqaf } from '#lib/data/waqafBawaan';
import {
	mulaiRangkaian,
	type DasarWaqaf,
	type HasilSimpan,
	type PermintaanSimpan,
	type RangkaianSunting
} from './simpanWaqaf';
import { gabungkanSuntingan, isiHalamanSama } from './waqafAdmin';

export type StatusSimpan = '' | 'menyimpan' | 'tersimpan' | 'gagal';

export interface KabarGabung {
	halaman: number;
	dikirim: TandaWaqaf[];
	/** Isi yang sekarang ada di database */
	hasil: TandaWaqaf[];
	/** Isi yang harus tampil: hasil gabungan ditambah suntingan yang masih menunggu */
	tampil: TandaWaqaf[];
	olehLain: string;
	mengalah: number;
}

export interface PeristiwaAntrean {
	status(status: StatusSimpan): void;
	gabung(kabar: KabarGabung): void;
	gagal(halaman: number, pesan: string): void;
	riwayatGagal(halaman: number): void;
}

interface HalamanAntre {
	dasar: DasarWaqaf;
	isi: TandaWaqaf[];
	oleh: string;
	rangkaian: RangkaianSunting | null;
	/** Saat suntingan terakhir; 0 = suntingan berikutnya memulai baris riwayat baru */
	terakhir: number;
	kotor: boolean;
	mengirim: boolean;
	gagalBeruntun: number;
	riwayatGagal: number;
	timer: ReturnType<typeof setTimeout> | null;
}

const JEDA_SIMPAN_MS = 250;
const JEDA_ULANG_MS = [3_000, 10_000, 30_000, 60_000];
const MAKS_ULANG_RIWAYAT = 2;
const JEDA_RANGKAIAN_MS = 30 * 60_000;
const CATATAN = 'Disunting langsung dari layar baca.';

export class AntreanWaqaf {
	private daftar = new Map<number, HalamanAntre>();
	private peristiwa: PeristiwaAntrean | null = null;
	private status: StatusSimpan = '';
	private adaTertunda = false;

	constructor(
		private simpan: (minta: PermintaanSimpan) => Promise<HasilSimpan>,
		/** Dipanggil saat mulai ada, dan saat sudah tidak ada, suntingan yang belum sampai ke database */
		private saatTertunda: (ada: boolean) => void = () => {}
	) {}

	/** Menyambungkan layar yang sedang terbuka; mengembalikan pelepasnya. */
	pasang(peristiwa: PeristiwaAntrean): () => void {
		this.peristiwa = peristiwa;
		peristiwa.status(this.tertunda() ? this.status : '');
		return () => {
			if (this.peristiwa === peristiwa) this.peristiwa = null;
		};
	}

	/** Dasar terbaru dari database. Diabaikan selama masih ada suntingan yang belum sampai ke sana. */
	mulai(halaman: number, dasar: DasarWaqaf): void {
		const lama = this.daftar.get(halaman);
		if (lama && this.sibuk(lama)) return;
		const baru = this.kosong(dasar);
		if (lama?.rangkaian) {
			baru.oleh = lama.oleh;
			baru.terakhir = lama.terakhir;
			baru.rangkaian = this.pindahkan(lama.rangkaian, lama.dasar.tanda, dasar.tanda);
		}
		this.daftar.set(halaman, baru);
	}

	/** Rangkaian baru: keadaan sebelum perubahan ini tetap punya baris riwayatnya sendiri. */
	ubah(halaman: number, isi: TandaWaqaf[], oleh: string, rangkaianBaru = false): void {
		const h = this.daftar.get(halaman) ?? this.kosong({ tanda: [] });
		this.daftar.set(halaman, h);
		const kini = Date.now();
		if (rangkaianBaru || !h.rangkaian || h.oleh !== oleh || kini - h.terakhir > JEDA_RANGKAIAN_MS) {
			h.rangkaian = mulaiRangkaian(halaman, h.isi, h.rangkaian?.diganti);
		}
		h.isi = isi;
		h.oleh = oleh;
		h.terakhir = kini;
		h.kotor = true;
		this.jadwalkan(halaman, h, JEDA_SIMPAN_MS);
		this.kabarkanStatus();
	}

	/** Isi halaman yang belum sampai ke database, supaya layar tidak menampilkan versi lamanya. */
	isi(halaman: number): TandaWaqaf[] | undefined {
		const h = this.daftar.get(halaman);
		return h && this.sibuk(h) ? h.isi : undefined;
	}

	tertunda(halaman?: number): boolean {
		if (halaman === undefined) return [...this.daftar.values()].some((h) => this.sibuk(h));
		const h = this.daftar.get(halaman);
		return Boolean(h && this.sibuk(h));
	}

	akhiriRangkaian(): void {
		for (const h of this.daftar.values()) h.terakhir = 0;
	}

	kirimSekarang(): void {
		for (const [halaman, h] of this.daftar) if (h.kotor) void this.kirim(halaman, h);
	}

	private kosong(dasar: DasarWaqaf): HalamanAntre {
		return {
			dasar,
			isi: dasar.tanda,
			oleh: '',
			rangkaian: null,
			terakhir: 0,
			kotor: false,
			mengirim: false,
			gagalBeruntun: 0,
			riwayatGagal: 0,
			timer: null
		};
	}

	private sibuk(h: HalamanAntre): boolean {
		return h.kotor || h.mengirim;
	}

	/** Kerja orang lain yang ikut tergabung tidak boleh terhitung sebagai perubahan saya. */
	private pindahkan(
		rangkaian: RangkaianSunting,
		lama: TandaWaqaf[],
		terbaru: TandaWaqaf[]
	): RangkaianSunting {
		return { ...rangkaian, awal: gabungkanSuntingan(lama, rangkaian.awal, terbaru, 'saya').tanda };
	}

	private jadwalkan(halaman: number, h: HalamanAntre, jeda: number): void {
		if (h.timer) clearTimeout(h.timer);
		h.timer = setTimeout(() => void this.kirim(halaman, h), jeda);
	}

	private async kirim(halaman: number, h: HalamanAntre): Promise<void> {
		// Satu kiriman per halaman: yang kedua baru tahu versi terbarunya setelah yang pertama dijawab
		if (h.mengirim || !h.kotor || !h.rangkaian) return;
		if (h.timer) clearTimeout(h.timer);
		h.timer = null;
		h.mengirim = true;
		h.kotor = false;
		const dikirim = h.isi;
		const hasil = await this.simpan({
			halaman,
			dasar: h.dasar,
			tanda: dikirim,
			oleh: h.oleh,
			catatan: CATATAN,
			saatBentrok: 'ikutiTerbaru',
			rangkaian: h.rangkaian
		}).catch((err: unknown): HasilSimpan => ({
			jenis: 'galat',
			galat: err instanceof Error ? err.message : 'Coba lagi.'
		}));
		h.mengirim = false;

		if (hasil.jenis !== 'tersimpan') {
			h.kotor = true;
			h.gagalBeruntun += 1;
			const urutan = Math.min(h.gagalBeruntun, JEDA_ULANG_MS.length) - 1;
			this.jadwalkan(halaman, h, JEDA_ULANG_MS[urutan]!);
			// Cukup sekali: pengulangan berikutnya terlihat dari label "Belum tersimpan"
			if (h.gagalBeruntun === 1) {
				this.peristiwa?.gagal(halaman, hasil.jenis === 'galat' ? hasil.galat : 'Coba lagi.');
			}
			this.kabarkanStatus();
			return;
		}
		h.gagalBeruntun = 0;
		this.terapkanHasil(halaman, h, dikirim, hasil);
		this.kabarkanStatus();
	}

	private terapkanHasil(
		halaman: number,
		h: HalamanAntre,
		dikirim: TandaWaqaf[],
		hasil: Extract<HasilSimpan, { jenis: 'tersimpan' }>
	): void {
		h.dasar = hasil.dasar;
		const adaKerjaLain = !isiHalamanSama(dikirim, hasil.dasar.tanda);
		if (adaKerjaLain) {
			h.isi = gabungkanSuntingan(dikirim, h.isi, hasil.dasar.tanda, 'saya').tanda;
		}
		if (h.rangkaian?.id === hasil.rangkaian.id) {
			h.rangkaian = hasil.rangkaian;
		} else if (h.rangkaian) {
			h.rangkaian = this.pindahkan(h.rangkaian, dikirim, hasil.dasar.tanda);
			h.rangkaian.diganti ??= hasil.rangkaian.diganti;
		}
		if (adaKerjaLain) {
			this.peristiwa?.gabung({
				halaman,
				dikirim,
				hasil: hasil.dasar.tanda,
				tampil: h.isi,
				olehLain: hasil.olehLain,
				mengalah: hasil.mengalah
			});
		}

		if (h.kotor) this.jadwalkan(halaman, h, JEDA_SIMPAN_MS);
		if (!hasil.galatRiwayat) {
			h.riwayatGagal = 0;
		} else if (h.riwayatGagal < MAKS_ULANG_RIWAYAT) {
			// Tandanya sudah aman; kiriman ulang hanya menyusulkan baris riwayatnya
			if (!h.kotor) this.jadwalkan(halaman, h, JEDA_ULANG_MS[h.riwayatGagal]!);
			h.riwayatGagal += 1;
			h.kotor = true;
		} else {
			h.riwayatGagal = 0;
			this.peristiwa?.riwayatGagal(halaman);
		}
	}

	private kabarkanStatus(): void {
		const tertunda = this.tertunda();
		if (tertunda !== this.adaTertunda) {
			this.adaTertunda = tertunda;
			this.saatTertunda(tertunda);
		}
		const gagal = [...this.daftar.values()].some((h) => h.gagalBeruntun > 0);
		const status: StatusSimpan = gagal ? 'gagal' : tertunda ? 'menyimpan' : 'tersimpan';
		if (status === this.status) return;
		this.status = status;
		this.peristiwa?.status(status);
	}
}
