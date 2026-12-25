// Data awal konten publik (agenda umum & Korcam, album dokumentasi, artikel).
// Memakai istilah baku Qiraati Cabang Sidoarjo dan kelak diambil dari Supabase.

export type JenisAgenda = 'umum' | 'korcam';

export interface AgendaItem {
	id: string;
	judul: string;
	mulai: string;
	akhir: string;
	jam: string;
	tempat: string;
	peserta: string;
	catatan: string;
	jenis: JenisAgenda;
	korcam?: string;
}

export interface FotoAlbum {
	id: string;
	url: string; // kosong = tampilkan bidang placeholder jujur sampai Amanah Cabang mengunggah foto asli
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

export interface ReferensiArtikel {
	judul: string;
	url: string;
}

export interface ArtikelItem {
	id?: string;
	slug: string;
	judul: string;
	kategori: string;
	tanggal: string;
	waktuBaca: string;
	ringkasan: string;
	isi: string[];
	isiHtml?: string;
	penulis?: string;
	penulisKeterangan?: string;
	penulisFotoUrl?: string;
	gambarUrl?: string;
	unggulan?: boolean;
	referensi?: ReferensiArtikel[];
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
		id: 'kc-1',
		judul: 'MMQ Guru Qiraati Korcam Waru',
		mulai: '2026-12-26',
		akhir: '2026-12-26',
		jam: '08.00-11.30',
		tempat: 'Sekretariat Korcam Waru (menyesuaikan undangan)',
		peserta: 'Kepala lembaga dan guru bersyahadah Korcam Waru',
		catatan: 'Membawa mushaf, buku Qiraati 5 Jilid, Ghorib, dan Tajwid.',
		jenis: 'korcam',
		korcam: 'Waru'
	},
	{
		id: 'u-1',
		judul: 'Tashih Calon Guru Qiraati Cabang Sidoarjo',
		mulai: '2026-12-28',
		akhir: '2026-12-30',
		jam: '08.00-15.00',
		tempat: 'Sekretariat Koordinator Cabang Sidoarjo',
		peserta: 'Peserta LPD yang lulus Pra Tashih Korcam',
		catatan: 'Pembagian sesi per kecamatan diinformasikan oleh Amanah Sekretaris.',
		jenis: 'umum'
	},
	{
		id: 'u-2',
		judul: 'Rapat Koordinasi 15 Korcam Sidoarjo',
		mulai: '2027-01-05',
		akhir: '2027-01-05',
		jam: '19.30-21.30',
		tempat: 'Sekretariat Koordinator Cabang Sidoarjo',
		peserta: 'Empat Amanah Cabang dan Amanah 15 Korcam',
		catatan: 'Menyelaraskan jadwal MMQ, LPD, dan persiapan Imtas periode Rajab.',
		jenis: 'umum'
	},
	{
		id: 'kc-2',
		judul: 'Haflah Khataman & Imtihan Santri Korcam Taman',
		mulai: '2027-01-10',
		akhir: '2027-01-10',
		jam: '07.30-12.00',
		tempat: 'Wilayah Korcam Taman (menyesuaikan undangan)',
		peserta: 'Santri khatam TPQ, wali santri, dan guru Qiraati Korcam Taman',
		catatan: 'Acara khataman bersama dan imtihan terbuka santri lulusan Imtas.',
		jenis: 'korcam',
		korcam: 'Taman'
	},
	{
		id: 'u-3',
		judul: "Pembinaan Al-Qur'an Waqaf Ibtida' & Metodologi 5 Jilid",
		mulai: '2027-01-16',
		akhir: '2027-01-17',
		jam: '08.00-15.30',
		tempat: 'Aula pembinaan cabang (menyesuaikan undangan)',
		peserta: 'Kepala lembaga dan guru bersyahadah se-Sidoarjo',
		catatan: "Mushaf Al-Qur'an Waqaf Ibtida' pada aplikasi i-Qiraati digunakan sebagai bahan simak bersama.",
		jenis: 'umum'
	},
	{
		id: 'u-4',
		judul: 'Imtas (Imtihan Akhir Santri) Periode Rajab',
		mulai: '2027-01-24',
		akhir: '2027-01-24',
		jam: '07.00-12.00',
		tempat: 'Lokasi sesuai penetapan Korcab dan Korcam',
		peserta: 'Santri lulusan Pra Imtas dari TPQ Qiraati',
		catatan: 'Pastikan data peserta sudah dikonfirmasi melalui Korcam masing-masing.',
		jenis: 'umum'
	},
	{
		id: 'kc-3',
		judul: 'Khataman & Seremonial PTPT Korcam Sedati',
		mulai: '2027-01-31',
		akhir: '2027-01-31',
		jam: '08.00-12.00',
		tempat: 'Wilayah Korcam Sedati (menyesuaikan undangan)',
		peserta: 'Santri PTPT, wali santri, dan pengajar Korcam Sedati',
		catatan: 'Khataman dan seremonial kenaikan kelas tahfizh pola lajo.',
		jenis: 'korcam',
		korcam: 'Sedati'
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
				keterangan: 'Musyawarah Empat Amanah Cabang bersama para Korcam.'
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
		id: "art-almanshur-2",
		slug: "mengukir-di-atas-batu-merawat-permata-jiwa-rahasia-plastisitas-otak-anak-usia-dini-dalam-c",
		judul: "Mengukir di Atas Batu, Merawat Permata Jiwa: Rahasia Plastisitas Otak Anak Usia Dini dalam Cahaya Metode Qiraati",
		kategori: "Pendidikan Al-Qur'an Usia Dini",
		tanggal: "2026-11-28",
		waktuBaca: "4 menit baca",
		penulis: "Rahman Fanani",
		gambarUrl: "https://rzwefjilxzsqlokkwiyt.supabase.co/storage/v1/object/public/branding/web_almanshur/artikel/1795853783191-geminigeneratedimagegbpyllgbpyllgbpy.jpg",
		unggulan: true,
		ringkasan: "Mengetahui betapa lembutnya \"tanah liat\" otak anak membuat kita sadar satu hal penting: cara kita menyentuhnya harus tepat dan penuh kehati-hatian. Di sinilah letak keindahan Metode Qiraati yang disusun oleh KH. Dachlan Salim Zarkasyi sejak tahun 1963, dan kini dirawat secara berkesinambungan oleh guru kita Ust. H. Bunyamin Dachlan dalam lima pilar program Qiraati.",
		isi: ["Mengetahui betapa lembutnya \"tanah liat\" otak anak membuat kita sadar satu hal penting: cara kita menyentuhnya harus tepat dan penuh kehati-hatian. Di sinilah letak keindahan Metode Qiraati yang disusun oleh KH. Dachlan Salim Zarkasyi sejak tahun 1963, dan kini dirawat secara berkesinambungan oleh guru kita Ust. H. Bunyamin Dachlan dalam lima pilar program Qiraati."],
		isiHtml: "<p>Pada tulisan sebelumnya, kita telah merenungi bersama ruh besar Qiraati 5 jilid yaitu: <strong>hafal Al-Qur’an tanpa menghafal</strong>. Melalui kisah sahabiyah mulia Ummu Hisyam binti Haritsah <em>radhiyallahu ‘anha</em> yang hafal Surah Qaf hanya karena rutin menyimak khutbah Jumat Rasulullah SAW, kita belajar bahwa Al-Qur’an sejatinya masuk ke dada bukan lewat paksaan, melainkan lewat ketenangan dan rasa cinta.</p><p>Dari sana, mungkin terbersit sebuah tanya di hati Ayah dan Bunda: <em>mengapa cara yang tampak begitu sederhana itu justru bekerja sangat ajaib pada anak usia dini—bahkan mulai usia tiga tahun?</em></p><p>Jawabannya ternyata mempertemukan dua cahaya yang saling menguatkan: penemuan ilmu sains modern tentang otak anak, dan kearifan para ulama terdahulu.</p><img src=\"https://rzwefjilxzsqlokkwiyt.supabase.co/storage/v1/object/public/branding/web_almanshur/artikel/1795853952533-geminigeneratedimageobtyiqobtyiqobty.jpg\" alt=\"Gemini_Generated_Image_obtyiqobtyiqobty.jpeg\" loading=\"lazy\" decoding=\"async\" /><h3>Kehebatan Otak Anak Usia Dini dalam Kacamata Sains dan Teladan Ulama</h3><p>Para ahli perkembangan anak menyebut rentang usia awal kehidupan sebagai <em>masa emas</em> (<em>golden age</em>). Penamaan ini bukan tanpa alasan. Riset ilmu saraf mencatat bahwa saat anak menginjak usia 3 tahun, pertumbuhan otaknya sudah mencapai sekitar 80 persen dari ukuran otak orang dewasa—dan mendekati 90 persen saat ia berusia 5 tahun. Di masa ini, lebih dari satu juta sambungan sel saraf baru terbentuk setiap detiknya.</p><p>Keajaiban terbesar di balik cepatnya anak belajar adalah apa yang disebut sains sebagai <strong>plastisitas otak</strong>—yakni kelenturan luar biasa otak anak untuk menyerap dan membentuk jaringan ingatan baru. Bayangkan segumpal tanah liat yang masih basah dan lembut. Sentuhan jari sekecil apa pun langsung meninggalkan jejak yang jelas. Begitu pula otak anak usia dini: telinga mereka berada di masa paling peka untuk menangkap kehalusan bunyi, panjang-pendek bacaan, dan irama bahasa tanpa perlu berpikir keras.</p><p>Jauh sebelum laboratorium sains meneliti otak manusia, khazanah Islam telah lebih dulu menyaksikan keajaiban ini. Tengoklah teladan nyata ulama agung <strong>Imam asy-Syafi’i</strong> <em>rahimahullah</em>. Dalam catatan sejarah <em>Siyar A’lam an-Nubala’</em>, beliau berkisah dengan penuh syukur, <em>\"Aku hafal Al-Qur’an saat usiaku tujuh tahun, dan aku hafal kitab Al-Muwaththa’ saat usiaku sepuluh tahun.\"</em></p><p>Maka tidak heran bila di dunia pesantren kita begitu akrab dengan ungkapan hikmah: <em>\"Belajar di waktu kecil itu bagaikan mengukir di atas batu.\"</em> Ukiran yang digoreskan saat masa emas ini akan melekat kuat hingga ia menua.</p><p>Rasulullah SAW pun mengingatkan bahwa setiap anak lahir dalam keadaan <em>fitrah</em>—suci dan bersih—sementara orang tua serta lingkungannyalah yang kelak memberi warna. Senada dengan itu, Imam Al-Ghazali mengumpamakan hati anak kecil laksana permata murni yang belum tergores, siap menerima ukiran kebaikan apa saja yang diarahkan kepadanya. Sementara tabib sekaligus ulama besar Ibnu Sina berpesan agar pendidikan anak merawat seluruh potensinya secara utuh: jasmani, akal, jiwa, dan akhlaknya.</p><img src=\"https://rzwefjilxzsqlokkwiyt.supabase.co/storage/v1/object/public/branding/web_almanshur/artikel/1795853973866-geminigeneratedimageobtyiqobtyiqobty-1.jpg\" alt=\"Gemini_Generated_Image_obtyiqobtyiqobty (1).jpeg\" loading=\"lazy\" decoding=\"async\" /><h3>Cara Lembut Metode Qiraati Memanfaatkan Plastisitas Otak Anak.</h3><p>Mengetahui betapa lembutnya \"tanah liat\" otak anak membuat kita sadar satu hal penting: cara kita menyentuhnya harus tepat dan penuh kehati-hatian. Di sinilah letak keindahan <strong>Metode Qiraati</strong> yang dirintis oleh KH. Dachlan Salim Zarkasyi sejak tahun 1963, dan kini dirawat secara berkesinambungan oleh guru kita Ust. H. Bunyamin Dachlan dalam lima pilar program Qiraati.</p><p>Ada tiga cara lembut bagaimana Metode Qiraati memanfaatkan kelenturan otak anak usia dini:</p><p>Pertama, <strong>menanam bunyi yang benar sejak langkah pertama</strong>. Dalam ilmu perkembangan otak, memperbaiki kebiasaan yang terlanjur salah jauh lebih sulit daripada membangun jalur ingatan yang benar sejak awal. Karena itu, metode Qiraati tidak mengajari anak mengeja huruf secara terputus-putus, melainkan langsung menuntun mereka melafalkan huruf dan bacaan sesuai tajwid yang fasih. Anak belajar lewat <em>talqin</em> (menirukan langsung lisan guru) dan <em>sima’i</em> (menyimak dengan saksama), sehingga kepekaan telinga masa emas mereka langsung merekam bacaan yang benar.</p><p>Kedua, <strong>belajar dengan ceria sesuai dunia anak</strong>. Psikolog perkembangan Jean Piaget menjelaskan bahwa anak usia 3 hingga 5 tahun memahami dunia lewat benda nyata, gambar, dan permainan—bukan lewat duduk kaku mendengar penjelasan rumit. Di tahap awal Qiraati seperti TPQ Pagi, huruf-huruf hijaiyyah dikenalkan lewat alat peraga dan suasana bermain sambil belajar. Mata yang melihat, telinga yang mendengar, dan lisan yang mengucap dalam keceriaan membuat jejak ingatan di otak anak tertanam jauh lebih dalam.</p><p>Ketiga, <strong>pengulangan harian dalam pelukan ketenangan</strong>. Jalur ingatan di otak anak ibarat jalan setapak di kebun: semakin sering dilalui dengan tenang setiap hari, jalannya kian mulus hingga kaki melangkah otomatis tanpa beban. Penelitian sains juga menegaskan bahwa tekanan dan rasa takut justru memicu stres yang menghambat daya serap otak. Sebaliknya, sapaan hangat guru yang sabar dan penuh kasih sayang membuka gerbang belajar anak selebar-lebarnya.</p><p>Dalam bahasa tasawwuf, rasa aman itulah yang melahirkan ketenangan batin (<em>sakinah</em>). Dan dari hati yang tenang serta penuh prasangka baik, tumbuhlah <em>mahabbah</em>—cinta yang tulus kepada Al-Qur’an dan Sang Pemilik Kalam.</p><p>Ayah dan Bunda yang dimuliakan Allah, masa emas buah hati kita hanya datang sekali dan berlalu begitu cepat. Jika kita tidak segera mengukir permata jiwanya dengan lembut oleh huruf-huruf wahyu, riuh rendah zaman dan layar gawai tidak akan ragu mengukirnya dengan hal lain.</p><p>Mari kita hadirkan Al-Qur’an sejak dini tanpa tergesa-gesa dan tanpa paksaan. Sebab tatkala kalam Ilahi terukir di atas batu ingatan sejak belia dengan siraman kasih sayang, insyaAllah ia akan tumbuh menjadi cahaya yang mencerdaskan akal sekaligus melembutkan hati buah hati kita sepanjang hayatnya.<br /><br /><em>Pati, 28 Nopember 2026.</em></p>",
		referensi: [
			{
				judul: "M. Suyadi (2018), \"Pendidikan Islam Anak Usia Dini dalam Perspektif Neurosains\"",
				url: "https://www.researchgate.net/publication/338769940_PENDIDIKAN_ISLAM_ANAK_USIA_DINI_DALAM_PERSPEKTIF_NEUROSAINS_ROBOTIK_AKADEMIK_DAN_SAINTIFIK"
			},
			{
				judul: "Center on the Developing Child at Harvard University, \"The Timing and Quality of Early Experiences Combine to Shape Brain Architecture\" (Working Paper No. 5)",
				url: "https://developingchild.harvard.edu/wp-content/uploads/2024/10/Timing_Quality_Early_Experiences-1.pdf"
			},
			{
				judul: "Ringkasan konsep Brain Architecture",
				url: "https://developingchild.harvard.edu/key-concept/brain-architecture/"
			},
			{
				judul: "Patricia K. Kuhl (2010), \"Brain Mechanisms in Early Language Acquisition\", Neuron, 67(5), 713–727",
				url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC2947444/"
			},
			{
				judul: "Imam Syamsuddin adz-Dzahabi, Siyar A’lam an-Nubala’, Juz 10, Biografi Imam asy-Syafi’i (hlm. 11–12)",
				url: "https://www.islamweb.net/ar/library/content/60/1668/%D8%A7%D9%84%D8%A5%D9%85%D8%A7%D9%85-%D8%A7%D9%84%D8%B4%D8%A7%D9%81%D8%B9%D9%8A"
			},
			{
				judul: "Imam al-Bukhari, Shahih al-Bukhari, Kitab al-Jana’iz, hadits no. 1358 (Setiap anak dilahirkan di atas fitrah)",
				url: "https://sunnah.com/bukhari:1358"
			},
			{
				judul: "Imam al-Bukhari, Shahih al-Bukhari, Kitab Fadha’il al-Qur’an, hadits no. 5027 (Sebaik-baik kalian adalah yang belajar Al-Qur’an dan mengajarkannya)",
				url: "https://sunnah.com/bukhari:5027"
			},
			{
				judul: "Imam Abu Hamid al-Ghazali, Ihya’ ‘Ulumuddin, Kitab Riyadhatin Nafs wa Tahdzibil Akhlaq, Bab Bayan ath-Thariq fi Riyadhatish Shibyan",
				url: "https://www.islamweb.net/ar/library/content/411/6175/%D8%A8%D9%8A%D8%A7%D9%86-%D8%A7%D9%84%D8%B7%D8%B1%D9%8A%D9%82-%D9%81%D9%8A-%D8%B1%D9%8A%D8%A7%D8%B6%D8%A9-%D8%A7%D9%84%D8%B5%D8%A8%D9%8A%D8%A7%D9%86-%D9%81%D9%8A-%D8%A3%D9%88%D9%84-%D8%A7%D9%84%D9%86%D8%B4%D9%88-%D9%88%D9%88%D8%AC%D9%87-%D8%AA%D8%A3%D8%AF%D9%8A%D8%A8%D9%87%D9%85-%D9%88%D8%AA%D8%AD%D8%B3%D9%8A%D9%86-%D8%A3%D8%AE%D9%84%D8%A7%D9%82%D9%87%D9%85"
			},
			{
				judul: "Jamalludin Rahmat, Rizki Yunita Putri, & Ayu Azhari (2020), \"Pemikiran Ibnu Sina tentang Pendidikan Anak\", Zuriah: Jurnal Pendidikan Anak Usia Dini (IAIN Curup)",
				url: "https://journal.iaincurup.ac.id/index.php/paud/article/view/1910"
			},
			{
				judul: "Saul McLeod, \"Piaget’s Theory and Stages of Cognitive Development\", Simply Psychology",
				url: "https://www.simplypsychology.org/piaget.html"
			},
			{
				judul: "Center on the Developing Child at Harvard University, \"Serve and Return\"",
				url: "https://developingchild.harvard.edu/key-concept/serve-and-return/"
			},
			{
				judul: "Center on the Developing Child at Harvard University, \"Toxic Stress\"",
				url: "https://developingchild.harvard.edu/key-concept/toxic-stress/"
			}
		],
		ringkasDaftar: [],
		status: 'terbit'
	},
	{
		id: "art-almanshur-1",
		slug: "hafal-al-quran-tanpa-menghafal-menanam-kalam-ilahi-dengan-cinta-sejak-dini",
		judul: "Hafal Al-Qur’an Tanpa Menghafal: Menanam Kalam Ilahi dengan Cinta Sejak Dini",
		kategori: "Pendidikan Al-Qur'an Usia Dini",
		tanggal: "2026-11-27",
		waktuBaca: "4 menit baca",
		penulis: "Rahman Fanani",
		gambarUrl: "https://rzwefjilxzsqlokkwiyt.supabase.co/storage/v1/object/public/branding/web_almanshur/artikel/1795776582098-hafal-al-quran-tanpa-menghafal-menanam-kalam-ilahi-dengan-cinta-sejak-dini.jpg",
		unggulan: false,
		ringkasan: "Dalam pandangan Islam, Al-Qur’an bukanlah sekadar rangkaian huruf yang dipaksa masuk ke dalam kepala, melainkan nur (cahaya) yang turun menyapa relung jiwa. Cahaya hanya akan betah menetap di tempat yang bersih, tenang, dan dipenuhi mahabbah—yakni rasa cinta yang tulus tanpa paksaan.",
		isi: ["Dalam pandangan Islam, Al-Qur’an bukanlah sekadar rangkaian huruf yang dipaksa masuk ke dalam kepala, melainkan nur (cahaya) yang turun menyapa relung jiwa. Cahaya hanya akan betah menetap di tempat yang bersih, tenang, dan dipenuhi mahabbah—yakni rasa cinta yang tulus tanpa paksaan."],
		isiHtml: "<p>Sering kali, sebagai orang tua, kita menyimpan harap yang begitu indah: ingin melihat buah hati tumbuh menjadi generasi yang dekat dan akrab dengan Al-Qur’an. Namun di saat yang sama, terselip pula rasa cemas di sudut hati. Bukankah menghafal Al-Qur’an itu berat? Jangan-jangan, anak justru merasa tertekan dan kehilangan keceriaan masa kecilnya?</p><p>Kecemasan itu sangat wajar. Banyak di antara kita membayangkan proses menghafal sebagai kegiatan duduk berjam-jam dengan dahi berkerut, memaksa pikiran mengingat deretan ayat demi ayat. Padahal, pernahkah Ayah dan Bunda memperhatikan betapa mudahnya anak usia tiga tahun menirukan syair atau lagu yang sering ia dengar, padahal tidak ada seorang pun yang menyuruhnya menghafal?</p><p>Dari fitrah anak yang indah inilah ruh besar metode Qiraati yang dirawat di Pondok Pesantren Mambaul Ulum berpijak: <strong>hafal Al-Qur’an tanpa menghafal</strong>.</p><p></p><img src=\"https://rzwefjilxzsqlokkwiyt.supabase.co/storage/v1/object/public/branding/web_almanshur/artikel/1795773535693-img9564.webp\" alt=\"IMG_9564.jpeg\" loading=\"lazy\" decoding=\"async\" /><h3>Teladan Para Sahabat dan Kebersihan Hati Anak</h3><p>Dalam pandangan Islam, Al-Qur’an bukanlah sekadar rangkaian huruf yang dipaksa masuk ke dalam kepala, melainkan <em>nur</em> (cahaya) yang turun menyapa relung jiwa. Cahaya hanya akan betah menetap di tempat yang bersih, tenang, dan dipenuhi <em>mahabbah</em>—yakni rasa cinta yang tulus tanpa paksaan.</p><p>Mari kita tengok kisah nyata seorang sahabiyah mulia, Ummu Hisyam binti Haritsah radhiyallahu ‘anha. Dalam riwayat Imam Muslim, beliau berkisah bahwa dirinya hafal Surah Qaf bukan karena duduk khusus memaksa diri menghafalnya.</p><p style=\"text-align: right;\">عَنْ أُمِّ هِشَامٍ بِنْتِ حَارِثَةَ بْنِ النُّعْمَانِ، قَالَتْ: «لَقَدْ كَانَ تَنُّورُنَا وَتَنُّورُ رَسُولِ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ وَاحِدًا، سَنَتَيْنِ أَوْ سَنَةً وَبَعْضَ سَنَةٍ، وَمَا أَخَذْتُ ﴿ق ۚ وَالْقُرْآنِ الْمَجِيدِ﴾ إِلَّا عَنْ لِسَانِ رَسُولِ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ، يَقْرَؤُهَا كُلَّ يَوْمِ جُمُعَةٍ عَلَى الْمِنْبَرِ، إِذَا خَطَبَ النَّاسَ.»</p><p style=\"text-align: left;\">Dari Ummu Hisyam binti Haritsah bin an-Nu’man <em>radhiyallahu ‘anha</em>, ia berkata: <em>\"Sungguh, tungku roti (tanur) kami dan tungku roti Rasulullah shallallahu ‘alaihi wa sallam adalah satu selama dua tahun, atau satu tahun lebih sedikit. Dan aku tidak mengambil (menghafal) Surah 'Qaf, wal-Qur’anil Majid' kecuali langsung dari lisan Rasulullah shallallahu ‘alaihi wa sallam; beliau membacanya setiap hari Jumat di atas mimbar ketika berkhutbah di hadapan manusia.\"</em></p><blockquote><p><em>(Catatan: Ungkapan \"tungku roti kami satu\" menggambarkan betapa dekatnya rumah keluarga Ummu Hisyam dengan rumah Rasulullah SAW dan Masjid Nabawi, sehingga beliau rutin menyimak khutbah Jumat Nabi).</em></p></blockquote><p>Sungguh meneduhkan teladan ini. Hanya dengan menyimak secara rutin dengan hati yang rindu dan penuh adab, ayat-ayat mulia itu mengendap dengan sendirinya di dasar ingatan.</p><p>Imam Al-Ghazali dalam nasihat pendidikannya juga mengumpamakan hati anak kecil laksana permata murni yang masih polos, bersih dari segala goresan. Apa pun kebaikan yang dibiasakan dengan lembut sejak usia belia, akan terukir indah dan membekas kuat hingga ia dewasa.</p><p></p><img src=\"https://rzwefjilxzsqlokkwiyt.supabase.co/storage/v1/object/public/branding/web_almanshur/artikel/1795773554859-img9565.webp\" alt=\"IMG_9565.jpeg\" loading=\"lazy\" decoding=\"async\" /><h3>Kacamata Sains: Mengapa Otak Anak Menyerap Tanpa Beban?</h3><p>Apa yang telah dijalani para sahabat ribuan tahun silam itu, hari ini justru dibenarkan oleh ilmu sains modern.</p><p>Para ahli perkembangan otak menjelaskan bahwa sejak usia dini—termasuk mulai usia 3 tahun—otak anak berada pada masa pertumbuhan paling subur. Ibarat spons bersih yang diletakkan di atas air jernih, otak mereka menyerap bunyi, irama, dan bacaan di sekitarnya secara alami tanpa harus diperas atau dipaksa.</p><p>Ketika seorang anak membaca Al-Qur’an dengan makhraj yang tepat, tartil, dan berulang-ulang setiap hari di bawah bimbingan guru, otaknya diam-diam sedang membangun \"jalan setapak\" ingatan. Bayangkan kita berjalan melewati jalur taman yang sama setiap pagi. Lama-kelamaan, tanpa perlu melihat peta atau berpikir keras, kaki kita tahu persis ke mana harus melangkah.</p><p>Begitu pula cara kerja ingatan anak dalam metode Qiraati. Pengulangan bacaan yang tenang, teratur, dan sesuai kaidah tajwid memindahkan ayat-ayat Al-Qur’an langsung ke ruang ingatan jangka panjang—tanpa beban, namun melekat sangat kokoh.</p><p></p><img src=\"https://rzwefjilxzsqlokkwiyt.supabase.co/storage/v1/object/public/branding/web_almanshur/artikel/1795773583520-img9566.webp\" alt=\"IMG_9566.jpeg\" loading=\"lazy\" decoding=\"async\" /><h3>Psikologi Anak: Ketika Rasa Aman Menumbuhkan Cinta</h3><p>Dari sisi psikologi anak, memaksa buah hati menghafal dengan target yang kaku justru sering menjadi bumerang. Saat anak merasa takut salah atau terbebani tuntutan, jiwanya mengalami tekanan yang justru menutup pintu gerbang ingatannya. Yang lebih patut kita khawatirkan bukanlah ayat yang lambat dihafal, melainkan hilangnya rasa senang anak terhadap Al-Qur’an.</p><p>Sebaliknya, ketika Al-Qur’an hadir dalam suasana hangat, ditemani senyum guru yang sabar, dan menjadi kebiasaan harian yang menyenangkan, jiwa anak merasa aman. Dalam khazanah tasawwuf, kelapangan dan ketenangan batin inilah yang menjadi kunci turunnya keberkahan ilmu.</p><p>Di Pondok Pesantren Mambaul Ulum, semangat inilah yang dirajut secara bertahap dan berkesinambungan melalui lima pilar program Qiraati—mulai dari TPQ Pagi, Pra PTPT, PTPT, PPPH, hingga PKBM/Sekolah. Anak tidak diburu-buru mengejar angka hafalan, melainkan diajak akrab, fasih membaca, dan mencintai Al-Qur’an setiap hari. Kelak, tanpa terasa, ayat demi ayat telah menetap indah di dada mereka.</p><p>Ayah dan Bunda yang dirahmati Allah, mendidik anak bersama Al-Qur’an sejatinya seperti merawat tunas pohon di halaman rumah. Kita tidak bisa menarik batangnya agar cepat tinggi; jika dipaksa, tunas itu justru akan patah. Tugas kita hanyalah menyiramnya dengan telaten, memberinya cahaya kasih sayang, serta menjaga tanahnya tetap subur dengan doa dan keteladanan.</p><p></p><p>Bila Al-Qur’an sudah tumbuh menjadi sahabat terbaik di masa kecilnya, insyaAllah kelak ia tidak hanya tumbuh sebagai santri yang unggul secara intelektual, tetapi juga lembut hatinya, kokoh spiritualnya, dan setiap langkah hidupnya senantiasa diterangi kalam Ilahi.</p><p>(Gresik, 27 Nopember 2026)</p>",
		referensi: [
			{
				judul: "Imam Muslim bin al-Hajjaj, Shahih Muslim, Kitab al-Jumu’ah (Kitab 7), Bab Takhfif ash-Shalah wal-Khutbah, hadits no. 873a",
				url: "https://sunnah.com/muslim:873a?hl=id-ID"
			},
			{
				judul: "Imam Abu Hamid al-Ghazali, Ihya’ ‘Ulumuddin, Kitab Riyadhatin Nafs wa Tahdzibil Akhlaq, Bab Bayan ath-Thariq fi Riyadhatish Shibyan",
				url: "https://www.islamweb.net/ar/library/content/411/6175/%D8%A8%D9%8A%D8%A7%D9%86-%D8%A7%D9%84%D8%B7%D8%B1%D9%8A%D9%82-%D9%81%D9%8A-%D8%B1%D9%8A%D8%A7%D8%B6%D8%A9-%D8%A7%D9%84%D8%B5%D8%A8%D9%8A%D8%A7%D9%86-%D9%81%D9%8A-%D8%A3%D9%88%D9%84-%D8%A7%D9%84%D9%86%D8%B4%D9%88-%D9%88%D9%88%D8%AC%D9%87-%D8%AA%D8%A3%D8%AF%D9%8A%D8%A8%D9%87%D9%85-%D9%88%D8%AA%D8%AD%D8%B3%D9%8A%D9%86-%D8%A3%D8%AE%D9%84%D8%A7%D9%82%D9%87%D9%85?hl=id-ID"
			},
			{
				judul: "Perkembangan Jaringan Otak Anak Usia Dini (Brain Architecture): Center on the Developing Child at Harvard University, Brain Architecture",
				url: "https://developingchild.harvard.edu/key-concept/brain-architecture/?hl=id-ID"
			},
			{
				judul: "Penyerapan Bunyi dan Bahasa pada Otak Anak Usia Dini: Patricia K. Kuhl (2010), \"Brain Mechanisms in Early Language Acquisition\", Neuron, 67(5), 713–727",
				url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC2947444/?hl=id-ID"
			},
			{
				judul: "Pengaruh Tekanan/Stres terhadap Otak dan Belajar Anak (Toxic Stress): Center on the Developing Child at Harvard University, Toxic Stress",
				url: "https://developingchild.harvard.edu/key-concept/toxic-stress/?hl=id-ID"
			},
			{
				judul: "Peran Interaksi Hangat Guru & Orang Tua (Serve and Return): Center on the Developing Child at Harvard University, Serve and Return",
				url: "https://developingchild.harvard.edu/key-concept/serve-and-return/?hl=id-ID"
			},
			{
				judul: "Hambatan Kecemasan dalam Belajar Bahasa/Bacaan (Affective Filter Hypothesis): Stephen D. Krashen (1982), Principles and Practice in Second Language Acquisition (Pergamon Press)",
				url: "http://www.sdkrashen.com/content/articles/krashen_sla.pdf?hl=id-ID"
			},
			{
				judul: "Rasa Aman Emosional pada Anak (Attachment Theory — John Bowlby): Encyclopædia Britannica, Attachment Theory",
				url: "https://www.britannica.com/science/attachment-theory?hl=id-ID"
			},
			{
				judul: "Sejarah, Tujuan, dan Prinsip Dasar Metode Qiraati (KH. Dachlan Salim Zarkasyi): Tinjauan literatur Metode Qiraati, Repository UNISNU Jepara",
				url: "https://eprints.unisnu.ac.id/id/eprint/2171/3/141310003166_BAB%20II.pdf?hl=id-ID"
			}
		],
		ringkasDaftar: [],
		status: 'terbit'
	},
	{
		id: 'art-2',
		slug: 'mengenal-lima-pilar-qiraati-dan-kaderisasi-lpd',
		judul: 'Mengenal Lima Pilar Program Qiraati dan Peran LPD bagi Calon Guru',
		kategori: 'Panduan',
		tanggal: '2026-12-14',
		waktuBaca: '4 menit baca',
		penulis: 'Amanah Cabang Qiraati Sidoarjo',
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
		id: 'art-3',
		slug: 'panduan-aplikasi-guru-dan-kalender-cabang',
		judul: 'Panduan Memasang Aplikasi i-Qiraati dan Menyimpan Jadwal ke Ponsel',
		kategori: 'Panduan',
		tanggal: '2026-12-08',
		waktuBaca: '3 menit baca',
		penulis: 'Amanah Cabang Qiraati Sidoarjo',
		ringkasan:
			'Cara singkat memasang aplikasi i-Qiraati di ponsel Android atau iPhone tanpa akun serta membagikan jadwal MMQ, Imtas, dan khataman ke grup lembaga.',
		isi: [
			"Agar mudah dijangkau saat mengajar maupun menghadiri MMQ, Al-Qur'an Waqaf Ibtida' 15 baris 604 halaman dan kalender Hijriah lengkap tersedia di aplikasi i-Qiraati Cabang Sidoarjo tanpa perlu mendaftar akun atau memasukkan kata sandi.",
			'Untuk memasangnya di ponsel Android, ketuk tombol Buka Aplikasi di bagian bawah beranda atau kaki situs saat memakai Chrome lalu pilih Pasang ke layar utama. Di iPhone, buka situs ini lewat Safari, ketuk Bagikan, lalu pilih Tambahkan ke Layar Utama.',
			'Untuk membagikan jadwal MMQ, Tashih, Imtas, atau khataman Korcam ke grup WhatsApp lembaga, buka menu Kalender, ketuk Rincian pada kegiatan yang dimaksud, lalu pilih Salin rincian atau Simpan ke kalender HP agar pengingat muncul otomatis.'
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
