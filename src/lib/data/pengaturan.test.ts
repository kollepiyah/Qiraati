import { describe, expect, it } from 'vitest';
import {
	gabungPengaturan,
	nomorUrutBaru,
	pengaturanLokalDikenal,
	PENGATURAN_BAWAAN,
	type PengaturanWeb
} from './pengaturan';

const DOMAIN = 'qiraatisidoarjo.com';

function versi7(ubah: (p: PengaturanWeb) => void = () => {}): PengaturanWeb {
	const p = structuredClone(PENGATURAN_BAWAAN);
	p.versi = '7';
	p.identitas.domain = DOMAIN;
	p.identitas.email = `sekretariat@${DOMAIN}`;
	p.aplikasi.langkah_iphone[0] = `Buka ${DOMAIN} menggunakan peramban Safari di iPhone.`;
	ubah(p);
	return p;
}

describe('Pengaturan web: naik dari versi 7 ke 8', () => {
	it('mengosongkan domain dan surel bawaan yang belum terdaftar', () => {
		const hasil = gabungPengaturan(PENGATURAN_BAWAAN, versi7());
		expect(hasil.versi).toBe('8');
		expect(hasil.identitas.domain).toBe('');
		expect(hasil.identitas.email).toBe('');
		expect(hasil.aplikasi.langkah_iphone[0]).toBe(
			'Buka situs ini menggunakan peramban Safari di iPhone.'
		);
	});

	it('mempertahankan suntingan Amanah yang berbeda dari bawaan lama', () => {
		const hasil = gabungPengaturan(
			PENGATURAN_BAWAAN,
			versi7((p) => {
				p.identitas.email = 'cabang@contoh.id';
				p.identitas.whatsapp = '6281200000000';
				p.hero.judul = 'Judul suntingan';
				p.profil.uraian_lengkap = [`Situs ${DOMAIN} hadir sebagai rujukan.`, 'Alinea sendiri.'];
			})
		);
		expect(hasil.identitas.email).toBe('cabang@contoh.id');
		expect(hasil.identitas.whatsapp).toBe('6281200000000');
		expect(hasil.hero.judul).toBe('Judul suntingan');
		expect(hasil.profil.uraian_lengkap).toEqual([
			'Situs ini hadir sebagai rujukan.',
			'Alinea sendiri.'
		]);
	});

	it('tidak menghapus domain yang diisi lagi setelah versi 8', () => {
		const p = structuredClone(PENGATURAN_BAWAAN);
		p.identitas.domain = DOMAIN;
		expect(gabungPengaturan(PENGATURAN_BAWAAN, p).identitas.domain).toBe(DOMAIN);
	});

	it('tidak menyisakan alamat yang belum terdaftar di teks bawaan', () => {
		expect(JSON.stringify(PENGATURAN_BAWAAN)).not.toContain(DOMAIN);
	});

	it('hanya mengenali simpanan peramban versi 7 dan 8', () => {
		expect(pengaturanLokalDikenal({ versi: '7' })).toBe(true);
		expect(pengaturanLokalDikenal({ versi: '8' })).toBe(true);
		expect(pengaturanLokalDikenal({ versi: '6' })).toBe(false);
		expect(pengaturanLokalDikenal({})).toBe(false);
	});
});

describe('Pengaturan web: baris kosong dan nomor urut', () => {
	it('membuang baris yang seluruhnya kosong tetapi menyimpan yang terisi sebagian', () => {
		const p = structuredClone(PENGATURAN_BAWAAN);
		const jumlahPilar = p.profil.pilar.length;
		p.faq = [
			{ tanya: '', jawab: '' },
			{ tanya: 'Kapan MMQ?', jawab: '' },
			{ tanya: '  ', jawab: ' ' }
		];
		p.profil.pilar.push({
			nomor: '06',
			singkatan: '',
			nama: '',
			tahap: 'Pilar 6',
			sasaran: '',
			ringkasan: '',
			uraian: ''
		});
		p.profil.misi = ['', 'Satu misi'];
		p.profil.korcam = [
			{ kode: '', nama: '' },
			{ kode: '01.04.01', nama: '' }
		];
		const hasil = gabungPengaturan(PENGATURAN_BAWAAN, p);
		expect(hasil.faq).toEqual([{ tanya: 'Kapan MMQ?', jawab: '' }]);
		expect(hasil.profil.pilar).toHaveLength(jumlahPilar);
		expect(hasil.profil.misi).toEqual(['Satu misi']);
		expect(hasil.profil.korcam).toEqual([{ kode: '01.04.01', nama: '' }]);
	});

	it('memberi nomor tertinggi + 1 walau baris pertama sudah dihapus', () => {
		expect(nomorUrutBaru([{ nomor: '02' }, { nomor: '03' }, { nomor: '05' }])).toBe('06');
		expect(nomorUrutBaru([])).toBe('01');
		expect(nomorUrutBaru([{ nomor: 'x' }])).toBe('01');
	});
});
