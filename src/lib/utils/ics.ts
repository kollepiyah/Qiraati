// Pembuat berkas kalender .ics murni.
// Sesuai catatan RENCANA.md: kegiatan beberapa hari yang berjam diekspor sebagai
// acara seharian (VALUE=DATE) dengan jam dicantumkan di bagian keterangan (DESCRIPTION).

import type { AgendaItem } from '#lib/data/konten';
import { alamatSitus } from '#lib/utils/alamat';
import { parseIsoLokal } from '#lib/utils/tanggal';

function escapeIcs(teks: string): string {
	return teks.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

export function buatKontenIcs(item: AgendaItem, domain = ''): string {
	const alamat = alamatSitus(domain);
	const mulai = item.mulai.replace(/-/g, '');
	const akhirDt = parseIsoLokal(item.akhir || item.mulai);
	// DTEND pada format VALUE=DATE bersifat eksklusif (hari setelah tanggal akhir)
	akhirDt.setDate(akhirDt.getDate() + 1);
	const akhir = [
		akhirDt.getFullYear(),
		String(akhirDt.getMonth() + 1).padStart(2, '0'),
		String(akhirDt.getDate()).padStart(2, '0')
	].join('');

	const keterangan = [
		item.jam ? `Jam: ${item.jam}` : '',
		item.peserta ? `Peserta: ${item.peserta}` : '',
		item.catatan || ''
	]
		.filter(Boolean)
		.join('\n');

	return [
		'BEGIN:VCALENDAR',
		'VERSION:2.0',
		`PRODID:-//Qiraati Cabang Sidoarjo//${alamat}//ID`,
		'BEGIN:VEVENT',
		`UID:${item.id}@${alamat}`,
		`DTSTART;VALUE=DATE:${mulai}`,
		`DTEND;VALUE=DATE:${akhir}`,
		`SUMMARY:${escapeIcs(item.judul)}`,
		item.tempat ? `LOCATION:${escapeIcs(item.tempat)}` : '',
		keterangan ? `DESCRIPTION:${escapeIcs(keterangan)}` : '',
		'END:VEVENT',
		'END:VCALENDAR'
	]
		.filter(Boolean)
		.join('\r\n');
}

export function namaBerkasIcs(judul: string): string {
	const bersih = judul
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
	return `${bersih || 'kegiatan-qiraati'}.ics`;
}
