// Data awal konten publik (agenda, hari libur, album dokumentasi, artikel).
// Memakai istilah baku Qiraati Cabang Sidoarjo dan kelak diambil dari Supabase.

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
	url: string; // kosong = tampilkan bidang placeholder jujur sampai pengurus mengunggah foto asli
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
	kategori: 'Kajian' | 'Panduan' | 'Pelatihan' | 'Pengumuman';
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
		judul: 'MMQ Guru Qiraati Korcam Waru',
		mulai: '2026-12-26',
		akhir: '2026-12-26',
		jam: '08.00-11.30',
		tempat: 'Sekretariat Korcam Waru (menyesuaikan undangan)',
		peserta: 'Kepala lembaga dan guru bersyahadah Korcam Waru',
		catatan: 'Membawa mushaf, buku Qiraati 5 Jilid, Ghorib, dan Tajwid.',
		jenis: 'kegiatan'
	},
	{
		id: 'k-2',
		judul: 'Tashih Calon Guru Qiraati Cabang Sidoarjo',
		mulai: '2026-12-28',
		akhir: '2026-12-30',
		jam: '08.00-15.00',
		tempat: 'Sekretariat Koordinator Cabang Sidoarjo',
		peserta: 'Peserta LPD yang lulus Pra Tashih Korcam',
		catatan: 'Pembagian sesi per kecamatan diinformasikan oleh Amanah Sekretaris.',
		jenis: 'kegiatan'
	},
	{
		id: 'k-3',
		judul: 'Rapat Koordinasi 15 Korcam Sidoarjo',
		mulai: '2027-01-05',
		akhir: '2027-01-05',
		jam: '19.30-21.30',
		tempat: 'Sekretariat Koordinator Cabang Sidoarjo',
		peserta: 'Empat Amanah Cabang dan pengurus 15 Korcam',
		catatan: 'Menyelaraskan jadwal MMQ, LPD, dan persiapan Imtas periode Rajab.',
		jenis: 'kegiatan'
	},
	{
		id: 'k-4',
		judul: "Pembinaan Waqaf, Ibtida' & Metodologi 5 Jilid",
		mulai: '2027-01-16',
		akhir: '2027-01-17',
		jam: '08.00-15.30',
		tempat: 'Aula pembinaan cabang (menyesuaikan undangan)',
		peserta: 'Kepala lembaga dan guru bersyahadah se-Sidoarjo',
		catatan: 'Tanda waqaf pada mushaf aplikasi guru digunakan sebagai bahan simak bersama.',
		jenis: 'kegiatan'
	},
	{
		id: 'k-5',
		judul: 'Imtas (Imtihan Akhir Santri) Periode Rajab',
		mulai: '2027-01-24',
		akhir: '2027-01-24',
		jam: '07.00-12.00',
		tempat: 'Lokasi sesuai penetapan Korcab dan Korcam',
		peserta: 'Santri lulusan Pra Imtas dari TPQ Qiraati',
		catatan: 'Pastikan data peserta sudah dikonfirmasi melalui Korcam masing-masing.',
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
		slug: 'mmq-guru-qiraati-cabang-sidoarjo',
		judul: 'MMQ Guru Qiraati Cabang Sidoarjo',
		kategori: 'Pembinaan',
		tanggalMulai: '2026-12-19',
		tanggalAkhir: '2026-12-19',
		tempat: 'Sekretariat Koordinator Cabang Sidoarjo',
		ringkasan:
			"Pertemuan Majelis Mu'allimil Qur'an untuk tadarrus bersama, penyamaan bacaan, dan arahan metodologi Qiraati 5 Jilid.",
		sampulUrl: '',
		warnaSampul: 'tembaga',
		foto: [
			{
				id: 'f1',
				url: '',
				warnaContoh: 'tembaga',
				rasio: '16-10',
				lebar: true,
				keterangan: 'Suasana ruangan sebelum kegiatan MMQ dibuka.'
			},
			{
				id: 'f2',
				url: '',
				warnaContoh: 'krem',
				rasio: '3-4',
				keterangan: 'Buku Qiraati 5 Jilid, Ghorib, dan Tajwid bersama daftar hadir peserta.'
			},
			{
				id: 'f3',
				url: '',
				warnaContoh: 'midnight',
				rasio: '4-3',
				keterangan: 'Sesi penyampaian materi oleh Amanah Cabang.'
			},
			{
				id: 'f4',
				url: '',
				warnaContoh: 'cokelat',
				rasio: '16-10',
				lebar: true,
				keterangan: 'Tadarrus bersama dan penyamaan makhraj antar guru bersyahadah.'
			}
		]
	},
	{
		slug: 'tashih-calon-guru-dan-syahadah',
		judul: 'Tashih Calon Guru & Penyerahan Syahadah',
		kategori: 'Tashih',
		tanggalMulai: '2026-12-07',
		tanggalAkhir: '2026-12-09',
		tempat: 'Sekretariat Koordinator Cabang Sidoarjo',
		ringkasan:
			'Pelaksanaan tashih calon guru lulusan LPD selama tiga hari dengan pembagian sesi per Koordinator Kecamatan.',
		sampulUrl: '',
		warnaSampul: 'cokelat',
		foto: [
			{
				id: 't1',
				url: '',
				warnaContoh: 'cokelat',
				rasio: '16-10',
				lebar: true,
				keterangan: 'Meja pendaftaran peserta tashih hari pertama.'
			},
			{
				id: 't2',
				url: '',
				warnaContoh: 'tembaga',
				rasio: '4-3',
				keterangan: 'Jadwal giliran peserta per Korcam pada hari kedua.'
			},
			{
				id: 't3',
				url: '',
				warnaContoh: 'midnight',
				rasio: '3-4',
				keterangan: 'Sesi simak bacaan bersama Amanah Tashih cabang.'
			}
		]
	},
	{
		slug: 'pembinaan-waqaf-dan-metodologi-5-jilid',
		judul: "Pembinaan Al-Qur'an Waqaf Ibtida' & Metodologi 5 Jilid",
		kategori: 'Pelatihan',
		tanggalMulai: '2026-11-21',
		tanggalAkhir: '2026-11-22',
		tempat: 'Aula pembinaan cabang',
		ringkasan:
			"Latihan bersama penerapan tanda waqaf dan ibtida' pada mushaf 15 baris serta pendalaman metodologi Qiraati 5 Jilid.",
		sampulUrl: '',
		warnaSampul: 'midnight',
		foto: [
			{
				id: 'p1',
				url: '',
				warnaContoh: 'midnight',
				rasio: '16-10',
				lebar: true,
				keterangan: 'Peraga mushaf dan penjelasan empat warna tanda waqaf.'
			},
			{
				id: 'p2',
				url: '',
				warnaContoh: 'tembaga',
				rasio: '1-1',
				keterangan: 'Peserta mempraktikkan pembukaan tanda waqaf pada aplikasi guru.'
			},
			{
				id: 'p3',
				url: '',
				warnaContoh: 'krem',
				rasio: '3-4',
				keterangan: 'Catatan bersama mengenai penerapan di kelas TPQ dan Pra PTPT.'
			}
		]
	},
	{
		slug: 'rapat-koordinasi-15-korcam-sidoarjo',
		judul: 'Rapat Koordinasi 15 Korcam Sidoarjo',
		kategori: 'Rapat',
		tanggalMulai: '2026-11-12',
		tanggalAkhir: '2026-11-12',
		tempat: 'Sekretariat Koordinator Cabang Sidoarjo',
		ringkasan:
			'Penyamaan kalender kegiatan 15 Koordinator Kecamatan termasuk jadwal Imtas, LPD, dan pembinaan rutin menjelang pergantian tahun.',
		sampulUrl: '',
		warnaSampul: 'slate',
		foto: [
			{
				id: 'r1',
				url: '',
				warnaContoh: 'slate',
				rasio: '16-10',
				lebar: true,
				keterangan: 'Musyawarah pengurus empat Amanah Cabang bersama para Korcam.'
			},
			{
				id: 'r2',
				url: '',
				warnaContoh: 'tembaga',
				rasio: '4-3',
				keterangan: 'Pembahasan kalender Imtas periode Rajab dan Muharram.'
			}
		]
	}
];

export const ARTIKEL_AWAL: ArtikelItem[] = [
	{
		slug: 'hafal-al-quran-tanpa-menghafal-ruh-metode-qiraati',
		judul: "Hafal Al-Qur'an Tanpa Menghafal: Ruh Pendidikan Anak Usia Dini dalam Metode Qiraati",
		kategori: 'Kajian',
		tanggal: '2026-12-20',
		waktuBaca: '4 menit baca',
		ringkasan:
			"Renungan tentang bagaimana anak usia dini menyerap bacaan Al-Qur'an secara lembut tanpa paksaan melalui pembiasaan harian, talqin guru bersyahadah, dan suasana ceria.",
		isi: [
			"Banyak orang tua menyimpan harap agar buah hatinya akrab dengan Al-Qur'an sejak kecil, namun cemas bila target hafalan terasa berat dan menguras keceriaan masa kecil. Dari fitrah anak yang mudah menyerap bunyi di sekitarnya inilah ruh besar Metode Qiraati berpijak: anak bisa karena terbiasa, hafal Al-Qur'an tanpa menghafal.",
			"Dalam riwayat Shahih Muslim, sahabiyah Ummu Hisyam binti Haritsah menuturkan bahwa dirinya hafal Surah Qaf bukan karena memaksa diri duduk menghafal, melainkan karena rutin menyimak Rasulullah SAW membacanya setiap Jumat di atas mimbar. Imam Al-Ghazali pun mengumpamakan hati anak kecil sebagai permata polos yang merekam kebaikan dengan lembut ketika dibiasakan tanpa tekanan.",
			"Ilmu perkembangan otak modern menguatkan hikmah tersebut. Pada masa emas usia dini, sambungan sel saraf anak berkembang pesat dan sangat peka terhadap bunyi, makhraj, serta irama bacaan. Metode Qiraati merawat kelenturan ini dengan tiga cara: menanam bunyi yang benar tanpa mengeja sejak langkah awal lewat talqin dan sima'i, menghadirkan suasana belajar yang ceria di TPQ Pagi, serta mengulang bacaan secara tenang setiap hari dengan prasangka baik (husnudzan).",
			"Ketika hati anak merasa aman bersama guru bersyahadah yang sabar dan orang tua yang mendukung di rumah, ayat-ayat Al-Qur'an berpindah ke ingatan jangka panjang secara alami. Inilah bekal utama sebelum anak melangkah ke jenjang Pra PTPT dan PTPT pola lajo."
		],
		ringkasDaftar: [
			'Tanamkan bunyi dan tajwid yang benar sejak awal tanpa mengeja.',
			'Jaga suasana belajar yang hangat, ceria, dan dilandasi husnudzan.',
			'Utamakan pengulangan harian yang tenang bersama guru bersyahadah dan dukungan rumah.'
		],
		tautanTerkait: { teks: 'Pelajari lima pilar program Qiraati', href: '/profil#lima-pilar' },
		status: 'terbit'
	},
	{
		slug: 'mengenal-lima-pilar-qiraati-dan-kaderisasi-lpd',
		judul: 'Mengenal Lima Pilar Program Qiraati dan Peran LPD bagi Calon Guru',
		kategori: 'Panduan',
		tanggal: '2026-12-14',
		waktuBaca: '4 menit baca',
		ringkasan:
			'Gambaran ringkas alur berjenjang TPQ Pagi, Pra PTPT, PTPT pola lajo, PPPH, dan PKBM beserta jalur kaderisasi guru bersyahadah lewat LPD.',
		isi: [
			"Menuju visi hafal Al-Qur'an di usia dini (di bawah 9 tahun), pendidikan Qiraati disusun dalam lima pilar yang saling terhubung: TPQ Pagi, Pra PTPT, PTPT, PPPH, dan PKBM. Setiap pilar memiliki tujuan jelas agar santri bertumbuh sesuai kesiapan bacaan dan usianya.",
			"TPQ Pagi (bersama TPQ Sore/Reguler) menjadi fondasi bacaan tartil memakai buku Qiraati 5 Jilid, Ghorib, dan Tajwid hingga lulus Imtas. Lulusannya melangkah ke Pra PTPT untuk membiasakan tadarrus bin-nazhar bertahap dari setengah juz hingga 3 juz sekali duduk sebelum memasuki PTPT (Pasca TPQ Program Tahfizh) pola lajo, yakni menghafal 30 juz bil-ghaib pulang-pergi tanpa harus mondok.",
			"Selepas PTPT, santri dapat melanjutkan pendalaman hadits di PPPH (Pasca PTPT Program Hadits). Sementara itu, PKBM hadir sebagai pendidikan umum pendamping agar santri tetap memperoleh ijazah formal resmi tanpa memecah fokus pada Al-Qur'an.",
			"Seluruh pilar ini ditopang oleh LPD (Lembaga Pembinaan Dewasa). Setiap guru yang mengajar wajib menempuh pembinaan di LPD, lulus Pra Tashih di Koordinator Kecamatan dan Tashih di Koordinator Cabang, serta memegang Syahadah Qiraati agar mutu bacaan yang diwariskan kepada santri selalu terjaga."
		],
		ringkasDaftar: [
			'Lima pilar: TPQ Pagi, Pra PTPT, PTPT pola lajo, PPPH, dan PKBM.',
			'Standar evaluasi santri berjalan bertahap dari kenaikan halaman, Imtas, hingga imtihan terbuka.',
			'Seluruh guru Qiraati dibina melalui LPD dan wajib bersyahadah sebelum mengajar.'
		],
		tautanTerkait: { teks: 'Baca profil lengkap Cabang Sidoarjo', href: '/profil' },
		status: 'terbit'
	},
	{
		slug: 'panduan-aplikasi-guru-dan-kalender-cabang',
		judul: 'Panduan Memasang Aplikasi Guru dan Menyimpan Jadwal MMQ ke Ponsel',
		kategori: 'Panduan',
		tanggal: '2026-12-08',
		waktuBaca: '3 menit baca',
		ringkasan:
			'Cara singkat memasang Aplikasi Guru di ponsel Android atau iPhone tanpa akun serta membagikan jadwal MMQ, Imtas, dan tashih ke grup lembaga.',
		isi: [
			"Agar mudah dijangkau saat mengajar maupun menghadiri MMQ, Al-Qur'an Waqaf Ibtida' 15 baris 604 halaman dan kalender Hijriah lengkap tersedia di Aplikasi Guru Qiraati Cabang Sidoarjo tanpa perlu mendaftar akun atau memasukkan kata sandi.",
			'Untuk memasangnya di ponsel Android, ketuk tombol Buka Aplikasi di bagian bawah beranda atau kaki situs saat memakai Chrome lalu pilih Pasang ke layar utama. Di iPhone, buka situs ini lewat Safari, ketuk Bagikan, lalu pilih Tambahkan ke Layar Utama.',
			'Untuk membagikan jadwal MMQ, Tashih, atau Imtas ke grup WhatsApp lembaga, buka menu Kalender, ketuk Rincian pada kegiatan yang dimaksud, lalu pilih Salin rincian atau Simpan ke kalender HP agar pengingat muncul otomatis.'
		],
		ringkasDaftar: [
			'Di Android: buka di Chrome, ketuk Buka Aplikasi, lalu pilih Pasang ke layar utama.',
			'Di iPhone: buka di Safari, ketuk Bagikan, lalu pilih Tambahkan ke Layar Utama.',
			'Gunakan tombol Rincian di halaman Kalender untuk menyalin jadwal ke WhatsApp atau menyimpannya ke ponsel.'
		],
		tautanTerkait: { teks: 'Buka halaman kalender kegiatan', href: '/kalender' },
		status: 'terbit'
	}
];
