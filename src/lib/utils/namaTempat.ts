// Mengubah koordinat GPS menjadi nama desa/kecamatan/kabupaten (pola Ammu).
// Koordinat dibulatkan ±500 m sebelum ditanyakan dan disimpan lokal per titik bulat
// agar perangkat yang diam tidak mengulang permintaan jaringan.

import { browser } from '$app/env';

const KUNCI = 'qiraati_nama_tempat_v1';
const MAKS_SIMPAN = 30;

export interface NamaTempatHasil {
	desa: string;
	kecamatan: string;
	kabupaten: string;
}

const bulat = (x: number) => Math.round(x * 200) / 200;

function muat(): Record<string, NamaTempatHasil> {
	if (!browser) return {};
	try {
		const o = JSON.parse(localStorage.getItem(KUNCI) || '{}') as unknown;
		return o && typeof o === 'object' ? (o as Record<string, NamaTempatHasil>) : {};
	} catch {
		return {};
	}
}

function simpan(peta: Record<string, NamaTempatHasil>): void {
	if (!browser) return;
	try {
		const kunci = Object.keys(peta);
		while (kunci.length > MAKS_SIMPAN) {
			const tertua = kunci.shift();
			if (tertua) delete peta[tertua];
		}
		localStorage.setItem(KUNCI, JSON.stringify(peta));
	} catch {
		// Abaikan bila penyimpanan lokal penuh
	}
}

export function uraiNominatim(addr: Record<string, unknown> | null | undefined): NamaTempatHasil | null {
	if (!addr || typeof addr !== 'object') return null;
	const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
	const desa = str(addr.village) || str(addr.suburb) || str(addr.hamlet) || str(addr.neighbourhood);
	const kecamatan = str(addr.municipality) || str(addr.city_district) || str(addr.town);
	const kabupaten = (str(addr.county) || str(addr.city)).replace(/^(Kabupaten|Kota)\s+/i, '');
	if (!desa && !kecamatan && !kabupaten) return null;
	return { desa, kecamatan, kabupaten };
}

export function uraiBigDataCloud(j: Record<string, unknown> | null | undefined): NamaTempatHasil | null {
	if (!j || typeof j !== 'object') return null;
	const loc = j.localityInfo as { administrative?: Array<{ adminLevel?: number; name?: string }> } | undefined;
	const adm = Array.isArray(loc?.administrative) ? loc.administrative : [];
	const level = (n: number) => String(adm.find((a) => a.adminLevel === n)?.name || '').trim();
	const kecamatan = level(6) || String(j.locality || '').trim();
	const kabupaten = (level(5) || String(j.city || '').trim()).replace(/^(Kabupaten|Kota)\s+/i, '');
	if (!kecamatan && !kabupaten) return null;
	return { desa: '', kecamatan, kabupaten };
}

async function ambilJson(url: string, ms = 8000): Promise<Record<string, unknown> | null> {
	const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
	const t = ctl ? setTimeout(() => ctl.abort(), ms) : null;
	try {
		const r = await fetch(url, { signal: ctl?.signal, headers: { Accept: 'application/json' } });
		if (!r.ok) return null;
		const json = (await r.json()) as unknown;
		return json && typeof json === 'object' ? (json as Record<string, unknown>) : null;
	} catch {
		return null;
	} finally {
		if (t) clearTimeout(t);
	}
}

export async function cariNamaTempat(lat: number, lon: number): Promise<NamaTempatHasil | null> {
	if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
	const bLat = bulat(lat);
	const bLon = bulat(lon);
	const kunci = `${bLat},${bLon}`;
	const peta = muat();
	if (peta[kunci]) return peta[kunci];

	const nom = await ambilJson(
		`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=14&accept-language=id&lat=${bLat}&lon=${bLon}`
	);
	let hasil = uraiNominatim(nom?.address as Record<string, unknown> | undefined);
	if (!hasil) {
		const bdc = await ambilJson(
			`https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=id&latitude=${bLat}&longitude=${bLon}`
		);
		hasil = uraiBigDataCloud(bdc);
	}
	if (hasil) {
		peta[kunci] = hasil;
		simpan(peta);
	}
	return hasil;
}
