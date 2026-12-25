import { describe, expect, it } from 'vitest';
import {
	agendaDariBaris,
	agendaKeBaris,
	albumDariBaris,
	albumKeBaris,
	amanahDariBaris,
	amanahKeBaris,
	artikelDariBaris,
	artikelKeBaris,
	bangunEmailAuthAmanah,
	bersihkanUsername,
	DOMAIN_EMAIL_AMANAH,
	galatTanpaBaris,
	pesanGalatSupabase,
	petaWaqafDariBaris,
	qariDariBaris,
	qariKeBaris,
	tabelBelumSiap,
	tampilUsernameAmanah,
	waqafRiwayatDariBaris,
	waqafRiwayatKeBaris
} from './pemetaan';

describe('Pemetaan baris Supabase iQiraati', () => {
	it('memetakan AgendaItem pulang-pergi tanpa kehilangan korcam', () => {
		const asal = {
			id: 'kc-99',
			judul: 'MMQ Korcam Waru',
			mulai: '2026-12-26',
			akhir: '2026-12-26',
			jam: '08.00-11.30',
			tempat: 'Waru',
			peserta: 'Guru Qiraati',
			catatan: 'Bawa mushaf',
			jenis: 'korcam' as const,
			korcam: 'Waru'
		};
		const baris = agendaKeBaris(asal);
		expect(baris.korcam).toBe('Waru');
		expect(agendaDariBaris(baris)).toEqual(asal);
	});

	it('menghapus korcam saat jenis agenda umum', () => {
		const baris = agendaKeBaris({
			id: 'u-1',
			judul: 'Rakor Cabang',
			mulai: '2027-01-05',
			akhir: '2027-01-05',
			jam: '19.30-21.30',
			tempat: 'Sekretariat',
			peserta: '15 Korcam',
			catatan: '',
			jenis: 'umum',
			korcam: 'Waru'
		});
		expect(baris.korcam).toBeNull();
		expect(agendaDariBaris(baris).korcam).toBeUndefined();
	});

	it('memetakan ArtikelItem pulang-pergi termasuk referensi dan tautan terkait', () => {
		const asal = {
			id: 'art-1',
			slug: 'adab-membaca-waqaf',
			judul: 'Adab Membaca Waqaf',
			kategori: 'Kajian',
			tanggal: '2026-12-24',
			waktuBaca: '4 menit baca',
			ringkasan: 'Ringkasan singkat.',
			isi: ['Paragraf 1'],
			isiHtml: '<p>Paragraf 1</p>',
			penulis: 'Amanah Cabang',
			penulisKeterangan: 'Sidoarjo',
			penulisFotoUrl: 'https://contoh.test/foto.jpg',
			gambarUrl: 'https://contoh.test/sampul.jpg',
			unggulan: true,
			referensi: [{ judul: 'Pedoman Qiraati', url: 'https://qiraatisidoarjo.com' }],
			ringkasDaftar: ['Poin 1'],
			tautanTerkait: { teks: 'Buka Kalender', href: '/kalender' },
			status: 'terbit' as const
		};
		const balik = artikelDariBaris(artikelKeBaris(asal));
		expect(balik).toEqual(asal);
	});

	it('memetakan AlbumDokumentasi dan QariItem', () => {
		const album = {
			slug: 'tashih-desember',
			judul: 'Tashih Desember',
			kategori: 'Tashih' as const,
			tanggalMulai: '2026-12-20',
			tanggalAkhir: '2026-12-21',
			tempat: 'Sidoarjo',
			ringkasan: 'Tashih calon guru',
			sampulUrl: 'https://contoh.test/a.jpg',
			warnaSampul: 'tembaga' as const,
			foto: []
		};
		expect(albumDariBaris(albumKeBaris(album))).toEqual(album);

		const qari = { id: 'Alafasy_128kbps', nama: 'Misyari', aktif: true, bawaan: true };
		expect(qariDariBaris(qariKeBaris(qari, 0))).toEqual(qari);
	});

	it('membangun dan menampilkan username internal pola Ammu (@iqiraati.local)', () => {
		expect(DOMAIN_EMAIL_AMANAH).toBe('@iqiraati.local');
		expect(bersihkanUsername(' @Tashih_01 ')).toBe('tashih_01');
		expect(bangunEmailAuthAmanah('tashih')).toBe('tashih@iqiraati.local');
		expect(bangunEmailAuthAmanah('Admin.Cabang')).toBe('admin.cabang@iqiraati.local');
		expect(bangunEmailAuthAmanah('boss@gmail.com')).toBe('boss@gmail.com');
		expect(bangunEmailAuthAmanah('a')).toBe('');
		expect(bangunEmailAuthAmanah('ada spasi')).toBe('adaspasi@iqiraati.local');
		expect(tampilUsernameAmanah('tashih@iqiraati.local')).toBe('tashih');
		expect(tampilUsernameAmanah('boss@gmail.com')).toBe('boss@gmail.com');
	});

	it('menandai akunSaya pada Amanah Cabang saat username atau surel cocok', () => {
		const baris = amanahKeBaris({
			id: 'adm-1',
			nama: 'Ustadz Anas',
			username: 'sekretariat',
			surel: 'sekretariat@iqiraati.local',
			peran: 'Amanah Sekretaris',
			status: 'aktif'
		});
		expect(baris.username).toBe('sekretariat');
		expect(baris.surel).toBe('sekretariat@iqiraati.local');
		const hasil = amanahDariBaris(baris, 'SEKRETARIAT@iqiraati.local');
		expect(hasil.akunSaya).toBe(true);
		expect(hasil.username).toBe('sekretariat');
		expect(hasil.peran).toBe('Amanah Sekretaris');
	});

	it('membersihkan peta tanda waqaf dan riwayat waqaf dari baris DB', () => {
		const peta = petaWaqafDariBaris([
			{
				halaman: 24,
				tanda: [
					{ id: 't1', jenis: 'waqaf', x1: 20, x2: 40, y: 50 },
					{ id: 'rusak', jenis: 'aneh', x1: 1, x2: 2, y: 3 }
				]
			},
			{ halaman: 999, tanda: [{ id: 't2', jenis: 'washal', x1: 10, x2: 20, y: 30 }] },
			{ halaman: 6, tanda: [] }
		]);
		expect(Object.keys(peta)).toEqual(['6', '24']);
		expect(peta['24']).toHaveLength(1);
		// Halaman yang dikosongkan cabang harus sampai ke perangkat sebagai kosong, bukan "tidak ada kabar"
		expect(peta['6']).toEqual([]);

		const riw = {
			id: 'rev-1',
			halaman: 24,
			oleh: 'Amanah Tashih',
			waktu: '24 Des 2026, 20.00 WIB',
			ringkas: '1 ditambah',
			catatan: 'Catatan',
			snapshot: [{ id: 't1', jenis: 'waqaf' as const, x1: 20, x2: 40, y: 50 }],
			aktif: true
		};
		expect(waqafRiwayatDariBaris(waqafRiwayatKeBaris(riw))).toEqual(riw);
	});

	it('mendeteksi tabel belum siap dan menerjemahkan galat Supabase', () => {
		expect(tabelBelumSiap({ code: 'PGRST205', message: 'Could not find the table' })).toBe(true);
		expect(tabelBelumSiap({ code: '42P01', message: 'relation does not exist' })).toBe(true);
		expect(tabelBelumSiap({ code: '42501', message: 'permission denied' })).toBe(false);

		expect(pesanGalatSupabase({ message: 'Invalid login credentials' })).toContain('Username atau kata sandi');
		expect(pesanGalatSupabase({ code: '42501', message: 'row-level security' })).toContain('Amanah Cabang aktif');
		expect(pesanGalatSupabase({ code: 'PGRST205' })).toContain('migrasi SQL');
		// Safari di iPhone menyebut sambungan putus dengan kalimatnya sendiri
		for (const message of ['TypeError: Failed to fetch', 'TypeError: Load failed']) {
			expect(pesanGalatSupabase({ message })).toContain('Periksa internet');
		}
	});

	it('menganggap gagal bila database menjawab tanpa satu baris pun yang berubah', () => {
		const galat = { code: '42501', message: 'permission denied' };
		expect(galatTanpaBaris({ data: null, error: galat })).toBe(galat);
		expect(galatTanpaBaris({ data: [{ id: 'a' }], error: null })).toBeNull();
		expect(pesanGalatSupabase(galatTanpaBaris({ data: [], error: null }))).toContain('tidak mengubah apa pun');
	});
});
