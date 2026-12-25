// Bentuk navbar bawah /app: pil membulat dengan satu lekuk naik yang mengalir ke tab aktif.
// Semua angka dalam px; y = 0 adalah tepi atas pil, jadi puncak lekuk bernilai negatif.

export interface UkuranNav {
	/** Tinggi pil */
	tinggi: number;
	/** Seberapa jauh lekuk naik di atas pil */
	naik: number;
	/** Setengah lebar lekuk */
	setengah: number;
	/** Garis tengah tombol bulat */
	tombol: number;
	/** Jarak kosong di ujung kiri dan kanan sebelum tab pertama */
	tepi: number;
	/** Ukuran ikon dan huruf nama tab */
	ikon: number;
	label: number;
}

export const NAV_PENUH: UkuranNav = { tinggi: 62, naik: 20, setengah: 52, tombol: 50, tepi: 14, ikon: 22, label: 11 };
/** HP mendatar: layarnya pendek, navbar dirampingkan supaya isi tetap lega */
export const NAV_RINGKAS: UkuranNav = { tinggi: 50, naik: 13, setengah: 44, tombol: 40, tepi: 14, ikon: 19, label: 10 };

/** Jarak pil dari dasar layar; di iPhone boleh sedikit masuk ke area garis Home, seperti tab bar iOS */
export const JARAK_BAWAH_NAV = 'max(10px, env(safe-area-inset-bottom, 0px) - 10px)';

/** Titik tengah tab. Indeks boleh pecahan karena lekuk sedang bergerak di antara dua tab. */
export function pusatTab(indeks: number, jumlah: number, lebar: number, tepi: number): number {
	return tepi + ((lebar - tepi * 2) / jumlah) * (indeks + 0.5);
}

/** Path SVG siluet navbar dengan puncak lekuk di `pusat`. */
export function siluetNav(pusat: number, lebar: number, ukuran: UkuranNav): string {
	const { tinggi, naik } = ukuran;
	const r = Math.min(tinggi / 2, lebar / 2);
	const p = Math.min(Math.max(pusat, 1), lebar - 1);
	// Di tab paling pinggir lekuk dirampingkan supaya kakinya tidak keluar dari ujung pil
	const s = Math.min(ukuran.setengah, p, lebar - p);
	const angkat = (x: number) => {
		const u = Math.abs(x - p) / s;
		return u >= 1 ? 0 : (naik * (1 + Math.cos(Math.PI * u))) / 2;
	};

	const titik: string[] = [];
	const tambah = (x: number, y: number) => titik.push(`${x.toFixed(2)} ${(y - angkat(x)).toFixed(2)}`);
	const BUSUR = 12;
	for (let i = 0; i <= BUSUR; i++) {
		const a = Math.PI - (Math.PI / 2) * (i / BUSUR);
		tambah(r + r * Math.cos(a), r - r * Math.sin(a));
	}
	// Bagian datar hanya di antara dua ujung bundar, sekalipun lekuk sedang jauh di pinggir
	const diDatar = (x: number) => Math.min(Math.max(x, r), lebar - r);
	const awal = diDatar(p - s);
	const akhir = diDatar(p + s);
	const jumlah = Math.max(1, Math.ceil((akhir - awal) / 3));
	for (let i = 0; i <= jumlah; i++) tambah(awal + ((akhir - awal) * i) / jumlah, 0);
	for (let i = 0; i <= BUSUR; i++) {
		const a = (Math.PI / 2) * (1 - i / BUSUR);
		tambah(lebar - r + r * Math.cos(a), r - r * Math.sin(a));
	}

	const bawah = tinggi.toFixed(2);
	const jari = r.toFixed(2);
	return (
		`M${titik.join('L')}` +
		`A${jari} ${jari} 0 0 1 ${(lebar - r).toFixed(2)} ${bawah}` +
		`L${jari} ${bawah}` +
		`A${jari} ${jari} 0 0 1 0 ${(tinggi - r).toFixed(2)}Z`
	);
}
