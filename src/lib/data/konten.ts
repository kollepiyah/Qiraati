// Data awal konten publik (agenda, hari libur, album dokumentasi, artikel).
// Seluruh data contoh ditandai jujur sebagai contoh dan kelak diambil dari Supabase.

export interface AgendaItem {
	id: string;
	judul: string;
	mulai: string;
	akhir: string;
	jam: string;
	tempat: string;
	peserta: string;
	catatan: string;
	jenis: 'kegiatan' | 'libur';
}

export interface FotoAlbum {
	id: string;
	url: string; // kosong = tampilkan bidang contoh jujur sampai pengurus mengunggah foto asli
	warnaContoh: 'tembaga' | 'cokelat' | 'midnight' | 'slate' | 'krem' | 'pasir';
	rasio: '16-10' | '4-3' | '3-4' | '5-4' | '1-1';
	lebar?: boolean;
	keterangan: string;
}

export interface AlbumDokumentasi {
	slug: string;
	judul: string;
	kategori: 'Pembinaan' | 'Tashih' | 'Pelatihan' | 'Rapat';
	tanggalMulai: string;
	tanggalAkhir: string;
	tempat: string;
	ringkasan: string;
	sampulUrl: string;
	warnaSampul: FotoAlbum['warnaContoh'];
	foto: FotoAlbum[];
}

export interface ArtikelItem {
	slug: string;
	judul: string;
	kategori: 'Panduan' | 'Pelatihan' | 'Pengumuman';
	tanggal: string;
	waktuBaca: string;
	ringkasan: string;
	isi: string[];
	ringkasDaftar: string[];
	tautanTerkait?: { teks: string; href: string };
	status: 'draf' | 'terbit';
}

export interface InfoHariKalender {
	hTgl: number;
	hBulan: number;
	hTahun: number;
	pasaran: string;
}

// Teks basmalah dari metadata resmi Ammu (DATA.meta.juz[0].teks), tidak diketik ulang
export const BASMALAH_RESMI = 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ';

export const BULAN_HIJRI = [
	'Muharram',
	'Shafar',
	'Rabiul Awal',
	'Rabiul Akhir',
	'Jumadil Awal',
	'Jumadil Akhir',
	'Rajab',
	"Sya'ban",
	'Ramadhan',
	'Syawal',
	"Dzulqo'dah",
	'Dzulhijjah'
] as const;

export const HARI_REFERENSI = '2026-12-24';

export const AGENDA_AWAL: AgendaItem[] = [
	{
		id: 'k-1',
		judul: 'Pembinaan guru wilayah timur',
		mulai: '2026-12-26',
		akhir: '2026-12-26',
		jam: '08.00-11.30',
		tempat: 'Balai pertemuan (contoh)',
		peserta: 'Guru TPQ wilayah timur',
		catatan: 'Membawa buku jilid dan alat tulis.',
		jenis: 'kegiatan'
	},
	{
		id: 'k-2',
		judul: 'Tashih calon guru',
		mulai: '2026-12-28',
		akhir: '2026-12-30',
		jam: '08.00-15.00',
		tempat: 'Kantor cabang (contoh)',
		peserta: 'Calon guru yang sudah terdaftar',
		catatan: 'Jadwal per lembaga dibagikan koordinator.',
		jenis: 'kegiatan'
	},
	{
		id: 'k-3',
		judul: 'Rapat koordinator lembaga',
		mulai: '2027-01-05',
		akhir: '2027-01-05',
		jam: '19.30-21.30',
		tempat: 'Kantor cabang (contoh)',
		peserta: 'Koordinator lembaga',
		catatan: '',
		jenis: 'kegiatan'
	},
	{
		id: 'k-4',
		judul: "Pelatihan waqaf dan ibtida'",
		mulai: '2027-01-16',
		akhir: '2027-01-17',
		jam: '08.00-15.30',
		tempat: 'Aula pelatihan (contoh)',
		peserta: 'Semua guru',
		catatan: 'Tanda di mushaf aplikasi dipakai sebagai bahan latihan.',
		jenis: 'kegiatan'
	},
	{
		id: 'k-5',
		judul: "Khotmil Qur'an guru",
		mulai: '2027-01-24',
		akhir: '2027-01-24',
		jam: '07.00-12.00',
		tempat: 'Masjid (contoh)',
		peserta: 'Semua guru',
		catatan: '',
		jenis: 'kegiatan'
	},
	{
		id: 'l-1',
		judul: 'Hari Raya Natal',
		mulai: '2026-12-25',
		akhir: '2026-12-25',
		jam: '',
		tempat: '',
		peserta: '',
		catatan: 'Hari libur nasional.',
		jenis: 'libur'
	},
	{
		id: 'l-2',
		judul: 'Tahun Baru Masehi',
		mulai: '2027-01-01',
		akhir: '2027-01-01',
		jam: '',
		tempat: '',
		peserta: '',
		catatan: 'Hari libur nasional.',
		jenis: 'libur'
	},
	{
		id: 'l-3',
		judul: "Isra Mi'raj Nabi Muhammad SAW",
		mulai: '2027-01-05',
		akhir: '2027-01-05',
		jam: '',
		tempat: '',
		peserta: '',
		catatan: 'Hari libur nasional.',
		jenis: 'libur'
	},
	{
		id: 'l-4',
		judul: 'Tahun Baru Imlek',
		mulai: '2027-02-06',
		akhir: '2027-02-06',
		jam: '',
		tempat: '',
		peserta: '',
		catatan: 'Hari libur nasional.',
		jenis: 'libur'
	},
	{
		id: 'l-5',
		judul: 'Hari Suci Nyepi',
		mulai: '2027-03-08',
		akhir: '2027-03-08',
		jam: '',
		tempat: '',
		peserta: '',
		catatan: 'Hari libur nasional.',
		jenis: 'libur'
	},
	{
		id: 'l-6',
		judul: 'Hari Raya Idul Fitri 1448 H',
		mulai: '2027-03-09',
		akhir: '2027-03-10',
		jam: '',
		tempat: '',
		peserta: '',
		catatan: 'Hari libur nasional.',
		jenis: 'libur'
	},
	{
		id: 'l-7',
		judul: 'Wafat Isa Al-Masih',
		mulai: '2027-03-26',
		akhir: '2027-03-26',
		jam: '',
		tempat: '',
		peserta: '',
		catatan: 'Hari libur nasional.',
		jenis: 'libur'
	}
];

export const ALBUM_AWAL: AlbumDokumentasi[] = [
	{
		slug: 'pembinaan-guru-wilayah-barat',
		judul: 'Pembinaan guru wilayah barat (contoh)',
		kategori: 'Pembinaan',
		tanggalMulai: '2026-12-19',
		tanggalAkhir: '2026-12-19',
		tempat: 'Balai pertemuan (contoh)',
		ringkasan:
			'Suasana pembinaan guru lembaga wilayah barat mengenai penataan kelas awal dan pencatatan perkembangan bacaan.',
		sampulUrl: '',
		warnaSampul: 'tembaga',
		foto: [
			{
				id: 'f1',
				url: '',
				warnaContoh: 'tembaga',
				rasio: '16-10',
				lebar: true,
				keterangan: 'Ruang balai pertemuan sebelum acara dimulai (foto contoh).'
			},
			{
				id: 'f2',
				url: '',
				warnaContoh: 'krem',
				rasio: '3-4',
				keterangan: 'Buku panduan jilid dan daftar hadir di meja panitia (foto contoh).'
			},
			{
				id: 'f3',
				url: '',
				warnaContoh: 'midnight',
				rasio: '4-3',
				keterangan: 'Sesi penyampaian materi oleh pemateri cabang (foto contoh).'
			},
			{
				id: 'f4',
				url: '',
				warnaContoh: 'cokelat',
				rasio: '16-10',
				lebar: true,
				keterangan: 'Catatan papan tulis mengenai urutan mengajar di kelas (foto contoh).'
			}
		]
	},
	{
		slug: 'tashih-calon-guru-gelombang-dua',
		judul: 'Tashih calon guru gelombang dua (contoh)',
		kategori: 'Tashih',
		tanggalMulai: '2026-12-07',
		tanggalAkhir: '2026-12-09',
		tempat: 'Kantor cabang (contoh)',
		ringkasan:
			'Pelaksanaan tashih calon guru gelombang kedua selama tiga hari dengan pembagian jadwal per lembaga.',
		sampulUrl: '',
		warnaSampul: 'cokelat',
		foto: [
			{
				id: 't1',
				url: '',
				warnaContoh: 'cokelat',
				rasio: '16-10',
				lebar: true,
				keterangan: 'Meja pendaftaran peserta hari pertama di kantor cabang (foto contoh).'
			},
			{
				id: 't2',
				url: '',
				warnaContoh: 'tembaga',
				rasio: '4-3',
				keterangan: 'Papan jadwal giliran per lembaga pada hari kedua (foto contoh).'
			},
			{
				id: 't3',
				url: '',
				warnaContoh: 'midnight',
				rasio: '3-4',
				keterangan: 'Ruang tunggu peserta sebelum giliran simak bacaan (foto contoh).'
			}
		]
	},
	{
		slug: 'pelatihan-waqaf-dan-ibtida-november',
		judul: "Pelatihan tanda waqaf dan ibtida' (contoh)",
		kategori: 'Pelatihan',
		tanggalMulai: '2026-11-21',
		tanggalAkhir: '2026-11-22',
		tempat: 'Aula pelatihan (contoh)',
		ringkasan:
			"Latihan membaca menggunakan tanda waqaf dan ibtida' bersama guru lembaga se-cabang selama dua hari.",
		sampulUrl: '',
		warnaSampul: 'midnight',
		foto: [
			{
				id: 'p1',
				url: '',
				warnaContoh: 'midnight',
				rasio: '16-10',
				lebar: true,
				keterangan: 'Tampilan layar peraga di aula pelatihan cabang (foto contoh).'
			},
			{
				id: 'p2',
				url: '',
				warnaContoh: 'tembaga',
				rasio: '1-1',
				keterangan: 'Peserta mencoba memasang aplikasi guru di ponsel masing-masing (foto contoh).'
			},
			{
				id: 'p3',
				url: '',
				warnaContoh: 'krem',
				rasio: '3-4',
				keterangan: 'Lembar panduan langkah latihan mandiri bagi guru (foto contoh).'
			}
		]
	},
	{
		slug: 'rapat-koordinator-lembaga-november',
		judul: 'Rapat koordinator lembaga menjelang akhir tahun (contoh)',
		kategori: 'Rapat',
		tanggalMulai: '2026-11-12',
		tanggalAkhir: '2026-11-12',
		tempat: 'Kantor cabang (contoh)',
		ringkasan:
			'Penyamaan jadwal kegiatan cabang bulan Desember hingga awal tahun berikutnya serta pengarahan persiapan tashih.',
		sampulUrl: '',
		warnaSampul: 'slate',
		foto: [
			{
				id: 'r1',
				url: '',
				warnaContoh: 'slate',
				rasio: '16-10',
				lebar: true,
				keterangan: 'Suasana ruang rapat koordinator lembaga pada malam hari (foto contoh).'
			},
			{
				id: 'r2',
				url: '',
				warnaContoh: 'tembaga',
				rasio: '4-3',
				keterangan: 'Pemaparan draf kalender kegiatan akhir tahun dan awal tahun (foto contoh).'
			}
		]
	}
];

export const ARTIKEL_AWAL: ArtikelItem[] = [
	{
		slug: 'cara-memakai-kalender-kegiatan',
		judul: 'Cara melihat jadwal cabang dan menyimpannya ke ponsel (contoh)',
		kategori: 'Panduan',
		tanggal: '2026-12-20',
		waktuBaca: '3 menit baca',
		ringkasan:
			'Langkah praktis membaca daftar kegiatan bulanan di situs ini, memahami tanda kegiatan beberapa hari, dan menyimpan jadwal ke kalender ponsel.',
		isi: [
			'Halaman kalender di situs ini menampilkan seluruh agenda cabang dan hari libur nasional per bulan. Anda dapat berpindah ke bulan sebelum atau sesudahnya lewat tombol panah di bagian atas daftar, lalu memakai tombol Bulan ini untuk kembali cepat ke bulan berjalan.',
			'Jika sebuah kegiatan berlangsung lebih dari satu hari, seperti tashih calon guru selama tiga hari, tanggal mulai dan tanggal selesai dihubungkan dengan garis bertitik. Penanda ini memudahkan guru membedakan agenda sehari dan agenda berurutan dalam sekali lihat.',
			'Untuk melihat informasi jam, lokasi, peserta, dan catatan panitia, ketuk tombol rincian pada baris kegiatan. Dari jendela rincian tersedia tombol salin rincian untuk grup WhatsApp lembaga dan simpan berkas kalender ke ponsel.'
		],
		ringkasDaftar: [
			'Buka menu Kalender untuk melihat agenda bulan berjalan.',
			'Gunakan tombol saring untuk melihat kegiatan cabang saja atau hari libur saja.',
			'Ketuk rincian pada agenda, lalu pilih Simpan ke kalender agar pengingat muncul di ponsel.'
		],
		tautanTerkait: { teks: 'Buka halaman kalender kegiatan', href: '/kalender' },
		status: 'terbit'
	},
	{
		slug: 'persiapan-mengikuti-tashih-calon-guru',
		judul: 'Hal yang perlu disiapkan sebelum mengikuti tashih calon guru (contoh)',
		kategori: 'Pelatihan',
		tanggal: '2026-12-14',
		waktuBaca: '4 menit baca',
		ringkasan:
			'Panduan praktis administrasi dan perlengkapan peserta agar pelaksanaan tashih selama tiga hari berjalan tertib.',
		isi: [
			'Pelaksanaan tashih calon guru biasanya dijadwalkan selama beberapa hari berturut-turut dan dibagi menurut wilayah atau lembaga. Pastikan Anda sudah menerima informasi hari dan sesi giliran dari koordinator lembaga masing-masing.',
			'Datanglah sekitar lima belas menit lebih awal dari jam mulai yang tertera di jadwal untuk mengisi daftar hadir dan menunggu panggilan sesi dengan tenang.',
			'Bawa buku panduan jilid, buku catatan pribadi, dan alat tulis sendiri agar catatan perbaikan dari penguji langsung bisa ditulis rapi. Periksa ulang jadwal satu hari sebelum keberangkatan di halaman kalender.'
		],
		ringkasDaftar: [
			'Pastikan hari dan sesi giliran sudah dikonfirmasi ke koordinator lembaga.',
			'Siapkan buku panduan jilid, buku catatan, dan alat tulis.',
			'Cek ulang jam mulai di halaman kalender sehari sebelum acara.'
		],
		tautanTerkait: { teks: 'Periksa jadwal tashih di kalender', href: '/kalender' },
		status: 'terbit'
	},
	{
		slug: 'memasang-aplikasi-guru-di-ponsel',
		judul: 'Cara memasang aplikasi guru di ponsel Android dan iPhone (contoh)',
		kategori: 'Panduan',
		tanggal: '2026-12-08',
		waktuBaca: '3 menit baca',
		ringkasan:
			'Penjelasan sederhana memasang aplikasi guru langsung dari peramban Chrome di Android atau Safari di iPhone tanpa perlu membuat akun.',
		isi: [
			'Sambil menunggu aplikasi Android tersedia di Google Play Store, guru sudah dapat memasang aplikasi langsung dari peramban ponsel sehingga tampil seperti aplikasi biasa di layar utama tanpa perlu mendaftar akun.',
			'Pada Android, ketuk tombol Buka Aplikasi di Chrome lalu pilih Pasang ke layar utama. Pada iPhone, buka melalui Safari, ketuk Bagikan, lalu pilih Tambahkan ke Layar Utama.',
			'Setelah terpasang, mushaf 15 baris, tanda waqaf cabang, dan kalender Hijriah lengkap seluruhnya bisa dibuka langsung dari ikon di layar utama ponsel.'
		],
		ringkasDaftar: [
			'Di Android, ketuk Buka Aplikasi di Chrome lalu pilih Pasang ke layar utama.',
			'Di iPhone, buka di Safari, ketuk Bagikan, lalu Tambahkan ke Layar Utama.',
			'Tidak perlu akun atau login; aplikasi langsung siap dipakai guru.'
		],
		tautanTerkait: { teks: 'Lihat jadwal kegiatan cabang', href: '/kalender' },
		status: 'terbit'
	}
];
