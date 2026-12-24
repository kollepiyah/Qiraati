// Fungsi pembantu murni untuk kisi kalender bulanan lengkap guru (7 kolom mulai Minggu,
// tanggal Hijriah angka Arab-Indik, pasaran Jawa, dan segmen garis bertitik lintas minggu).

import type { AgendaItem } from '#lib/data/konten';
import {
	hitungHijriah,
	hitungPasaran,
	keIsoLokal,
	parseIsoLokal,
	urutkanAgenda
} from '#lib/utils/tanggal';

const DIGIT_ARAB = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'] as const;

export function keAngkaArab(n: number): string {
	return String(Math.max(0, Math.trunc(Number(n) || 0))).replace(
		/\d/g,
		(d) => DIGIT_ARAB[Number(d)] ?? d
	);
}

export function geserBulanYm(ym: string, delta: number): string {
	const [y, m] = ym.split('-').map(Number);
	const dt = new Date(y || 2026, (m || 1) - 1 + delta, 1);
	return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
}

export function labelRentangHijriahBulan(ym: string, koreksiHari = 0): string {
	const [y, m] = ym.split('-').map(Number);
	const tahun = y || 2026;
	const bulan1 = m || 1;
	const jmlHari = new Date(tahun, bulan1, 0).getDate();
	const awal = hitungHijriah(keIsoLokal(new Date(tahun, bulan1 - 1, 1)), koreksiHari);
	const akhir = hitungHijriah(keIsoLokal(new Date(tahun, bulan1 - 1, jmlHari)), koreksiHari);
	if (awal.tahun !== akhir.tahun) {
		return `${awal.bulan} ${awal.tahun} sampai ${akhir.bulan} ${akhir.tahun} H`;
	}
	if (awal.bulan === akhir.bulan) {
		return `${awal.bulan} ${awal.tahun} H`;
	}
	return `${awal.bulan} - ${akhir.bulan} ${akhir.tahun} H`;
}

export function agendaPadaTanggal(daftar: AgendaItem[], iso: string): AgendaItem[] {
	return urutkanAgenda(daftar).filter((a) => {
		const akhir = a.akhir || a.mulai;
		return iso >= a.mulai && iso <= akhir;
	});
}

export interface SelTanggalKalender {
	iso: string;
	hari: number;
	kolom: number; // 0=Minggu .. 6=Sabtu
	isMinggu: boolean;
	isLibur: boolean;
	isHariIni: boolean;
	hijriTanggal: number;
	hijriArab: string;
	hijriBulan: string;
	hijriTahun: number;
	hijriTeks: string;
	pasaran: string;
	agenda: AgendaItem[];
}

export interface SegmenRentangMinggu {
	id: string;
	judul: string;
	jenis: 'kegiatan' | 'libur';
	kolAwal: number;
	kolAkhir: number;
	punyaTitikAwal: boolean;
	punyaTitikAkhir: boolean;
	sambungDariKiri: boolean;
	sambungKeKanan: boolean;
	lajur: number;
}

export interface PenandaHarianMinggu {
	kolom: number;
	jenisList: Array<'kegiatan' | 'libur'>;
	lajur: number;
}

export interface BarisMingguKalender {
	indeks: number;
	potongan: Array<SelTanggalKalender | null>;
	rentang: SegmenRentangMinggu[];
	titikTunggal: PenandaHarianMinggu[];
	duaLajur: boolean;
}

export function susunKisiBulan(
	ym: string,
	daftarAgenda: AgendaItem[],
	hariIniIso: string,
	koreksiHijriah = 0
): BarisMingguKalender[] {
	const [y, m] = ym.split('-').map(Number);
	const tahun = y || 2026;
	const bulan1 = m || 1;
	const jmlHari = new Date(tahun, bulan1, 0).getDate();
	const offsetAwal = new Date(tahun, bulan1 - 1, 1).getDay();

	const agendaTerurut = urutkanAgenda(daftarAgenda).filter((a) => {
		const akhir = a.akhir || a.mulai;
		return a.mulai.slice(0, 7) <= ym && akhir.slice(0, 7) >= ym;
	});

	const selSemua: Array<SelTanggalKalender | null> = [];
	for (let i = 0; i < offsetAwal; i++) selSemua.push(null);

	for (let d = 1; d <= jmlHari; d++) {
		const iso = `${tahun}-${String(bulan1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
		const dt = parseIsoLokal(iso);
		const hijri = hitungHijriah(iso, koreksiHijriah);
		const pasaran = hitungPasaran(iso);
		const agendaHari = agendaTerurut.filter((a) => iso >= a.mulai && iso <= (a.akhir || a.mulai));
		const isLibur = agendaHari.some((a) => a.jenis === 'libur');
		selSemua.push({
			iso,
			hari: d,
			kolom: dt.getDay(),
			isMinggu: dt.getDay() === 0,
			isLibur,
			isHariIni: iso === hariIniIso,
			hijriTanggal: hijri.tanggal,
			hijriArab: keAngkaArab(hijri.tanggal),
			hijriBulan: hijri.bulan,
			hijriTahun: hijri.tahun,
			hijriTeks: hijri.teks,
			pasaran,
			agenda: agendaHari
		});
	}

	while (selSemua.length % 7 !== 0) selSemua.push(null);

	const hasil: BarisMingguKalender[] = [];
	for (let idx = 0; idx < selSemua.length; idx += 7) {
		const potongan = selSemua.slice(idx, idx + 7);
		const selValid = potongan.filter((s): s is SelTanggalKalender => s !== null);
		if (selValid.length === 0) continue;

		const minIso = selValid[0]!.iso;
		const maxIso = selValid[selValid.length - 1]!.iso;

		const rentang: SegmenRentangMinggu[] = [];
		const tunggalPerKolom = new Map<number, Array<'kegiatan' | 'libur'>>();

		for (const item of agendaTerurut) {
			const akhir = item.akhir || item.mulai;
			if (akhir < minIso || item.mulai > maxIso) continue;

			if (item.mulai === akhir) {
				const selCocok = selValid.find((s) => s.iso === item.mulai);
				if (!selCocok) continue;
				const list = tunggalPerKolom.get(selCocok.kolom) ?? [];
				if (!list.includes(item.jenis)) list.push(item.jenis);
				tunggalPerKolom.set(selCocok.kolom, list);
				continue;
			}

			const mulaiDiMinggu = item.mulai >= minIso;
			const akhirDiMinggu = akhir <= maxIso;
			const selMulai = mulaiDiMinggu
				? selValid.find((s) => s.iso === item.mulai)
				: (potongan[0] ?? selValid[0]);
			const selAkhir = akhirDiMinggu
				? selValid.find((s) => s.iso === akhir)
				: (potongan[6] ?? selValid[selValid.length - 1]);
			if (!selMulai || !selAkhir) continue;

			rentang.push({
				id: item.id,
				judul: item.judul,
				jenis: item.jenis,
				kolAwal: selMulai.kolom,
				kolAkhir: selAkhir.kolom,
				punyaTitikAwal: mulaiDiMinggu,
				punyaTitikAkhir: akhirDiMinggu,
				sambungDariKiri: !mulaiDiMinggu,
				sambungKeKanan: !akhirDiMinggu,
				lajur: 0
			});
		}

		// Alokasi lajur agar garis bertitik dan titik tunggal tidak bertumpuk
		const kolomLajur0 = new Set<number>();
		for (const r of rentang) {
			let bentrok = false;
			for (let c = r.kolAwal; c <= r.kolAkhir; c++) {
				if (kolomLajur0.has(c)) bentrok = true;
			}
			r.lajur = bentrok ? 1 : 0;
			if (r.lajur === 0) {
				for (let c = r.kolAwal; c <= r.kolAkhir; c++) kolomLajur0.add(c);
			}
		}

		const titikTunggal: PenandaHarianMinggu[] = [];
		for (const [kolom, jenisRaw] of tunggalPerKolom.entries()) {
			const jenisList = [...jenisRaw].sort((a, b) => (a === 'libur' ? -1 : 1));
			titikTunggal.push({
				kolom,
				jenisList,
				lajur: kolomLajur0.has(kolom) ? 1 : 0
			});
		}

		const duaLajur =
			rentang.some((r) => r.lajur === 1) || titikTunggal.some((t) => t.lajur === 1);

		hasil.push({
			indeks: idx / 7,
			potongan,
			rentang,
			titikTunggal,
			duaLajur
		});
	}

	return hasil;
}

export function gayaSegmenRentang(r: SegmenRentangMinggu): string {
	const kiri = r.sambungDariKiri ? '0%' : `calc((${r.kolAwal + 0.5} / 7) * 100% - 3.5px)`;
	let lebar: string;
	if (r.sambungDariKiri && r.sambungKeKanan) {
		lebar = '100%';
	} else if (r.sambungDariKiri) {
		lebar = `calc((${r.kolAkhir + 0.5} / 7) * 100% + 3.5px)`;
	} else if (r.sambungKeKanan) {
		lebar = `calc((${7 - (r.kolAwal + 0.5)} / 7) * 100% + 3.5px)`;
	} else {
		lebar = `calc((${r.kolAkhir - r.kolAwal} / 7) * 100% + 7px)`;
	}
	const bawah = r.lajur === 1 ? '12px' : '2px';
	return `left:${kiri};width:${lebar};bottom:${bawah};`;
}
