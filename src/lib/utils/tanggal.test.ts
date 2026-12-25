import { describe, expect, it } from 'vitest';
import {
	buatTeksBagikanAgenda,
	formatHariSingkat,
	formatRentangTanggal,
	formatTanggalPanjang,
	hitungHijriah,
	hitungJumlahHari,
	hitungPasaran,
	labelJenisAgenda,
	saringAgendaBulan
} from './tanggal';
import { ALAMAT_TAYANG } from './alamat';
import { buatKontenIcs, namaBerkasIcs } from './ics';
import { gabungPengaturan, PENGATURAN_BAWAAN } from '#lib/data/pengaturan';
import { AGENDA_AWAL } from '#lib/data/konten';
import { buatLinkWa, urlAman } from './keamanan';

describe('Utilitas tanggal & kalender Qiraati', () => {
	it('menghitung rentang dan jumlah hari kegiatan multi-hari dengan benar', () => {
		expect(hitungJumlahHari('2026-12-28', '2026-12-30')).toBe(3);
		expect(formatRentangTanggal('2026-12-28', '2026-12-30')).toBe('28 sampai 30 Desember 2026');
		expect(formatRentangTanggal('2026-12-26', '2026-12-26')).toBe('Sabtu, 26 Desember 2026');
	});

	it('menggunakan nama hari Ahad (bukan Minggu atau Min)', () => {
		expect(formatTanggalPanjang('2026-12-27')).toBe('Ahad, 27 Desember 2026');
		expect(formatHariSingkat('2026-12-27')).toBe('Ahad, 27 Des');
		expect(formatTanggalPanjang('2026-12-27')).not.toContain('Minggu');
	});

	it('menghitung pasaran Jawa secara konsisten dari acuan 23 Des 2026 = Wage', () => {
		expect(hitungPasaran('2026-12-23')).toBe('Wage');
		expect(hitungPasaran('2026-12-24')).toBe('Kliwon');
		expect(hitungPasaran('2026-12-25')).toBe('Legi');
		expect(hitungPasaran('2026-12-22')).toBe('Pon');
	});

	it('menghitung tanggal Hijriah selaras Almanak Falakiyah NU 1448 H dan mendukung koreksi cabang', () => {
		expect(hitungHijriah('2026-12-11', 0).teks).toBe('1 Rajab 1448 H');
		expect(hitungHijriah('2026-12-24', 0).teks).toBe('14 Rajab 1448 H');
		expect(hitungHijriah('2027-02-08', 0).teks).toBe('1 Ramadhan 1448 H');
		expect(hitungHijriah('2027-03-10', 0).teks).toBe('1 Syawal 1448 H');

		const nol = hitungHijriah('2026-12-24', 0);
		const minSatu = hitungHijriah('2026-12-24', -1);
		expect(minSatu.tanggal).toBe(nol.tanggal - 1);
	});

	it('menyaring agenda bulan tertentu menurut Agenda Umum dan Agenda Korcam tanpa libur nasional', () => {
		const desUmum = saringAgendaBulan(AGENDA_AWAL, '2026-12', 'umum');
		const desKorcam = saringAgendaBulan(AGENDA_AWAL, '2026-12', 'korcam');
		expect(desUmum.length).toBeGreaterThan(0);
		expect(desUmum.every((a) => a.jenis === 'umum')).toBe(true);
		expect(desKorcam.length).toBeGreaterThan(0);
		expect(desKorcam.every((a) => a.jenis === 'korcam')).toBe(true);
		expect(labelJenisAgenda('umum')).toBe('Agenda Umum');
		expect(labelJenisAgenda('korcam', 'Taman')).toBe('Agenda Korcam Taman');
	});

	it('menyusun teks bagikan WhatsApp tanpa em dash', () => {
		const teks = buatTeksBagikanAgenda(
			AGENDA_AWAL[0]!,
			'iQiraati - Informasi Qiraati Cabang Sidoarjo',
			'qiraatisidoarjo.com'
		);
		expect(teks).toContain('MMQ Guru Qiraati Korcam Waru');
		expect(teks).toContain('Agenda Korcam Waru');
		expect(teks).not.toContain('—');
	});

	it('mencantumkan alamat yang benar-benar tayang bila domain belum diisi', () => {
		const teks = buatTeksBagikanAgenda(AGENDA_AWAL[0]!, 'iQiraati', '');
		expect(teks).toContain(`Sumber: iQiraati (${ALAMAT_TAYANG})`);
		expect(buatKontenIcs(AGENDA_AWAL[0]!)).toContain(`@${ALAMAT_TAYANG}`);
	});
});

describe('Ekspor kalender .ics', () => {
	it('mengekspor kegiatan beberapa hari berjam sebagai acara seharian dengan jam di keterangan', () => {
		const tashih = AGENDA_AWAL.find((a) => a.id === 'u-1')!;
		const ics = buatKontenIcs(tashih); // Tashih 28-30 Des 2026
		expect(ics).toContain('DTSTART;VALUE=DATE:20261228');
		expect(ics).toContain('DTEND;VALUE=DATE:20261231');
		expect(ics).toContain('DESCRIPTION:Jam: 08.00-15.00');
		expect(namaBerkasIcs('Tashih calon guru')).toBe('tashih-calon-guru.ics');
	});
});

describe('Pengaturan editable & keamanan tautan', () => {
	it('menggabungkan pengaturan parsial tanpa menghapus field bawaan lain', () => {
		const hasil = gabungPengaturan(PENGATURAN_BAWAAN, {
			identitas: { ...PENGATURAN_BAWAAN.identitas, nama_navbar: 'Qiraati Sidoarjo' },
			bagian_aktif: { ...PENGATURAN_BAWAAN.bagian_aktif, faq: false }
		});
		expect(hasil.identitas.nama_navbar).toBe('Qiraati Sidoarjo');
		expect(hasil.bagian_aktif.faq).toBe(false);
		expect(hasil.bagian_aktif.profil).toBe(true);
		expect(hasil.hero.judul_sorotan).toBe(PENGATURAN_BAWAAN.hero.judul_sorotan);
	});

	it('menolak skema berbahaya pada urlAman dan menormalisasi nomor WhatsApp', () => {
		expect(urlAman('javascript:alert(1)')).toBe('');
		expect(urlAman('https://qiraatisidoarjo.com')).toBe('https://qiraatisidoarjo.com/');
		expect(urlAman('/profil', { izinkanRelatif: true })).toBe('/profil');
		expect(buatLinkWa('0857-1047-7372', 'Halo')).toBe('https://wa.me/6285710477372?text=Halo');
	});
});
