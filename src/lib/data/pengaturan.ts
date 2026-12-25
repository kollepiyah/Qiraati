// Satu sumber struktur pengaturan Web Publik Qiraati Cabang Sidoarjo.
// Semua teks, foto hero, tautan, dan sakelar bagian di web publik dibaca dari sini
// agar Amanah Cabang dapat menyunting seluruh isi situs dari /admin tanpa mengubah kode.

export interface IdentitasSitus {
	nama_situs: string;
	nama_navbar: string;
	sub_navbar: string;
	cabang: string;
	tagline: string;
	deskripsi_seo: string;
	domain: string;
	logo_url: string;
	alamat: string;
	jam_layanan: string;
	telepon: string;
	whatsapp: string;
	email: string;
	instagram: string;
	youtube: string;
	tiktok: string;
	maps_link: string;
	maps_embed_url: string;
	url_playstore: string;
	label_buka_aplikasi: string;
}

export interface MenuNavigasi {
	id: string;
	label: string;
	href: string;
	aktif: boolean;
}

export interface LayananCabang {
	nomor: string;
	judul: string;
	deskripsi: string;
}

export interface PengurusItem {
	jabatan: string;
	nama: string;
	tugas: string;
}

export interface PilarQiraati {
	nomor: string;
	singkatan: string;
	nama: string;
	tahap: string;
	sasaran: string;
	ringkasan: string;
	uraian: string;
}

export interface InfoLpd {
	label: string;
	judul: string;
	ringkasan: string;
	poin: string[];
}

export interface KorcamItem {
	kode: string;
	nama: string;
}

export interface FaqItem {
	tanya: string;
	jawab: string;
}

export interface PengaturanHero {
	eyebrow: string;
	judul: string;
	judul_sorotan: string;
	subjudul: string;
	// Slot foto latar & foto Kiai di sisi kanan hero (dipasang lewat /admin setelah foto dikirim)
	bg_hero_url: string;
	foto_hero_url: string;
	foto_hero_alt: string;
	foto_hero_nama: string;
	foto_hero_keterangan: string;
	foto_hero_blender: boolean;
	teks_tombol_utama: string;
	teks_tombol_sekunder: string;
	kartu_aplikasi_judul: string;
	kartu_aplikasi_deskripsi: string;
	kartu_aplikasi_tombol: string;
}

export interface PengaturanProfil {
	eyebrow: string;
	judul_halaman: string;
	judul: string;
	judul_sorotan: string;
	kode_cabang: string;
	wilayah_kerja: string;
	ringkasan: string;
	judul_tentang: string;
	uraian_lengkap: string[];
	label_visi: string;
	visi: string;
	label_misi: string;
	misi: string[];
	judul_keterangan: string;
	sejarah_label: string;
	sejarah_judul: string;
	sejarah_singkat: string[];
	sejarah_catatan: string;
	pilar_label: string;
	pilar_judul: string;
	pilar_subjudul: string;
	pilar: PilarQiraati[];
	lpd: InfoLpd;
	amanah_judul: string;
	amanah_subjudul: string;
	korcam_judul: string;
	korcam_subjudul: string;
	korcam: KorcamItem[];
	fokus_label: string;
	fokus_isi: string;
	layanan: LayananCabang[];
	pengurus: PengurusItem[];
	kontak_judul: string;
	sambutan_label: string;
	sambutan_judul: string;
	sambutan_sorotan: string;
	sambutan_isi: string;
	sambutan_nama: string;
	sambutan_jabatan: string;
	sambutan_foto_url: string;
}

export interface TeksBagianWeb {
	hero_tautan_pilar: string;
	hero_kalender_label: string;
	hero_kegiatan_label: string;
	label_rincian: string;
	profil_tombol_utama: string;
	pilar_beranda_label: string;
	pilar_beranda_judul: string;
	pilar_beranda_sorotan: string;
	pilar_beranda_tautan: string;
	pilar_lpd_awalan: string;
	pilar_lpd_tautan: string;
	sambutan_tautan: string;
	kabar_label: string;
	kabar_judul: string;
	kabar_sorotan: string;
	kabar_subjudul: string;
	tab_agenda_label: string;
	tab_dokumentasi_label: string;
	tautan_kalender_lengkap: string;
	tautan_semua_album: string;
	label_libur_terdekat: string;
	artikel_label: string;
	artikel_judul: string;
	artikel_sorotan: string;
	artikel_subjudul: string;
	tautan_semua_artikel: string;
	label_kartu_artikel: string;
	label_baca_artikel: string;
	faq_label: string;
	faq_judul: string;
	faq_sorotan: string;
	footer_kolom_layanan: string;
	footer_kolom_tautan: string;
	footer_kolom_kontak: string;
	footer_tautan_jadwal: string;
	footer_tombol_maps: string;
	footer_kredit_label: string;
}

export interface InfoAplikasiGuru {
	label: string;
	label_modal: string;
	judul: string;
	judul_sorotan: string;
	judul_modal: string;
	deskripsi: string;
	deskripsi_modal: string;
	manfaat: string[];
	langkah_android: string[];
	langkah_iphone: string[];
	catatan_bawah: string;
	status_playstore: string;
}

export interface BagianKebijakanPrivasi {
	judul: string;
	isi: string;
}

export interface HalamanLainWeb {
	kalender: {
		label: string;
		judul: string;
		subjudul: string;
		kartu_aplikasi_judul: string;
		kartu_aplikasi_isi: string;
	};
	dokumentasi: {
		label: string;
		judul: string;
		subjudul: string;
	};
	artikel: {
		label: string;
		judul: string;
		subjudul: string;
	};
	kebijakan_privasi: {
		judul: string;
		subjudul: string;
		bagian: BagianKebijakanPrivasi[];
	};
}

export interface BagianAktifWeb {
	kartu_hari_ini: boolean;
	pita_berjalan: boolean;
	profil: boolean;
	sambutan: boolean;
	agenda_dokumentasi: boolean;
	artikel: boolean;
	faq: boolean;
	ajakan_aplikasi: boolean;
	lencana_pengunjung: boolean;
}

export interface PengaturanWeb {
	versi: string;
	diperbarui_pada: string;
	koreksi_hijriah: number;
	identitas: IdentitasSitus;
	navigasi: MenuNavigasi[];
	hero: PengaturanHero;
	pita_berjalan: string[];
	profil: PengaturanProfil;
	teks_bagian: TeksBagianWeb;
	halaman_lain: HalamanLainWeb;
	aplikasi: InfoAplikasiGuru;
	faq: FaqItem[];
	bagian_aktif: BagianAktifWeb;
}

export const PENGATURAN_BAWAAN: PengaturanWeb = {
	versi: '8',
	diperbarui_pada: '2026-12-25T00:00:00Z',
	koreksi_hijriah: 0,
	identitas: {
		nama_situs: 'iQiraati - Informasi Qiraati Cabang Sidoarjo',
		nama_navbar: 'iQiraati',
		sub_navbar: 'Cabang Sidoarjo',
		cabang: 'Cabang Sidoarjo',
		tagline: "Pusat informasi Pendidikan Al-Qur'an Metode Qiraati Cabang Sidoarjo.",
		deskripsi_seo:
			"Situs resmi Koordinator Pendidikan Al-Qur'an Metode Qiraati Cabang Sidoarjo. Profil lima pilar Qiraati, jadwal MMQ, Imtas, tashih calon guru, dokumentasi, kajian, dan aplikasi iQiraati.",
		domain: '',
		logo_url: '/img/logo-sm.png',
		alamat: 'Sekretariat Qiraati Cabang Sidoarjo',
		jam_layanan: 'Senin sampai Sabtu, 08.00-15.00 WIB',
		telepon: '',
		whatsapp: '',
		email: '',
		instagram: '',
		youtube: '',
		tiktok: '',
		maps_link: '',
		maps_embed_url: '',
		url_playstore: '',
		label_buka_aplikasi: 'Buka Aplikasi'
	},
	navigasi: [
		{ id: 'beranda', label: 'Beranda', href: '/', aktif: true },
		{ id: 'profil', label: 'Profil', href: '/profil', aktif: true },
		{ id: 'kalender', label: 'Kalender', href: '/kalender', aktif: true },
		{ id: 'dokumentasi', label: 'Dokumentasi', href: '/dokumentasi', aktif: true },
		{ id: 'artikel', label: 'Artikel', href: '/artikel', aktif: true }
	],
	hero: {
		eyebrow: 'Qiraati 5 Jilid Cabang Sidoarjo',
		judul: 'Anak bisa karena terbiasa,',
		judul_sorotan: "hafal Al-Qur'an tanpa menghafal",
		subjudul:
			"Dalam pandangan Islam, Al-Qur'an bukanlah sekadar rangkaian huruf yang dipaksa masuk ke dalam kepala, melainkan nur (cahaya) yang turun menyapa relung jiwa. Cahaya hanya akan betah menetap di tempat yang bersih, tenang, dan dipenuhi mahabbah, yakni rasa cinta yang tulus tanpa paksaan.",
		bg_hero_url: '/img/bg-hero-qiraati.webp',
		foto_hero_url: '/img/foto-kiai-hero.webp',
		foto_hero_alt: 'Foto KH. Dachlan Salim Zarkasyi dan Ust. H. Bunyamin Dachlan',
		foto_hero_nama: 'KH. Dachlan Salim Zarkasyi & Ust. H. Bunyamin Dachlan',
		foto_hero_keterangan: 'Penyusun & Koordinator Pusat Metode Qiraati',
		foto_hero_blender: true,
		teks_tombol_utama: 'Buka Aplikasi',
		teks_tombol_sekunder: 'Lihat Kalender Kegiatan',
		kartu_aplikasi_judul: 'iQiraati Cabang Sidoarjo',
		kartu_aplikasi_deskripsi: "Mushaf 15 baris, Al-Qur'an Waqaf Ibtida', dan kalender Hijriah di HP",
		kartu_aplikasi_tombol: 'Pasang di HP'
	},
	pita_berjalan: [
		'TPQ Pagi',
		'Pra PTPT',
		'PTPT',
		'PPPH',
		'PKBM',
		'LPD',
		"MMQ (Majelis Mu'allimil Qur'an)",
		'Imtas Cabang'
	],
	profil: {
		eyebrow: 'Profil',
		judul_halaman: 'Qiraati Cabang Sidoarjo',
		judul: 'Menjaga amanah guru,',
		judul_sorotan: 'berkhidmah tanpa ragu',
		kode_cabang: '01.04',
		wilayah_kerja: 'Kabupaten Sidoarjo',
		ringkasan:
			"Koordinator Pendidikan Al-Qur'an Metode Qiraati Cabang Sidoarjo mendampingi lembaga serta guru bersyahadah di seluruh Kabupaten Sidoarjo melalui pembinaan rutin MMQ, kaderisasi guru LPD, pelaksanaan Imtas, dan pengawalan lima pilar program Qiraati.",
		judul_tentang: 'Tentang cabang',
		uraian_lengkap: [
			"Koordinator Pendidikan Al-Qur'an Metode Qiraati Cabang Sidoarjo (kode induk 01.04) bertugas membina dan melayani lembaga Qiraati di wilayah Kabupaten Sidoarjo di bawah bimbingan Koordinator Pusat Semarang (Ust. H. Bunyamin Dachlan). Garis pembinaan ini mengalir tertib mulai dari Koordinator Pusat, empat Amanah Koordinator Cabang, 15 Koordinator Kecamatan (Korcam), kepala lembaga, hingga guru bersyahadah.",
			"Seluruh pembinaan cabang berorientasi pada keseragaman mutu bacaan, adab mengajar, serta kesinambungan lima pilar program Qiraati dari TPQ Pagi hingga PPPH dan PKBM yang ditopang oleh kaderisasi guru melalui LPD. Situs ini hadir sebagai rujukan jadwal, dokumentasi, dan kajian, sedangkan mushaf 15 baris Al-Qur'an Waqaf Ibtida' tersedia khusus pada aplikasi guru."
		],
		label_visi: 'Visi Qiraati',
		visi: "Hafal Al-Qur'an di usia dini (di bawah usia 9 tahun) melalui pembiasaan membaca yang tartil, ceria, dan bersanad.",
		label_misi: 'Misi Utama',
		misi: [
			"Menyelenggarakan TPQ Pagi untuk mencetak santri mampu membaca Al-Qur'an secara tartil sesuai kaidah tajwid.",
			'Menyelenggarakan Pra PTPT sebagai tahap pembiasaan tadarrus terarah didampingi program Pondok Laju.',
			"Menyelenggarakan PTPT untuk mewujudkan santri hafal Al-Qur'an 30 juz di usia di bawah 9 tahun.",
			'Menyelenggarakan PPPH sebagai pendalaman hadits serta PKBM sebagai pendidikan umum pendamping bagi santri Qiraati.',
			"Menyelenggarakan LPD (Lembaga Pembinaan Dewasa) untuk mencetak serta menjaga mutu guru Al-Qur'an bersyahadah."
		],
		judul_keterangan: 'Keterangan singkat',
		sejarah_label: 'Sejarah & Sanad Keilmuan',
		sejarah_judul: 'Perjalanan Metode Qiraati hingga Cabang Sidoarjo',
		sejarah_singkat: [
			"Metode Qiraati dirintis oleh KH. Dachlan Salim Zarkasyi di Semarang mulai tahun 1963 dengan pendekatan membaca huruf berharakat secara langsung tanpa mengeja. Dari proses pengamatan dan uji coba berulang, tersusunlah buku 10 jilid pada tahun 1968 yang dinamai Qiraati (artinya bacaanku) atas usulan Ust. Achmad Djunaidi dan Ust. Syukri Taufiq, lalu ditashih serta direstui ulama ahli Al-Qur'an KH. Muhammad Arwani Amin al-Hafizh (Kudus).",
			"Pada 1 Juli 1986, KH. Dachlan Salim Zarkasyi mendirikan TK Al-Qur'an Raudlatul Mujawwidin di Semarang sebagai pelopor pendidikan Al-Qur'an anak usia 4 sampai 6 tahun tanpa mondok. Inovasi itu disusul penyusunan buku Pra TK (1991) dan PGPQ bagi calon guru (1992). Sepeninggal beliau pada 20 Januari 2001, amanah Koordinator Pusat dilanjutkan putra kedelapan beliau, Ust. H. Bunyamin Dachlan.",
			"Berpijak pada hasil Silanas VI Samarinda (2011), Silanas VII Cirebon (2014), dan Silawil X Jawa Tengah dan Jawa Timur (2021), Qiraati menggulirkan percepatan menuju visi hafal Al-Qur'an di usia dini, termasuk penyederhanaan buku menjadi Qiraati 5 Jilid (2022) dan penguatan lima pilar program. Di Sidoarjo, Koordinator Cabang Sidoarjo membina 15 Koordinator Kecamatan."
		],
		sejarah_catatan: '',
		pilar_label: 'Alur Pendidikan Berjenjang',
		pilar_judul: 'Lima Pilar Program Qiraati',
		pilar_subjudul:
			'Kelima pilar ini saling menyambung sejak usia dini hingga jenjang hadits dan pendidikan kesetaraan agar bacaan serta hafalan santri terjaga utuh.',
		pilar: [
			{
				nomor: '01',
				singkatan: 'TPQ',
				nama: 'TPQ Pagi',
				tahap: 'Pilar 1',
				sasaran: 'Usia mulai 3 tahun',
				ringkasan:
					"Pengenalan bacaan Al-Qur'an sejak usia dini tanpa mengeja memakai Qiraati 5 Jilid hingga khatam bin-nazhar dan lulus Imtas.",
				uraian:
					"Tahap awal membaca Al-Qur'an metode Qiraati 5 Jilid (bersama TPQ Sore/Reguler) tanpa mengeja melalui alat peraga, talqin, dan sima'i dalam suasana ceria. Santri dibimbing melafalkan makhraj dan tajwid dengan benar sejak langkah pertama, dilengkapi pelajaran Ghorib, Tajwid, serta baca-tulis-hitung dasar hingga khatam bin-nazhar tartil dan lulus Imtas (Imtihan Akhir Santri)."
			},
			{
				nomor: '02',
				singkatan: 'PRA',
				nama: 'Pra PTPT',
				tahap: 'Pilar 2',
				sasaran: '',
				ringkasan:
					'Pembiasaan tadarrus bin-nazhar 5 level (setengah hingga 3 juz sekali duduk) agar bacaan matang sebelum tahap hafalan.',
				uraian:
					'Tahap pra-tahfizh sebagai jembatan pasca khatam TPQ lewat pembiasaan tadarrus bin-nazhar sekali duduk berjenjang 5 level: setengah juz, 1 juz, 1 setengah juz, 2 juz, hingga 3 juz. Dalam standar Silawil X, santri menuntaskan 60 kali khataman dalam masa sekitar 1,5 tahun agar kelancaran bacaan matang dan ayat mulai mengendap alami.'
			},
			{
				nomor: '03',
				singkatan: 'PTPT',
				nama: 'PTPT (Pasca TPQ Program Tahfizh)',
				tahap: 'Pilar 3',
				sasaran: '',
				ringkasan:
					"Program tahfizh Al-Qur'an 30 juz bil-ghaib pola lajo (tanpa harus mondok), terbagi 6 kelas bertingkat dengan evaluasi ketat.",
				uraian:
					"Program menghafal Al-Qur'an 30 juz bil-ghaib dengan pola lajo (pulang-pergi tanpa harus mondok), terbagi dalam 6 kelas bertingkat: Kelas 1 (Juz 1 sampai 5) hingga Kelas 6 (Juz 1 sampai 30) dengan target tuntas sekitar 3 tahun di bawah usia 9 tahun. Evaluasi berjalan bertahap melalui setoran atau talaqqi, istimrar, tes kenaikan juz, tes kenaikan kelas, seremonial kenaikan kelas, hingga imtihan terbuka pada haflah khataman."
			},
			{
				nomor: '04',
				singkatan: 'PPPH',
				nama: 'PPPH (Pasca PTPT Program Hadits)',
				tahap: 'Pilar 4',
				sasaran: '',
				ringkasan:
					"Pendalaman hafalan matan hadits, pemahaman keislaman, serta perawatan tartil dan hafalan Al-Qur'an pasca PTPT.",
				uraian:
					"Jenjang lanjutan pasca PTPT untuk memperdalam hafalan matan hadits, penguatan pemahaman ilmu keislaman, serta menjaga kelestarian hafalan dan tartil Al-Qur'an secara istiqamah bersama pembinaan guru."
			},
			{
				nomor: '05',
				singkatan: 'PKBM',
				nama: 'PKBM (Pusat Kegiatan Belajar Masyarakat)',
				tahap: 'Pilar 5',
				sasaran: 'Usia sekolah formal (Paket A, B, C)',
				ringkasan:
					'Pendidikan umum pendamping dan kesetaraan agar santri meraih ijazah formal tanpa memecah fokus pada Al-Qur\'an.',
				uraian:
					"Pendidikan umum pendamping dan kesetaraan (PKBM atau SKB) yang diselaraskan dengan jadwal ngaji agar santri Pra PTPT, PTPT, dan PPPH tetap memperoleh pendidikan formal dan ijazah resmi tanpa mengganggu waktu serta kekhusyukan interaksi harian bersama Al-Qur'an."
			}
		],
		lpd: {
			label: 'Penopang seluruh program lima pilar',
			judul: 'LPD (Lembaga Pembinaan Dewasa)',
			ringkasan:
				'Seluruh guru yang mengajar di lima pilar Qiraati wajib bersyahadah. LPD menjadi wadah pembinaan bacaan, ghorib, tajwid, dan metodologi bagi calon guru Qiraati sebelum mengikuti Pra Tashih Kecamatan dan Tashih Cabang.',
			poin: [
				'Membina calon guru dalam kefasihan bacaan, pemahaman ghorib, tajwid praktis, dan adab pengajar Qiraati.',
				'Menjadi jalur resmi menuju Pra Tashih Koordinator Kecamatan, Tashih Cabang, serta pendalaman metodologi sebelum menerima Syahadah Qiraati.',
				'Terhubung dengan pembinaan berkelanjutan guru bersyahadah melalui MMQ (Majelis Mu\'allimil Qur\'an) agar keseragaman mutu tetap terjaga.'
			]
		},
		amanah_judul: 'Empat Amanah Koordinator Cabang Sidoarjo',
		amanah_subjudul:
			'Dalam struktur organisasi Qiraati, susunan tingkat cabang tidak memakai istilah ketua maupun bendahara, melainkan empat amanah pembinaan yang saling melengkapi.',
		korcam_judul: 'Koordinator Kecamatan (Korcam) Cabang Sidoarjo',
		korcam_subjudul:
			'Pembinaan lembaga se-Kabupaten Sidoarjo dijalankan melalui 15 Koordinator Kecamatan. Sebagian kecamatan yang berdekatan bergabung dalam satu wilayah pembinaan.',
		korcam: [
			{ kode: '01.04.01', nama: 'Waru' },
			{ kode: '01.04.02', nama: 'Gedangan' },
			{ kode: '01.04.03', nama: 'Buduran' },
			{ kode: '01.04.04', nama: 'Sidoarjo' },
			{ kode: '01.04.05', nama: 'Candi' },
			{ kode: '01.04.06', nama: 'Taman' },
			{ kode: '01.04.07', nama: 'Sukodono' },
			{ kode: '01.04.08', nama: 'Krian & Balongbendo' },
			{ kode: '01.04.09', nama: 'Prambon' },
			{ kode: '01.04.10', nama: 'Tulangan' },
			{ kode: '01.04.11', nama: 'Wonoayu' },
			{ kode: '01.04.12', nama: 'Krembung & Porong' },
			{ kode: '01.04.13', nama: 'Tanggulangin & Jabon' },
			{ kode: '01.04.14', nama: 'Sedati' },
			{ kode: '01.04.15', nama: 'Tarik' }
		],
		fokus_label: '',
		fokus_isi: '',
		layanan: [
			{
				nomor: '01',
				judul: 'MMQ & Pembinaan Guru',
				deskripsi:
					"Pertemuan rutin Majelis Mu'allimil Qur'an dan supervisi lembaga guna menjaga keseragaman bacaan serta metodologi mengajar."
			},
			{
				nomor: '02',
				judul: 'LPD & Imtas Calon Guru',
				deskripsi:
					'Kaderisasi calon guru melalui LPD, Pra Tashih Kecamatan, Tashih Cabang, hingga penerbitan Syahadah Qiraati.'
			},
			{
				nomor: '03',
				judul: 'Imtas',
				deskripsi:
					'Pelaksanaan Imtihan Akhir Santri periode Muharram dan Rajab serta pengawalan mutu Pra PTPT dan PTPT pola lajo.'
			},
			{
				nomor: '04',
				judul: "Muthola'ah Waqaf Ibtida' & Pelayanan Buku",
				deskripsi:
					"Penyelarasan Al-Qur'an Waqaf Ibtida' pada aplikasi guru serta pelayanan distribusi buku Qiraati resmi."
			}
		],
		kontak_judul: 'Kontak sekretariat',
		pengurus: [
			{
				jabatan: 'Amanah Tashih',
				nama: 'Ustadzah Hj. Siti Rufaidah',
				tugas:
					'Menjaga standar bacaan guru Qiraati, pentashihan calon guru, penunjukan kepala lembaga TPQ dan PTPT, pelaksanaan MMQ, Imtas, serta supervisi bacaan dan program tahfizh PTPT.'
			},
			{
				jabatan: 'Amanah Buku',
				nama: 'Ustadzah Hj. Hanif Mufidah',
				tugas:
					'Mengelola pelayanan dan distribusi buku Qiraati, menyampaikan visi, misi, serta sejarah Qiraati, dan melaksanakan supervisi perihal buku serta bacaan santri di lembaga.'
			},
			{
				jabatan: 'Amanah Metodologi',
				nama: "Ustadzah Hj. Mas'adah",
				tugas:
					'Menyampaikan metodologi pengajaran, membina kedisiplinan waktu dan ketepatan kenaikan jilid atau kelas, serta mengawasi jalannya pembelajaran di lembaga.'
			},
			{
				jabatan: 'Amanah Sekretaris',
				nama: 'Ustadz Anas Bachtiar',
				tugas:
					'Mengelola administrasi dan dokumentasi pentashihan, metodologi, serta buku, menyusun program kerja tahunan, surat-menyurat, syahadah, ijazah, dan pembinaan administrasi lembaga.'
			}
		],
		sambutan_label: 'Koordinator Cabang Qiraati Sidoarjo',
		sambutan_judul: 'Menjaga amanah guru,',
		sambutan_sorotan: 'berkhidmah tanpa ragu',
		sambutan_isi:
			"Assalamu'alaikum warahmatullahi wabarakatuh. Di Qiraati, hubungan yang kita rawat adalah hubungan guru dan santri: menjaga kehormatan Al-Qur'an lewat bacaan yang benar, menjalankan amanah dengan penuh syukur, dan membimbing anak-anak dengan sabar serta prasangka baik. Semoga informasi kegiatan, kajian, dan mushaf pendamping ini membantu seluruh lembaga di Sidoarjo menjaga kesinambungan pembinaan.",
		sambutan_nama: 'Koordinator Cabang Qiraati Sidoarjo',
		sambutan_jabatan: '',
		sambutan_foto_url: ''
	},
	teks_bagian: {
		hero_tautan_pilar: 'Lima Pilar Qiraati',
		hero_kalender_label: 'Kalender Qiraati Cabang Sidoarjo',
		hero_kegiatan_label: 'Kegiatan terdekat',
		label_rincian: 'Rincian',
		profil_tombol_utama: 'Profil & Empat Amanah',
		pilar_beranda_label: 'Tentang Qiraati',
		pilar_beranda_judul: 'Lima Pilar Program',
		pilar_beranda_sorotan: 'Qiraati',
		pilar_beranda_tautan: 'Lihat uraian lengkap di Profil',
		pilar_lpd_awalan: 'Ditopang',
		pilar_lpd_tautan: 'Tentang LPD',
		sambutan_tautan: 'Baca profil lengkap cabang',
		kabar_label: 'Informasi',
		kabar_judul: 'Agenda &',
		kabar_sorotan: 'Dokumentasi',
		kabar_subjudul:
			'Jadwal agenda umum cabang, agenda Korcam seperti khataman dan MMQ, beserta dokumentasi kegiatan yang telah terlaksana.',
		tab_agenda_label: 'Agenda',
		tab_dokumentasi_label: 'Dokumentasi',
		tautan_kalender_lengkap: 'Kalender',
		tautan_semua_album: 'Semua album',
		label_libur_terdekat: '',
		artikel_label: 'Literasi',
		artikel_judul: 'Artikel &',
		artikel_sorotan: 'Kajian Qiraati',
		artikel_subjudul:
			"Tulisan seputar ruh pendidikan Al-Qur'an Metode Qiraati, lima pilar program, dan panduan praktis bagi guru.",
		tautan_semua_artikel: 'Semua artikel',
		label_kartu_artikel: 'Panduan cabang',
		label_baca_artikel: 'Baca panduan',
		faq_label: 'Pertanyaan Umum',
		faq_judul: 'Seputar Qiraati',
		faq_sorotan: 'dan aplikasi iQiraati',
		footer_kolom_layanan: 'Amanah & Layanan Cabang',
		footer_kolom_tautan: 'Tautan Cepat',
		footer_kolom_kontak: 'Kontak Resmi',
		footer_tautan_jadwal: 'Lihat jadwal lengkap',
		footer_tombol_maps: 'Lihat di Google Maps',
		footer_kredit_label: 'Dikembangkan bersama'
	},
	halaman_lain: {
		kalender: {
			label: 'Agenda Resmi Cabang & Korcam',
			judul: 'Kalender kegiatan',
			subjudul:
				'Daftar agenda umum cabang dan agenda Korcam (seperti khataman, MMQ, dan pembinaan) per bulan. Kegiatan beberapa hari ditandai garis bertitik dari tanggal mulai hingga selesai.',
			kartu_aplikasi_judul: 'Kalender lengkap ada di aplikasi iQiraati',
			kartu_aplikasi_isi:
				'Tampilan kalender bulanan lengkap dengan tanggal Hijriah Arab, pasaran Jawa, dan tetap terbaca saat tanpa internet tersedia di aplikasi iQiraati.'
		},
		dokumentasi: {
			label: 'Arsip Foto Cabang',
			judul: 'Dokumentasi kegiatan',
			subjudul: 'Album foto kegiatan pembinaan, tashih, pelatihan, dan rapat cabang Sidoarjo.'
		},
		artikel: {
			label: 'Panduan & Pengumuman',
			judul: 'Artikel dan panduan',
			subjudul:
				"Tulisan seputar ruh pendidikan Al-Qur'an Metode Qiraati, lima pilar program, serta panduan praktis bagi guru dan masyarakat."
		},
		kebijakan_privasi: {
			judul: 'Kebijakan Privasi',
			subjudul:
				'Penjelasan ringkas mengenai cara situs dan aplikasi iQiraati Cabang Sidoarjo menghormati privasi guru dan pengunjung.',
			bagian: [
				{
					judul: '1. Tanpa akun dan tanpa pengumpulan data pribadi guru',
					isi: 'Guru, wali santri, dan masyarakat dapat mengakses seluruh informasi kegiatan, panduan, serta aplikasi iQiraati tanpa membuat akun dan tanpa masuk memakai kata sandi. Kami tidak mengumpulkan nomor telepon, lokasi pribadi, ataupun riwayat bacaan guru ke pihak mana pun.'
				},
				{
					judul: '2. Penyimpanan lokal di perangkat Anda',
					isi: 'Pada aplikasi iQiraati, penanda halaman terakhir dibaca, daftar tanda ayat, dan pilihan tema baca disimpan hanya di dalam ponsel Anda sendiri agar tetap nyaman digunakan saat tanpa internet.'
				},
				{
					judul: '3. Akses Amanah Cabang',
					isi: "Hanya Amanah Cabang yang terdaftar resmi yang masuk ke halaman pengelolaan untuk memperbarui jadwal kegiatan, dokumentasi, artikel, dan Al-Qur'an Waqaf Ibtida'."
				},
				{
					judul: '4. Kontak pertanyaan',
					isi: 'Pertanyaan terkait privasi atau koreksi informasi situs dapat disampaikan ke sekretariat Qiraati Cabang Sidoarjo melalui surel atau kontak resmi cabang.'
				}
			]
		}
	},
	aplikasi: {
		label: 'Aplikasi Pendamping Mengajar',
		label_modal: 'Aplikasi iQiraati',
		judul: 'Buka dan pasang aplikasi',
		judul_sorotan: 'iQiraati di HP',
		judul_modal: 'Pasang iQiraati',
		deskripsi:
			"Mushaf Al-Qur'an Waqaf Ibtida' 15 baris dan kalender Hijriah lengkap dibuka khusus lewat aplikasi iQiraati agar lebih ringan, mudah dijangkau dari layar utama ponsel, dan tetap nyaman.",
		deskripsi_modal:
			"Al-Qur'an Waqaf Ibtida' 15 baris dan kalender Hijriah lengkap tersedia langsung di aplikasi iQiraati tanpa perlu akun atau kata sandi. Pasang ke layar utama HP Anda agar mudah dibuka kapan saja.",
		manfaat: [
			"Al-Qur'an Waqaf Ibtida' 15 baris 604 halaman yang diselaraskan oleh Amanah Tashih cabang.",
			'Kalender bulanan lengkap dengan tanggal Hijriah, pasaran Jawa, agenda umum cabang, dan agenda Korcam.',
			'Langsung dipakai guru tanpa mendaftar akun, tanpa kata sandi, dan tetap terbaca saat tanpa internet.'
		],
		langkah_android: [
			'Ketuk tombol Pasang ke Layar Utama di bawah saat memakai Chrome di ponsel Android.',
			'Bila jendela pasang belum muncul, ketuk titik tiga di pojok kanan atas Chrome lalu pilih Tambahkan ke layar utama atau Instal aplikasi.',
			'Ikon iQiraati langsung tampil di layar utama ponsel dan siap dipakai.'
		],
		langkah_iphone: [
			'Buka situs ini menggunakan peramban Safari di iPhone.',
			'Ketuk tombol Bagikan di bagian bawah layar (kotak dengan panah ke atas).',
			'Pilih Tambahkan ke Layar Utama, lalu ketuk Tambah di pojok kanan atas.'
		],
		catatan_bawah:
			'Aplikasi Android iQiraati di Google Play Store sedang disiapkan. Sementara ini, guru sudah dapat memasangnya langsung ke layar utama ponsel lewat langkah di atas.',
		status_playstore: 'Segera di Play Store'
	},
	faq: [
		{
			tanya: 'Bagaimana cara guru memasang aplikasi iQiraati di ponsel?',
			jawab:
				'Ketuk tombol Buka Aplikasi di bagian bawah beranda atau kaki situs. Di Chrome Android pilih Pasang ke layar utama, sedangkan di Safari iPhone ketuk Bagikan lalu pilih Tambahkan ke Layar Utama.'
		},
		{
			tanya: 'Apakah guru perlu membuat akun untuk membaca mushaf dan melihat kalender?',
			jawab:
				"Tidak perlu. Seluruh guru Qiraati se-cabang Sidoarjo dapat langsung membuka Al-Qur'an Waqaf Ibtida' 15 baris dan kalender kegiatan tanpa akun maupun kata sandi."
		},
		{
			tanya: 'Apakah mushaf dan jadwal kegiatan tetap bisa dibuka saat tanpa internet?',
			jawab:
				'Bisa. Setelah dibuka atau disimpan ke ponsel melalui aplikasi iQiraati, lembaran mushaf dan jadwal kegiatan terakhir tetap terbaca saat sinyal lemah atau tanpa internet.'
		},
		{
			tanya: 'Bagaimana alur calon guru untuk memperoleh Syahadah Qiraati?',
			jawab:
				'Calon guru mengikuti pembinaan bacaan, ghorib, dan tajwid di LPD (Lembaga Pembinaan Dewasa), lalu menempuh Pra Tashih di Koordinator Kecamatan, Tashih di Koordinator Cabang, serta pembinaan metodologi sebelum menerima Syahadah Qiraati.'
		}
	],
	bagian_aktif: {
		kartu_hari_ini: true,
		pita_berjalan: true,
		profil: true,
		sambutan: true,
		agenda_dokumentasi: true,
		artikel: true,
		faq: true,
		ajakan_aplikasi: true,
		lencana_pengunjung: true
	}
};

/** Simpanan peramban sebelum versi 7 memakai susunan teks lama, jadi tidak dipakai lagi. */
export function pengaturanLokalDikenal(simpanan: Partial<PengaturanWeb>): boolean {
	return ['7', PENGATURAN_BAWAAN.versi].includes(String(simpanan.versi ?? ''));
}

/**
 * Versi 7 ke 8: domain cabang ternyata belum terdaftar, jadi alamat dan surelnya mati. Hanya nilai
 * yang masih persis bawaan lama yang diganti; suntingan Amanah tidak disentuh.
 */
function naikkanPengaturan(lama: Partial<PengaturanWeb>): Partial<PengaturanWeb> {
	if (lama.versi !== '7') return lama;
	const tanpaDomain = (teks: string) =>
		String(teks ?? '')
			.replace('Situs qiraatisidoarjo.com hadir', 'Situs ini hadir')
			.replace('Buka qiraatisidoarjo.com menggunakan', 'Buka situs ini menggunakan');
	const baru = { ...lama };
	if (lama.identitas) {
		baru.identitas = { ...lama.identitas };
		if (lama.identitas.domain === 'qiraatisidoarjo.com') baru.identitas.domain = '';
		if (lama.identitas.email === 'sekretariat@qiraatisidoarjo.com') baru.identitas.email = '';
	}
	if (lama.profil && Array.isArray(lama.profil.uraian_lengkap)) {
		baru.profil = {
			...lama.profil,
			uraian_lengkap: lama.profil.uraian_lengkap.map(tanpaDomain)
		};
	}
	if (lama.aplikasi && Array.isArray(lama.aplikasi.langkah_iphone)) {
		baru.aplikasi = {
			...lama.aplikasi,
			langkah_iphone: lama.aplikasi.langkah_iphone.map(tanpaDomain)
		};
	}
	return baru;
}

function adaIsi(...nilai: unknown[]): boolean {
	return nilai.some((n) => String(n ?? '').trim() !== '');
}

/** Baris yang seluruhnya kosong dibuang, supaya "+ Tambah" yang lupa diisi tidak tayang sebagai kartu kosong. */
function buangBarisKosong(p: PengaturanWeb): PengaturanWeb {
	const berisi = (daftar: string[]) => daftar.filter((teks) => adaIsi(teks));
	return {
		...p,
		pita_berjalan: berisi(p.pita_berjalan),
		profil: {
			...p.profil,
			uraian_lengkap: berisi(p.profil.uraian_lengkap),
			misi: berisi(p.profil.misi),
			sejarah_singkat: berisi(p.profil.sejarah_singkat),
			pilar: p.profil.pilar.filter((x) =>
				adaIsi(x?.singkatan, x?.nama, x?.sasaran, x?.ringkasan, x?.uraian)
			),
			lpd: { ...p.profil.lpd, poin: berisi(p.profil.lpd.poin) },
			korcam: p.profil.korcam.filter((x) => adaIsi(x?.kode, x?.nama)),
			layanan: p.profil.layanan.filter((x) => adaIsi(x?.judul, x?.deskripsi)),
			pengurus: p.profil.pengurus.filter((x) => adaIsi(x?.jabatan, x?.nama, x?.tugas))
		},
		halaman_lain: {
			...p.halaman_lain,
			kebijakan_privasi: {
				...p.halaman_lain.kebijakan_privasi,
				bagian: p.halaman_lain.kebijakan_privasi.bagian.filter((x) => adaIsi(x?.judul, x?.isi))
			}
		},
		aplikasi: {
			...p.aplikasi,
			manfaat: berisi(p.aplikasi.manfaat),
			langkah_android: berisi(p.aplikasi.langkah_android),
			langkah_iphone: berisi(p.aplikasi.langkah_iphone)
		},
		faq: p.faq.filter((x) => adaIsi(x?.tanya, x?.jawab))
	};
}

/** Nomor urut baris baru: tertinggi + 1. Jumlah baris + 1 bisa kembar setelah ada yang dihapus. */
export function nomorUrutBaru(daftar: { nomor: string }[]): string {
	const tertinggi = daftar.reduce((maks, x) => Math.max(maks, parseInt(x.nomor, 10) || 0), 0);
	return String(tertinggi + 1).padStart(2, '0');
}

/**
 * Menggabungkan pengaturan tersimpan dengan bawaan secara aman agar field baru
 * tetap terisi walau data lama di penyimpanan belum memilikinya.
 */
export function gabungPengaturan(
	dasar: PengaturanWeb,
	simpanan?: Partial<PengaturanWeb> | null
): PengaturanWeb {
	if (!simpanan || typeof simpanan !== 'object') return structuredClone(dasar);
	const timpa = naikkanPengaturan(simpanan);
	return buangBarisKosong({
		...structuredClone(dasar),
		...timpa,
		versi: dasar.versi,
		identitas: { ...dasar.identitas, ...(timpa.identitas ?? {}) },
		navigasi:
			Array.isArray(timpa.navigasi) && timpa.navigasi.length > 0
				? timpa.navigasi
				: structuredClone(dasar.navigasi),
		hero: { ...dasar.hero, ...(timpa.hero ?? {}) },
		pita_berjalan: Array.isArray(timpa.pita_berjalan)
			? timpa.pita_berjalan
			: [...dasar.pita_berjalan],
		profil: {
			...dasar.profil,
			...(timpa.profil ?? {}),
			uraian_lengkap: Array.isArray(timpa.profil?.uraian_lengkap)
				? timpa.profil.uraian_lengkap
				: [...dasar.profil.uraian_lengkap],
			misi: Array.isArray(timpa.profil?.misi)
				? timpa.profil.misi
				: [...dasar.profil.misi],
			sejarah_singkat: Array.isArray(timpa.profil?.sejarah_singkat)
				? timpa.profil.sejarah_singkat
				: [...dasar.profil.sejarah_singkat],
			pilar: Array.isArray(timpa.profil?.pilar)
				? timpa.profil.pilar
				: structuredClone(dasar.profil.pilar),
			lpd: {
				...dasar.profil.lpd,
				...(timpa.profil?.lpd ?? {}),
				poin: Array.isArray(timpa.profil?.lpd?.poin)
					? timpa.profil.lpd.poin
					: [...dasar.profil.lpd.poin]
			},
			korcam: Array.isArray(timpa.profil?.korcam)
				? timpa.profil.korcam
				: structuredClone(dasar.profil.korcam),
			layanan: Array.isArray(timpa.profil?.layanan)
				? timpa.profil.layanan
				: structuredClone(dasar.profil.layanan),
			pengurus: Array.isArray(timpa.profil?.pengurus)
				? timpa.profil.pengurus
				: structuredClone(dasar.profil.pengurus)
		},
		teks_bagian: { ...dasar.teks_bagian, ...(timpa.teks_bagian ?? {}) },
		halaman_lain: {
			kalender: { ...dasar.halaman_lain.kalender, ...(timpa.halaman_lain?.kalender ?? {}) },
			dokumentasi: { ...dasar.halaman_lain.dokumentasi, ...(timpa.halaman_lain?.dokumentasi ?? {}) },
			artikel: { ...dasar.halaman_lain.artikel, ...(timpa.halaman_lain?.artikel ?? {}) },
			kebijakan_privasi: {
				...dasar.halaman_lain.kebijakan_privasi,
				...(timpa.halaman_lain?.kebijakan_privasi ?? {}),
				bagian: Array.isArray(timpa.halaman_lain?.kebijakan_privasi?.bagian)
					? timpa.halaman_lain.kebijakan_privasi.bagian
					: structuredClone(dasar.halaman_lain.kebijakan_privasi.bagian)
			}
		},
		aplikasi: {
			...dasar.aplikasi,
			...(timpa.aplikasi ?? {}),
			manfaat: Array.isArray(timpa.aplikasi?.manfaat)
				? timpa.aplikasi.manfaat
				: [...dasar.aplikasi.manfaat],
			langkah_android: Array.isArray(timpa.aplikasi?.langkah_android)
				? timpa.aplikasi.langkah_android
				: [...dasar.aplikasi.langkah_android],
			langkah_iphone: Array.isArray(timpa.aplikasi?.langkah_iphone)
				? timpa.aplikasi.langkah_iphone
				: [...dasar.aplikasi.langkah_iphone]
		},
		faq: Array.isArray(timpa.faq) ? timpa.faq : structuredClone(dasar.faq),
		bagian_aktif: { ...dasar.bagian_aktif, ...(timpa.bagian_aktif ?? {}) }
	});
}
