import { describe, expect, it } from 'vitest';
import {
	GalatTampil,
	galatJaringan,
	keteranganUnduhan,
	labelTombolUnduh,
	pesanGagalAmbil,
	pesanGagalUnduh,
	tahapUnduhan,
	tawaranUnduhan,
	type KeadaanUnduhan
} from './unduhanMushaf';

const keadaan = (ubah: Partial<KeadaanUnduhan> = {}): KeadaanUnduhan => ({
	dicek: true,
	berjalan: false,
	siap: false,
	pernahDimulai: false,
	...ubah
});

// Bunyi asli galat jaringan di Chrome, Firefox, Safari, dan iOS
const GALAT_JARINGAN = [
	new TypeError('Failed to fetch'),
	new TypeError('NetworkError when attempting to fetch resource.'),
	new TypeError('Load failed'),
	new TypeError('The Internet connection appears to be offline.'),
	new TypeError('network error'),
	Object.assign(new Error('A network error occurred.'), { name: 'NetworkError' })
];

describe('tahap unduhan mushaf', () => {
	it('belum memutuskan apa pun sebelum simpanan diperiksa', () => {
		expect(tahapUnduhan(keadaan({ dicek: false }))).toBe('memeriksa');
		expect(tahapUnduhan(keadaan({ dicek: false, pernahDimulai: true }))).toBe('memeriksa');
	});

	it('membedakan yang belum pernah mengunduh dari unduhan yang terhenti', () => {
		expect(tahapUnduhan(keadaan())).toBe('belum');
		expect(tahapUnduhan(keadaan({ pernahDimulai: true }))).toBe('terhenti');
	});

	it('menganggap lengkap walau dulu pernah terhenti', () => {
		expect(tahapUnduhan(keadaan({ siap: true, pernahDimulai: true }))).toBe('siap');
	});

	it('mendahulukan unduhan yang berjalan, termasuk saat memperbarui yang sudah lengkap', () => {
		expect(tahapUnduhan(keadaan({ berjalan: true }))).toBe('mengunduh');
		expect(tahapUnduhan(keadaan({ berjalan: true, siap: true }))).toBe('mengunduh');
		expect(tahapUnduhan(keadaan({ berjalan: true, dicek: false }))).toBe('mengunduh');
	});
});

describe('tombol dan keterangan', () => {
	it('memberi tombol yang sesuai dengan tahapnya', () => {
		expect(labelTombolUnduh('belum')).toBe('Unduh');
		expect(labelTombolUnduh('mengunduh')).toBe('Batalkan');
		expect(labelTombolUnduh('terhenti')).toBe('Lanjutkan');
		expect(labelTombolUnduh('siap')).toBe('Perbarui');
	});

	it('menyebut kemajuan, sisa, atau keadaan lengkap', () => {
		const angka = { jumlahGambar: 312, persen: 48 };
		expect(keteranganUnduhan('memeriksa', angka)).toBe('Memeriksa…');
		expect(keteranganUnduhan('mengunduh', angka)).toBe('Mengunduh… 48%');
		expect(keteranganUnduhan('terhenti', angka)).toBe('312 / 604 halaman tersimpan');
		expect(keteranganUnduhan('siap', { jumlahGambar: 604, persen: 0 })).toContain('tanpa internet');
		expect(keteranganUnduhan('belum', { jumlahGambar: 0, persen: 0 })).toBe('Belum diunduh ke HP');
	});

	it('hanya menawarkan selama masih ada yang bisa dikerjakan', () => {
		expect(tawaranUnduhan('memeriksa', 0)).toBeNull();
		expect(tawaranUnduhan('siap', 0)).toBeNull();
		expect(tawaranUnduhan('belum', 0)?.tombol).toBe('Unduh');
		expect(tawaranUnduhan('terhenti', 48)?.tombol).toBe('Lanjutkan');
		expect(tawaranUnduhan('mengunduh', 48)).toEqual({
			teks: "Mengunduh Al-Qur'an… 48%",
			tombol: 'Lihat'
		});
	});
});

describe('kalimat gagal', () => {
	it.each(GALAT_JARINGAN)('mengenali internet putus dari "$message"', (galat) => {
		expect(galatJaringan(galat)).toBe(true);
		for (const pesan of [pesanGagalUnduh(galat), pesanGagalAmbil('Halaman 57', galat)]) {
			expect(pesan).toContain('internet');
			expect(pesan).not.toContain(galat.message);
		}
	});

	it('melihat sebab aslinya, bukan hanya kalimat luarnya', () => {
		const galat = new GalatTampil('Halaman 57 belum dapat dimuat.', { cause: GALAT_JARINGAN[0] });
		expect(pesanGagalUnduh(galat)).toContain('internet terputus');
	});

	it('menampilkan kalimat yang memang ditulis untuk pembaca', () => {
		expect(pesanGagalUnduh(new GalatTampil('Ruang penyimpanan di ponsel penuh.'))).toBe(
			'Ruang penyimpanan di ponsel penuh.'
		);
	});

	it('tidak pernah meneruskan pesan mentah yang tidak dikenal', () => {
		const mentah = [
			new SyntaxError(`Unexpected token '<', "<!doctype "... is not valid JSON`),
			new TypeError("Cannot read properties of undefined (reading 'p')"),
			'boom',
			null,
			undefined
		];
		for (const galat of mentah) {
			expect(pesanGagalUnduh(galat)).toBe('Unduhan terhenti. Coba lagi beberapa saat.');
			expect(pesanGagalAmbil('Tafsir', galat)).toBe('Tafsir belum dapat dimuat. Coba lagi beberapa saat.');
		}
	});
});
