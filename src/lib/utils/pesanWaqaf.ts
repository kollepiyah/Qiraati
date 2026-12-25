// Kalimat yang dibaca amanah setelah tanda waqaf disimpan atau diterbitkan, dipakai layar baca dan panel.

export interface HasilTerbit {
	terbit: Array<{ halaman: number; ringkas: string; olehLain: string; galatRiwayat: string }>;
	/** Ditahan dulu, karena tanda yang sama sudah lebih dulu diubah orang lain */
	bentrok: Array<{ halaman: number; jumlah: number; olehLain: string }>;
	galat: string;
	/** false di mode pratinjau: tersimpan di perangkat ini saja */
	tersinkron: boolean;
}

const MAKS_RINCIAN = 6;

export function terbitTuntas(hasil: HasilTerbit): boolean {
	return !hasil.galat && hasil.bentrok.length === 0;
}

/** Satu akun sering dipakai di laptop dan ponsel sekaligus; menyebut namanya sendiri membingungkan. */
function asal(olehLain: string, akun: string): string {
	return olehLain.toLowerCase() === akun.toLowerCase() ? 'perangkat Anda yang lain' : olehLain;
}

export function pesanGabung(
	kabar: { halaman: number; olehLain: string; mengalah: number },
	akun: string
): string {
	const dari = `Hal. ${kabar.halaman}: perubahan dari ${asal(kabar.olehLain, akun)}`;
	return kabar.mengalah > 0
		? `${dari} lebih dulu tersimpan di tanda yang sama, jadi itu yang dipakai.`
		: `${dari} ikut digabungkan.`;
}

export function pesanTerbit(hasil: HasilTerbit, akun: string): string {
	const kalimat: string[] = [];
	const { terbit, bentrok, galat, tersinkron } = hasil;

	if (terbit.length > 0) {
		const rincian =
			terbit.length > MAKS_RINCIAN
				? `${terbit.length} halaman`
				: terbit.map((t) => `hal. ${t.halaman} (${t.ringkas})`).join(', ');
		kalimat.push(
			tersinkron
				? `Tanda waqaf sudah terbit: ${rincian}.`
				: `Tanda waqaf tersimpan di perangkat ini saja: ${rincian}.`
		);
	}
	for (const b of bentrok) {
		kalimat.push(
			`Hal. ${b.halaman} belum terbit: perubahan dari ${asal(b.olehLain, akun)} lebih dulu terbit di ${b.jumlah} tanda yang sama.`
		);
	}
	if (bentrok.length > 0) {
		kalimat.push(
			'Versi Anda masih ada sebagai draf. Terbitkan lagi bila itu yang dipakai, atau buang drafnya.'
		);
	}
	if (galat) {
		kalimat.push(
			`${terbit.length > 0 ? 'Sisanya belum' : 'Belum'} terbit, drafnya masih ada di sini: ${galat}`
		);
	}
	if (terbit.length > 0 && terbitTuntas(hasil) && tersinkron) {
		kalimat.push('Guru menerimanya begitu membuka aplikasi dengan internet.');
	}
	for (const t of terbit) {
		if (t.olehLain) {
			kalimat.push(`Hal. ${t.halaman} memuat juga perubahan dari ${asal(t.olehLain, akun)}.`);
		}
		if (t.galatRiwayat) kalimat.push(`Riwayat hal. ${t.halaman} belum tercatat: ${t.galatRiwayat}`);
	}
	return kalimat.join(' ');
}
