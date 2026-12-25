import { describe, expect, it } from 'vitest';
import { pesanGabung, pesanTerbit, terbitTuntas, type HasilTerbit } from './pesanWaqaf';

const hasil = (ubahan: Partial<HasilTerbit>): HasilTerbit => ({
	terbit: [],
	bentrok: [],
	galat: '',
	tersinkron: true,
	...ubahan
});
const hal = (halaman: number, ubahan = {}) => ({
	halaman,
	ringkas: '1 ditambah',
	olehLain: '',
	galatRiwayat: '',
	...ubahan
});

describe('Kalimat setelah tanda waqaf disimpan', () => {
	it('menyebut siapa yang perubahannya ikut masuk', () => {
		const kabar = { halaman: 5, olehLain: 'budi', mengalah: 0 };
		expect(pesanGabung(kabar, 'siti')).toBe('Hal. 5: perubahan dari budi ikut digabungkan.');
		expect(pesanGabung({ ...kabar, mengalah: 1 }, 'siti')).toContain('itu yang dipakai');
		expect(pesanGabung(kabar, 'Budi')).toContain('perangkat Anda yang lain');
	});

	it('menyebut halaman yang terbit, dan meringkasnya bila banyak', () => {
		expect(pesanTerbit(hasil({ terbit: [hal(5), hal(24)] }), 'siti')).toBe(
			'Tanda waqaf sudah terbit: hal. 5 (1 ditambah), hal. 24 (1 ditambah). Guru menerimanya begitu membuka aplikasi dengan internet.'
		);
		const banyak = Array.from({ length: 7 }, (_, i) => hal(i + 1));
		expect(pesanTerbit(hasil({ terbit: banyak }), 'siti')).toContain('sudah terbit: 7 halaman.');
	});

	it('tidak menjanjikan sampai ke guru bila belum semuanya terbit', () => {
		const sebagian = hasil({ terbit: [hal(5)], galat: 'Sambungan terputus.' });
		expect(terbitTuntas(sebagian)).toBe(false);
		expect(pesanTerbit(sebagian, 'siti')).toBe(
			'Tanda waqaf sudah terbit: hal. 5 (1 ditambah). Sisanya belum terbit, drafnya masih ada di sini: Sambungan terputus.'
		);
		expect(pesanTerbit(hasil({ terbit: [hal(5)], tersinkron: false }), 'siti')).not.toContain('Guru');
	});

	it('menjelaskan halaman yang ditahan karena bentrok', () => {
		const bentrok = hasil({ bentrok: [{ halaman: 24, jumlah: 2, olehLain: 'budi' }] });
		expect(terbitTuntas(bentrok)).toBe(false);
		const pesan = pesanTerbit(bentrok, 'siti');
		expect(pesan).toContain('Hal. 24 belum terbit: perubahan dari budi lebih dulu terbit di 2 tanda');
		expect(pesan).toContain('masih ada sebagai draf');
	});

	it('jujur bila riwayatnya tidak ikut tercatat', () => {
		const pesan = pesanTerbit(hasil({ terbit: [hal(5, { galatRiwayat: 'Coba lagi.' })] }), 'siti');
		expect(pesan).toContain('Riwayat hal. 5 belum tercatat: Coba lagi.');
	});
});
