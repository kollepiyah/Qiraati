// Aturan murni pencatatan & pengolahan statistik pengunjung qiraatisidoarjo.com
// (anti-bot, 1 pengunjung unik per hari WIB). Aman untuk Cloudflare Workers, browser, dan Vitest.

import { ALAMAT_TAYANG } from '#lib/utils/alamat';

const POLA_BOT =
	/\b(?:ro)?bot\b|bot\/|googlebot|bingbot|adsbot|facebot|telegrambot|twitterbot|linkedinbot|discordbot|slackbot|applebot|duckduckbot|mj12bot|dotbot|petalbot|bytespider|gptbot|claudebot|ccbot|ahrefsbot|semrushbot|yandexbot|baiduspider|crawl|spider|slurp|mediapartners|bingpreview|facebookexternalhit|whatsapp|pinterest|yandex|semrush|ahrefs|headless|phantom|puppeteer|playwright|selenium|lighthouse|pagespeed|gtmetrix|pingdom|uptimerobot|statuscake|monitor|curl|wget|python|node-fetch|axios|go-http-client|java\/|okhttp|postman|insomnia|vercel|cloudflare-healthchecks/i;

export function adalahBot(userAgent: string): boolean {
	const ua = String(userAgent || '').trim();
	if (!ua || ua.length < 12) return true;
	return POLA_BOT.test(ua);
}

export function adalahPerangkatHp(userAgent: string): boolean {
	return /android|iphone|ipad|ipod|mobile|opera mini|iemobile/i.test(String(userAgent || ''));
}

/** Bersihkan jalur halaman; kembalikan null untuk halaman admin, API, atau aset statis. */
export function normalisasiJalur(mentah: string): string | null {
	const bersih = String(mentah || '').trim().split(/[?#]/)[0] || '/';
	if (!bersih.startsWith('/')) return null;
	if (/^\/(admin|api|_app|favicon|robots|sitemap)(\/|$|\.)/i.test(bersih)) return null;
	if (/\.(png|jpg|jpeg|webp|svg|ico|css|js|mp4|xml|txt|json|map|woff2?)$/i.test(bersih)) return null;
	const tanpaUjung = bersih.length > 1 ? bersih.replace(/\/+$/, '') : '/';
	return tanpaUjung.slice(0, 140);
}

function cocokDomain(host: string, domain: string): boolean {
	return host === domain || host.endsWith('.' + domain);
}

/** Ubah URL perujuk (document.referrer) menjadi label sumber kunjungan yang mudah dibaca. */
export function sumberDariPerujuk(perujuk: string): string {
	const t = String(perujuk || '').trim();
	if (!t) return 'Langsung';
	try {
		const host = new URL(t).hostname.toLowerCase().replace(/^www\./, '');
		if (
			!host ||
			host === ALAMAT_TAYANG ||
			host === 'qiraatisidoarjo.com' ||
			host === 'localhost' ||
			host === '127.0.0.1'
		) {
			return 'Langsung';
		}
		if (cocokDomain(host, 'almanshur.id')) return 'Al Manshur';
		if (cocokDomain(host, 'whatsapp.com') || host === 'wa.me') return 'WhatsApp';
		if (cocokDomain(host, 'instagram.com')) return 'Instagram';
		if (host === 'google.com' || /(^|\.)google\.[a-z.]{2,}$/.test(host)) return 'Google';
		if (cocokDomain(host, 'tiktok.com')) return 'TikTok';
		if (cocokDomain(host, 'facebook.com') || host === 'fb.com') return 'Facebook';
		if (cocokDomain(host, 'threads.net')) return 'Threads';
		if (cocokDomain(host, 'youtube.com') || host === 'youtu.be') return 'YouTube';
		if (
			cocokDomain(host, 't.me') ||
			cocokDomain(host, 'telegram.org') ||
			cocokDomain(host, 'telegram.me')
		) {
			return 'Telegram';
		}
		if (cocokDomain(host, 'bing.com')) return 'Bing';
		if (cocokDomain(host, 'bakafrawi.com')) return 'Bakafrawi';
		return host.slice(0, 40);
	} catch {
		return 'Langsung';
	}
}

/** Pastikan POST /api/kunjungan berasal dari origin situs sendiri agar tidak disalahgunakan lintas situs. */
export function originKunjunganSah(
	originHeader: string | null | undefined,
	refererHeader: string | null | undefined,
	reqOrigin: string,
	siteUrl = 'https://qiraatisidoarjo.com'
): boolean {
	const izin = new Set<string>();
	const tambahOrigin = (raw: string | null | undefined) => {
		const s = String(raw || '').trim();
		if (!s) return;
		try {
			const u = new URL(s);
			izin.add(u.origin.toLowerCase());
			if (u.hostname === 'qiraatisidoarjo.com' || u.hostname === 'www.qiraatisidoarjo.com') {
				izin.add(`${u.protocol}//qiraatisidoarjo.com`);
				izin.add(`${u.protocol}//www.qiraatisidoarjo.com`);
			}
		} catch {
			// Abaikan URL yang tidak valid
		}
	};
	tambahOrigin(reqOrigin);
	tambahOrigin(siteUrl);

	const asal = String(originHeader || '').trim();
	if (asal) {
		try {
			return izin.has(new URL(asal).origin.toLowerCase());
		} catch {
			return false;
		}
	}

	const ref = String(refererHeader || '').trim();
	if (ref) {
		try {
			return izin.has(new URL(ref).origin.toLowerCase());
		} catch {
			return false;
		}
	}

	return false;
}

/** Kembalikan tanggal WIB (Asia/Jakarta, UTC+7) dalam format YYYY-MM-DD. */
export function tanggalWibIso(sekarang = new Date()): string {
	return new Date(sekarang.getTime() + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

export function geserTanggalWib(sekarang: Date, selisihHari: number): string {
	return tanggalWibIso(new Date(sekarang.getTime() + selisihHari * 86400 * 1000));
}

export function formatAngkaId(n: number | null | undefined): string {
	return Math.max(0, Number(n) || 0).toLocaleString('id-ID');
}

export interface BarisKunjunganHarian {
	tanggal: string;
	pengunjung_unik: number;
	tayangan: number;
	perangkat_hp: number;
	perangkat_desktop: number;
}

export interface BarisKunjunganDetail {
	tanggal?: string;
	jalur: string;
	sumber: string;
	tayangan: number;
}

export interface RingkasanInsight {
	hariIniUnik: number;
	hariIniTayangan: number;
	pekanUnik: number;
	pekanTayangan: number;
	bulanUnik: number;
	bulanTayangan: number;
	totalUnik: number;
	totalTayangan: number;
	hp30: number;
	desktop30: number;
	persenHp: number;
	persenDesktop: number;
	trenHarian: Array<{ tanggal: string; label: string; unik: number; tayangan: number }>;
	halamanTeratas: Array<{ jalur: string; tayangan: number }>;
	sumberTeratas: Array<{ sumber: string; tayangan: number }>;
}

const BULAN_SINGKAT = [
	'Jan',
	'Feb',
	'Mar',
	'Apr',
	'Mei',
	'Jun',
	'Jul',
	'Agu',
	'Sep',
	'Okt',
	'Nov',
	'Des'
];

function labelTanggalSingkat(iso: string): string {
	const parts = iso.split('-');
	if (parts.length < 3) return iso;
	const bln = BULAN_SINGKAT[Math.max(0, Math.min(11, parseInt(parts[1]!, 10) - 1))] || '';
	return `${parseInt(parts[2]!, 10)} ${bln}`;
}

/** Olah data harian & rincian menjadi ringkasan analitik siap tampil di Panel Admin. */
export function hitungRingkasanInsight(
	harian: BarisKunjunganHarian[],
	detail: BarisKunjunganDetail[],
	sekarang = new Date()
): RingkasanInsight {
	const tglHariIni = tanggalWibIso(sekarang);
	const tglPekan = geserTanggalWib(sekarang, -6);
	const tglBulan = geserTanggalWib(sekarang, -29);

	let hariIniUnik = 0;
	let hariIniTayangan = 0;
	let pekanUnik = 0;
	let pekanTayangan = 0;
	let bulanUnik = 0;
	let bulanTayangan = 0;
	let totalUnik = 0;
	let totalTayangan = 0;
	let hp30 = 0;
	let desktop30 = 0;

	const petaHarian = new Map<string, { unik: number; tayangan: number }>();

	for (const b of harian) {
		const u = Number(b.pengunjung_unik) || 0;
		const t = Number(b.tayangan) || 0;
		totalUnik += u;
		totalTayangan += t;
		petaHarian.set(b.tanggal, { unik: u, tayangan: t });

		if (b.tanggal >= tglBulan) {
			bulanUnik += u;
			bulanTayangan += t;
			hp30 += Number(b.perangkat_hp) || 0;
			desktop30 += Number(b.perangkat_desktop) || 0;
		}
		if (b.tanggal >= tglPekan) {
			pekanUnik += u;
			pekanTayangan += t;
		}
		if (b.tanggal === tglHariIni) {
			hariIniUnik = u;
			hariIniTayangan = t;
		}
	}

	// Tren 14 hari terakhir termasuk hari kosong = 0 agar grafik batang selalu rapi
	const trenHarian: RingkasanInsight['trenHarian'] = [];
	for (let i = 13; i >= 0; i--) {
		const tgl = geserTanggalWib(sekarang, -i);
		const row = petaHarian.get(tgl);
		trenHarian.push({
			tanggal: tgl,
			label: labelTanggalSingkat(tgl),
			unik: row?.unik || 0,
			tayangan: row?.tayangan || 0
		});
	}

	const petaJalur = new Map<string, number>();
	const petaSumber = new Map<string, number>();
	for (const d of detail) {
		if (d.tanggal && d.tanggal < tglBulan) continue;
		const t = Number(d.tayangan) || 0;
		petaJalur.set(d.jalur, (petaJalur.get(d.jalur) ?? 0) + t);
		petaSumber.set(d.sumber, (petaSumber.get(d.sumber) ?? 0) + t);
	}

	const halamanTeratas = [...petaJalur.entries()]
		.sort((a, b) => b[1] - a[1])
		.slice(0, 8)
		.map(([jalur, tayangan]) => ({ jalur, tayangan }));

	const sumberTeratas = [...petaSumber.entries()]
		.sort((a, b) => b[1] - a[1])
		.slice(0, 8)
		.map(([sumber, tayangan]) => ({ sumber, tayangan }));

	const totalPerangkat = hp30 + desktop30;
	const persenHp = totalPerangkat > 0 ? Math.round((hp30 / totalPerangkat) * 100) : 0;
	const persenDesktop = totalPerangkat > 0 ? 100 - persenHp : 0;

	return {
		hariIniUnik,
		hariIniTayangan,
		pekanUnik,
		pekanTayangan,
		bulanUnik,
		bulanTayangan,
		totalUnik,
		totalTayangan,
		hp30,
		desktop30,
		persenHp,
		persenDesktop,
		trenHarian,
		halamanTeratas,
		sumberTeratas
	};
}
