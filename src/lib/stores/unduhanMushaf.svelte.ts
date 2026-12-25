// Satu keadaan unduhan mushaf untuk semua layar /app: pindah layar tidak menghentikan unduhan,
// dan dua layar tidak bisa menjalankan dua unduhan bersamaan.

import {
	cekStatusOfflineQuran,
	SIMPANAN_KOSONG,
	unduhSemuaDataQuran,
	type ProgresUnduhQuran,
	type StatusSimpananQuran
} from '#lib/quran/layanan';
import {
	keteranganUnduhan,
	labelTombolUnduh,
	pesanGagalUnduh,
	tahapUnduhan,
	tawaranUnduhan
} from '#lib/utils/unduhanMushaf';

const PROGRES_AWAL: ProgresUnduhQuran = { selesai: 0, total: 638, persen: 0, label: '' };

class UnduhanMushafStore {
	status = $state<StatusSimpananQuran>({ ...SIMPANAN_KOSONG });
	progres = $state<ProgresUnduhQuran>({ ...PROGRES_AWAL });
	galat = $state('');
	private dicek = $state(false);
	private berjalan = $state(false);
	private pembatal: AbortController | null = null;

	readonly tahap = $derived(
		tahapUnduhan({
			dicek: this.dicek,
			berjalan: this.berjalan,
			siap: this.status.siap,
			pernahDimulai: this.status.pernahDimulai
		})
	);
	readonly labelTombol = $derived(labelTombolUnduh(this.tahap));
	readonly keterangan = $derived(
		keteranganUnduhan(this.tahap, {
			jumlahGambar: this.status.jumlahGambar,
			persen: this.progres.persen
		})
	);
	readonly tawaran = $derived(tawaranUnduhan(this.tahap, this.progres.persen));

	async periksa(): Promise<void> {
		this.status = await cekStatusOfflineQuran();
		this.dicek = true;
	}

	/** Mulai, lanjutkan, atau perbarui. Menjawab `true` bila seluruh mushaf tersimpan. */
	async mulai(): Promise<boolean> {
		if (this.berjalan) return false;
		const pembatal = new AbortController();
		this.pembatal = pembatal;
		this.berjalan = true;
		this.galat = '';
		this.progres = { ...PROGRES_AWAL };
		try {
			this.status = await unduhSemuaDataQuran((p) => (this.progres = p), {
				paksa: this.status.siap,
				sinyal: pembatal.signal
			});
			this.dicek = true;
			return true;
		} catch (e) {
			const dibatalkan = pembatal.signal.aborted;
			// Satu berkas gagal: permintaan lain yang masih berjalan ikut dihentikan
			pembatal.abort();
			await this.periksa();
			if (!dibatalkan) this.galat = pesanGagalUnduh(e);
			return false;
		} finally {
			this.berjalan = false;
		}
	}

	/** Yang sudah tersimpan tetap ada, jadi `mulai()` berikutnya melanjutkan. */
	batalkan(): void {
		this.pembatal?.abort();
	}
}

export const unduhanMushaf = new UnduhanMushafStore();
