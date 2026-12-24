// Satu sumber struktur pengaturan Web Publik Qiraati Cabang Sidoarjo.
// Semua teks, gambar hero, tautan, dan sakelar bagian di web publik dibaca dari sini
// agar pengurus cabang dapat menyunting seluruh isi situs dari /admin tanpa mengubah kode.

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

export interface FaqItem {
	tanya: string;
	jawab: string;
}

export interface PengaturanHero {
	eyebrow: string;
	judul: string;
	judul_sorotan: string;
	subjudul: string;
	// Slot foto latar & gambar depan (mis. mushaf terbuka) yang akan dipasang Boss lewat /admin
	bg_hero_url: string;
	foto_hero_url: string;
	foto_hero_alt: string;
	foto_hero_blender: boolean;
	teks_tombol_utama: string;
	teks_tombol_sekunder: string;
	kartu_aplikasi_judul: string;
	kartu_aplikasi_deskripsi: string;
	kartu_aplikasi_tombol: string;
}

export interface PengaturanProfil {
	eyebrow: string;
	judul: string;
	judul_sorotan: string;
	ringkasan: string;
	uraian_lengkap: string[];
	fokus_label: string;
	fokus_isi: string;
	layanan: LayananCabang[];
	pengurus: PengurusItem[];
	sambutan_label: string;
	sambutan_judul: string;
	sambutan_sorotan: string;
	sambutan_isi: string;
	sambutan_nama: string;
	sambutan_jabatan: string;
	sambutan_foto_url: string;
}

export interface TeksBagianWeb {
	kabar_label: string;
	kabar_judul: string;
	kabar_sorotan: string;
	kabar_subjudul: string;
	artikel_label: string;
	artikel_judul: string;
	artikel_sorotan: string;
	artikel_subjudul: string;
	faq_label: string;
	faq_judul: string;
	faq_sorotan: string;
	footer_kolom_layanan: string;
	footer_kolom_tautan: string;
	footer_kolom_kontak: string;
}

export interface InfoAplikasiGuru {
	label: string;
	judul: string;
	judul_sorotan: string;
	deskripsi: string;
	deskripsi_modal: string;
	manfaat: string[];
	langkah_android: string[];
	langkah_iphone: string[];
	catatan_bawah: string;
	status_playstore: string;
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
	aplikasi: InfoAplikasiGuru;
	faq: FaqItem[];
	bagian_aktif: BagianAktifWeb;
}

export const PENGATURAN_BAWAAN: PengaturanWeb = {
	versi: '1',
	diperbarui_pada: '2026-12-24T05:00:00Z',
	koreksi_hijriah: 0,
	identitas: {
		nama_situs: 'Qiraati - Informasi Qiraati Cabang Sidoarjo',
		nama_navbar: 'Qiraati',
		sub_navbar: 'Cabang Sidoarjo',
		cabang: 'Cabang Sidoarjo',
		tagline: 'Pusat informasi kegiatan, pembinaan guru, dan layanan resmi Qiraati Cabang Sidoarjo.',
		deskripsi_seo:
			'Situs resmi Qiraati - Informasi Qiraati Cabang Sidoarjo (qiraatisidoarjo.com). Jadwal pembinaan guru, tashih calon guru, dokumentasi kegiatan, panduan praktis, dan aplikasi guru.',
		domain: 'qiraatisidoarjo.com',
		logo_url: '/img/logo-sm.png',
		alamat: 'Alamat sekretariat Qiraati Cabang Sidoarjo akan diisi pengurus (contoh)',
		jam_layanan: 'Senin sampai Sabtu, 08.00-15.00 WIB (contoh)',
		telepon: 'Nomor telepon sekretariat belum diisi (contoh)',
		whatsapp: '',
		email: 'sekretariat@qiraatisidoarjo.com',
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
		eyebrow: 'Qiraati Cabang Sidoarjo',
		judul: 'Anak bisa karena terbiasa,',
		judul_sorotan: "Hafal Al-Qur'an tanpa menghafal",
		subjudul:
			'Jadwal pembinaan guru, tashih calon guru, dokumentasi kegiatan, dan panduan praktis bagi guru, wali santri, serta masyarakat Kabupaten Sidoarjo.',
		bg_hero_url: '',
		foto_hero_url: '',
		foto_hero_alt: 'Mushaf terbuka dan suasana pembinaan Qiraati Cabang Sidoarjo',
		foto_hero_blender: true,
		teks_tombol_utama: 'Buka Aplikasi',
		teks_tombol_sekunder: 'Lihat Kalender Kegiatan',
		kartu_aplikasi_judul: 'Aplikasi Guru Qiraati Sidoarjo',
		kartu_aplikasi_deskripsi: 'Mushaf 15 baris, tanda waqaf cabang, dan kalender Hijriah di HP',
		kartu_aplikasi_tombol: 'Pasang di HP'
	},
	pita_berjalan: [
		'Pembinaan Guru Qiraati',
		'Tashih Calon Guru',
		"Pelatihan Waqaf & Ibtida'",
		"Khotmil Qur'an Guru",
		'Koordinasi Lembaga Sidoarjo',
		'Kalender Hijriah & Pasaran',
		'Aplikasi Guru Tanpa Login'
	],
	profil: {
		eyebrow: 'Profil Cabang',
		judul: 'Wadah koordinasi dan pembinaan',
		judul_sorotan: 'guru Qiraati di Sidoarjo',
		ringkasan:
			"Qiraati Cabang Sidoarjo mendampingi guru serta lembaga pendidikan Al-Qur'an metode Qiraati melalui pembinaan berkala, pelaksanaan tashih calon guru, dan penyediaan panduan mengajar yang seragam (uraian contoh).",
		uraian_lengkap: [
			"Qiraati Cabang Sidoarjo merupakan wadah koordinasi bagi guru dan lembaga pendidikan Al-Qur'an metode Qiraati di wilayah Kabupaten Sidoarjo. Kegiatan utamanya mencakup pembinaan rutin guru, pelaksanaan tashih calon guru, dan penyeragaman tata cara mengajar antar lembaga (uraian contoh).",
			'Melalui situs qiraatisidoarjo.com, guru, wali santri, dan masyarakat dapat memantau jadwal kegiatan bulanan, melihat dokumentasi, serta membaca panduan praktis. Sementara itu, mushaf 15 baris beserta tanda waqaf cabang disiapkan khusus di aplikasi guru agar nyaman dibuka setiap saat di ponsel.'
		],
		fokus_label: 'Fokus layanan informasi cabang',
		fokus_isi:
			'Jadwal kegiatan, dokumentasi, dan tanda waqaf cabang terhimpun dalam satu sumber resmi yang mudah dijangkau guru.',
		layanan: [
			{
				nomor: '01',
				judul: 'Pembinaan berkala guru',
				deskripsi: 'Pertemuan rutin antar guru lembaga per wilayah untuk menjaga keseragaman cara mengajar.'
			},
			{
				nomor: '02',
				judul: 'Tashih calon guru',
				deskripsi: 'Pelaksanaan tashih terjadwal di cabang dengan pembagian sesi yang tertib per lembaga.'
			},
			{
				nomor: '03',
				judul: "Pelatihan waqaf dan ibtida'",
				deskripsi: 'Pendampingan tanda waqaf cabang yang selalu selaras dengan mushaf pada aplikasi guru.'
			},
			{
				nomor: '04',
				judul: 'Informasi satu pintu',
				deskripsi: 'Jadwal kegiatan, dokumentasi, dan panduan praktis cabang tersedia di satu alamat resmi.'
			}
		],
		pengurus: [
			{
				jabatan: 'Ketua cabang',
				nama: 'Nama ketua cabang (contoh)',
				tugas: 'Mengkoordinasikan pembinaan lembaga dan kebijakan pendidikan cabang.'
			},
			{
				jabatan: 'Sekretaris cabang',
				nama: 'Nama sekretaris cabang (contoh)',
				tugas: 'Mengelola surat menyurat, jadwal kegiatan, dan pengumuman resmi.'
			},
			{
				jabatan: 'Bendahara cabang',
				nama: 'Nama bendahara cabang (contoh)',
				tugas: 'Menyusun pencatatan keuangan dan kebutuhan kegiatan cabang.'
			},
			{
				jabatan: 'Koordinator tashih dan pembinaan',
				nama: 'Nama koordinator pembinaan (contoh)',
				tugas: 'Menyusun jadwal tashih calon guru, pembinaan berkala, dan pelatihan waqaf.'
			},
			{
				jabatan: 'Koordinator wilayah timur',
				nama: 'Nama koordinator wilayah (contoh)',
				tugas: 'Mendampingi lembaga dan guru di kecamatan wilayah timur Sidoarjo (contoh).'
			},
			{
				jabatan: 'Koordinator wilayah barat',
				nama: 'Nama koordinator wilayah (contoh)',
				tugas: 'Mendampingi lembaga dan guru di kecamatan wilayah barat Sidoarjo (contoh).'
			}
		],
		sambutan_label: 'Pengurus Cabang Sidoarjo',
		sambutan_judul: 'Satu pintu informasi untuk',
		sambutan_sorotan: 'seluruh lembaga',
		sambutan_isi:
			'Situs qiraatisidoarjo.com menjadi papan informasi terbuka bagi guru dan wali santri, sedangkan mushaf 15 baris dan tanda waqaf cabang kami siapkan khusus di aplikasi guru agar nyaman dibuka setiap saat (teks sambutan contoh, dapat diubah pengurus di halaman pengelolaan).',
		sambutan_nama: 'Pengurus Qiraati Cabang Sidoarjo',
		sambutan_jabatan: 'Kabupaten Sidoarjo',
		sambutan_foto_url: ''
	},
	teks_bagian: {
		kabar_label: 'Pembaruan Resmi Pengurus Cabang',
		kabar_judul: 'Agenda &',
		kabar_sorotan: 'Dokumentasi Cabang',
		kabar_subjudul: 'Jadwal kegiatan terdekat dan album dokumentasi pembinaan yang sudah terlaksana.',
		artikel_label: 'Panduan Praktis',
		artikel_judul: 'Artikel &',
		artikel_sorotan: 'Catatan Guru',
		artikel_subjudul: 'Tulisan singkat seputar penggunaan kalender, persiapan tashih, dan cara memasang aplikasi guru.',
		faq_label: 'Pertanyaan Umum',
		faq_judul: 'Seputar situs dan',
		faq_sorotan: 'aplikasi guru',
		footer_kolom_layanan: 'Layanan Cabang',
		footer_kolom_tautan: 'Tautan Cepat',
		footer_kolom_kontak: 'Kontak Resmi'
	},
	aplikasi: {
		label: 'Aplikasi Pendamping Mengajar',
		judul: 'Buka dan pasang aplikasi',
		judul_sorotan: 'Qiraati Sidoarjo di HP',
		deskripsi:
			"Mushaf Al-Qur'an 15 baris dan kalender Hijriah lengkap dibuka khusus lewat aplikasi guru agar lebih ringan, mudah dijangkau dari layar utama ponsel, dan tetap nyaman saat sinyal lemah.",
		deskripsi_modal:
			'Mushaf 15 baris, tanda waqaf cabang, dan kalender Hijriah lengkap tersedia langsung di aplikasi guru tanpa perlu akun atau kata sandi. Pasang ke layar utama HP Anda agar mudah dibuka kapan saja.',
		manfaat: [
			"Mushaf 15 baris 604 halaman dengan tanda waqaf, washal, dan ibtida' yang dikelola pengurus cabang.",
			'Kalender bulanan lengkap dengan tanggal Hijriah, pasaran Jawa, dan jadwal kegiatan cabang.',
			'Langsung dipakai guru tanpa mendaftar akun, tanpa login, dan tetap terbuka saat tanpa internet.'
		],
		langkah_android: [
			'Ketuk tombol Pasang ke Layar Utama di bawah saat memakai Chrome di ponsel Android.',
			'Bila jendela pasang belum muncul, ketuk titik tiga di pojok kanan atas Chrome lalu pilih Tambahkan ke layar utama atau Instal aplikasi.',
			'Ikon Qiraati Cabang Sidoarjo langsung tampil di layar utama ponsel dan siap dipakai.'
		],
		langkah_iphone: [
			'Buka qiraatisidoarjo.com menggunakan peramban Safari di iPhone.',
			'Ketuk tombol Bagikan di bagian bawah layar (kotak dengan panah ke atas).',
			'Pilih Tambahkan ke Layar Utama, lalu ketuk Tambah di pojok kanan atas.'
		],
		catatan_bawah:
			'Aplikasi Android di Google Play Store sedang disiapkan. Sementara ini, guru sudah dapat memasangnya langsung ke layar utama ponsel lewat langkah di atas.',
		status_playstore: 'Segera di Play Store'
	},
	faq: [
		{
			tanya: 'Di mana guru bisa membaca mushaf 15 baris dan tanda waqaf cabang?',
			jawab:
				'Mushaf 15 baris 604 halaman beserta tanda waqaf cabang tidak dibuka di situs informasi ini, melainkan langsung di Aplikasi Guru. Cukup ketuk tombol Buka Aplikasi di bagian atas untuk membuka dan memasangnya ke layar utama ponsel.'
		},
		{
			tanya: 'Apakah guru perlu mendaftar akun atau login untuk memakai aplikasi?',
			jawab:
				'Tidak perlu. Seluruh guru Qiraati se-cabang Sidoarjo dapat langsung membuka aplikasi, membaca mushaf, dan melihat kalender tanpa akun maupun kata sandi.'
		},
		{
			tanya: 'Apakah jadwal kegiatan bisa dilihat saat ponsel tanpa internet?',
			jawab:
				'Ya. Di dalam Aplikasi Guru, jadwal kegiatan terakhir tetap tersimpan dan bisa dibuka saat tanpa internet, lengkap dengan keterangan kapan terakhir diperbarui.'
		},
		{
			tanya: 'Bagaimana cara membagikan jadwal kegiatan ke grup WhatsApp lembaga?',
			jawab:
				'Ketuk tombol Rincian pada kegiatan mana saja, lalu pilih Salin rincian untuk teks siap kirim ke WhatsApp atau Simpan ke kalender untuk masuk pengingat ponsel.'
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
		ajakan_aplikasi: true
	}
};

/**
 * Menggabungkan pengaturan tersimpan dengan bawaan secara aman agar field baru
 * tetap terisi walau data lama di penyimpanan belum memilikinya.
 */
export function gabungPengaturan(
	dasar: PengaturanWeb,
	timpa?: Partial<PengaturanWeb> | null
): PengaturanWeb {
	if (!timpa || typeof timpa !== 'object') return structuredClone(dasar);
	return {
		...structuredClone(dasar),
		...timpa,
		identitas: { ...dasar.identitas, ...(timpa.identitas ?? {}) },
		navigasi: Array.isArray(timpa.navigasi) && timpa.navigasi.length > 0 ? timpa.navigasi : structuredClone(dasar.navigasi),
		hero: { ...dasar.hero, ...(timpa.hero ?? {}) },
		pita_berjalan:
			Array.isArray(timpa.pita_berjalan) && timpa.pita_berjalan.length > 0
				? timpa.pita_berjalan
				: [...dasar.pita_berjalan],
		profil: {
			...dasar.profil,
			...(timpa.profil ?? {}),
			uraian_lengkap: Array.isArray(timpa.profil?.uraian_lengkap)
				? timpa.profil.uraian_lengkap
				: [...dasar.profil.uraian_lengkap],
			layanan: Array.isArray(timpa.profil?.layanan)
				? timpa.profil.layanan
				: structuredClone(dasar.profil.layanan),
			pengurus: Array.isArray(timpa.profil?.pengurus)
				? timpa.profil.pengurus
				: structuredClone(dasar.profil.pengurus)
		},
		teks_bagian: { ...dasar.teks_bagian, ...(timpa.teks_bagian ?? {}) },
		aplikasi: {
			...dasar.aplikasi,
			...(timpa.aplikasi ?? {}),
			manfaat: Array.isArray(timpa.aplikasi?.manfaat) ? timpa.aplikasi.manfaat : [...dasar.aplikasi.manfaat],
			langkah_android: Array.isArray(timpa.aplikasi?.langkah_android)
				? timpa.aplikasi.langkah_android
				: [...dasar.aplikasi.langkah_android],
			langkah_iphone: Array.isArray(timpa.aplikasi?.langkah_iphone)
				? timpa.aplikasi.langkah_iphone
				: [...dasar.aplikasi.langkah_iphone]
		},
		faq: Array.isArray(timpa.faq) ? timpa.faq : structuredClone(dasar.faq),
		bagian_aktif: { ...dasar.bagian_aktif, ...(timpa.bagian_aktif ?? {}) }
	};
}
