// Utilitas murni tanggal Masehi, Hijriah (perkiraan dengan koreksi cabang), pasaran Jawa, dan teks agenda.

import { BULAN_HIJRI, type AgendaItem, type JenisAgenda } from '#lib/data/konten';
import { alamatSitus } from '#lib/utils/alamat';

const NAMA_HARI = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] as const;
const NAMA_BULAN = [
	'Januari',
	'Februari',
	'Maret',
	'April',
	'Mei',
	'Juni',
	'Juli',
	'Agustus',
	'September',
	'Oktober',
	'November',
	'Desember'
] as const;
const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'] as const;
const BULAN_KOTAK = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'] as const;
const PASARAN = ['Legi', 'Pahing', 'Pon', 'Wage', 'Kliwon'] as const;

export function parseIsoLokal(iso: string): Date {
	const [y, m, d] = iso.split('-').map(Number);
	return new Date(y || 2026, (m || 1) - 1, d || 1);
}

export function keIsoLokal(dt: Date): string {
	const y = dt.getFullYear();
	const m = String(dt.getMonth() + 1).padStart(2, '0');
	const d = String(dt.getDate()).padStart(2, '0');
	return `${y}-${m}-${d}`;
}

export function formatTanggalPanjang(iso: string): string {
	const dt = parseIsoLokal(iso);
	return `${NAMA_HARI[dt.getDay()]}, ${dt.getDate()} ${NAMA_BULAN[dt.getMonth()]} ${dt.getFullYear()}`;
}

export function formatTanggalSingkat(iso: string): string {
	const dt = parseIsoLokal(iso);
	return `${dt.getDate()} ${BULAN_PENDEK[dt.getMonth()]} ${dt.getFullYear()}`;
}

export function formatHariSingkat(iso: string): string {
	const dt = parseIsoLokal(iso);
	const hari = NAMA_HARI[dt.getDay()];
	const singkat = hari === 'Ahad' ? 'Ahad' : hari.slice(0, 3);
	return `${singkat}, ${dt.getDate()} ${BULAN_PENDEK[dt.getMonth()]}`;
}

export function pecahKotakTanggal(iso: string): { bulan: string; hari: string } {
	const dt = parseIsoLokal(iso);
	return {
		bulan: BULAN_KOTAK[dt.getMonth()] ?? 'JAN',
		hari: String(dt.getDate()).padStart(2, '0')
	};
}

export function formatBulanTahun(ym: string): string {
	const [y, m] = ym.split('-').map(Number);
	return `${NAMA_BULAN[(m || 1) - 1] ?? 'Januari'} ${y || 2026}`;
}

export function formatRentangTanggal(mulai: string, akhir?: string): string {
	if (!akhir || mulai === akhir) return formatTanggalPanjang(mulai);
	const a = parseIsoLokal(mulai);
	const b = parseIsoLokal(akhir);
	if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()) {
		return `${a.getDate()} sampai ${b.getDate()} ${NAMA_BULAN[a.getMonth()]} ${a.getFullYear()}`;
	}
	return `${formatTanggalSingkat(mulai)} sampai ${formatTanggalSingkat(akhir)}`;
}

export function hitungJumlahHari(mulai: string, akhir?: string): number {
	if (!akhir || mulai === akhir) return 1;
	const ms = parseIsoLokal(akhir).getTime() - parseIsoLokal(mulai).getTime();
	return Math.max(1, Math.round(ms / 86_400_000) + 1);
}

/**
 * Menghitung pasaran Jawa berdasarkan acuan tetap 2026-12-23 = Wage.
 */
export function hitungPasaran(iso: string): string {
	const acuan = Date.UTC(2026, 11, 23); // 23 Des 2026 = Wage (indeks 3)
	const dt = parseIsoLokal(iso);
	const target = Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate());
	const selisihHari = Math.round((target - acuan) / 86_400_000);
	const idx = (((3 + selisihHari) % 5) + 5) % 5;
	return PASARAN[idx] ?? 'Legi';
}

/**
 * Menghitung tanggal Hijriah selaras Almanak Falakiyah NU (hisab civil / imkanur rukyah)
 * dengan dukungan koreksi cabang (-2 s.d. +2 hari) saat penetapan rukyat hilal.
 */
export function hitungHijriah(iso: string, koreksiHari = 0): { tanggal: number; bulan: string; tahun: number; teks: string } {
	const dt = parseIsoLokal(iso);
	dt.setDate(dt.getDate() + Math.max(-2, Math.min(2, Math.trunc(koreksiHari || 0))));
	try {
		const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-civil', {
			day: 'numeric',
			month: 'numeric',
			year: 'numeric'
		});
		const parts = fmt.formatToParts(dt);
		const d = Number(parts.find((p) => p.type === 'day')?.value || 1);
		const m = Number(parts.find((p) => p.type === 'month')?.value || 1);
		const y = Number((parts.find((p) => p.type === 'year')?.value || '1448').replace(/\D/g, ''));
		const namaBulan = BULAN_HIJRI[Math.max(0, Math.min(11, m - 1))] ?? 'Rajab';
		return { tanggal: d, bulan: namaBulan, tahun: y, teks: `${d} ${namaBulan} ${y} H` };
	} catch {
		return { tanggal: 1, bulan: 'Rajab', tahun: 1448, teks: '1 Rajab 1448 H' };
	}
}

export function labelJenisAgenda(jenis: JenisAgenda, korcam?: string): string {
	if (jenis === 'korcam') {
		const nama = String(korcam || '').trim();
		return nama ? `Agenda Korcam ${nama}` : 'Agenda Korcam';
	}
	return 'Agenda Umum';
}

export function urutkanAgenda(daftar: AgendaItem[]): AgendaItem[] {
	return [...daftar].sort(
		(a, b) => a.mulai.localeCompare(b.mulai) || (a.jenis === 'umum' ? -1 : 1)
	);
}

export function saringAgendaBulan(
	daftar: AgendaItem[],
	ym: string,
	jenis: 'semua' | JenisAgenda = 'semua'
): AgendaItem[] {
	return urutkanAgenda(daftar).filter((a) => {
		const akhir = a.akhir || a.mulai;
		const masukBulan = a.mulai.slice(0, 7) <= ym && akhir.slice(0, 7) >= ym;
		if (!masukBulan) return false;
		if (jenis === 'semua') return true;
		return a.jenis === jenis;
	});
}

export function buatTeksBagikanAgenda(item: AgendaItem, namaSitus: string, domain: string): string {
	const baris = [
		item.judul,
		`Kategori: ${labelJenisAgenda(item.jenis, item.korcam)}`,
		`Tanggal: ${formatRentangTanggal(item.mulai, item.akhir)}`
	];
	if (item.jam) baris.push(`Jam: ${item.jam}`);
	if (item.tempat) baris.push(`Tempat: ${item.tempat}`);
	if (item.peserta) baris.push(`Peserta: ${item.peserta}`);
	if (item.catatan) baris.push(`Catatan: ${item.catatan}`);
	baris.push(`Sumber: ${namaSitus} (${alamatSitus(domain)})`);
	return baris.join('\n');
}
