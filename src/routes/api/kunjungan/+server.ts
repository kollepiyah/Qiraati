// Endpoint analitik pengunjung qiraatisidoarjo.com (mengikuti pola aman almanshur.id).
// Kunjungan produksi dicatat lewat RPC Supabase; pengujian di localhost/127.0.0.1 tetap
// disimpan di memori lokal agar tidak pernah mengotori statistik pengunjung produksi.

import type { RequestHandler } from './$types';
import {
	adalahBot,
	adalahPerangkatHp,
	hitungRingkasanInsight,
	normalisasiJalur,
	originKunjunganSah,
	sumberDariPerujuk,
	tanggalWibIso,
	type BarisKunjunganDetail,
	type BarisKunjunganHarian
} from '#lib/utils/kunjungan';
import { buatSupabaseServer, supabaseTersedia } from '#lib/supabase/client';

const BATAS_LAJU_MS = 60_000;
const BATAS_LAJU_MAKS = 30;
const catatanLajuIp = new Map<string, { mulai: number; hitung: number }>();

// Penyimpan cadangan untuk localhost atau saat migrasi SQL Supabase belum dijalankan
const memoriHarian = new Map<string, BarisKunjunganHarian>();
const memoriDetail = new Map<string, BarisKunjunganDetail>();
const memoriSidik = new Set<string>();

function adalahHostLokal(hostname: string): boolean {
	return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
}

function ekstrakBearerToken(authHeader: string | null): string | undefined {
	if (!authHeader) return undefined;
	const cocok = authHeader.match(/^Bearer\s+(.+)$/i);
	return cocok?.[1]?.trim() || undefined;
}

function lewatiBatasLaju(ip: string, sekarangMs = Date.now()): boolean {
	if (catatanLajuIp.size > 500) {
		for (const [k, v] of catatanLajuIp) {
			if (sekarangMs - v.mulai > BATAS_LAJU_MS) catatanLajuIp.delete(k);
		}
	}
	const entri = catatanLajuIp.get(ip);
	if (!entri || sekarangMs - entri.mulai > BATAS_LAJU_MS) {
		catatanLajuIp.set(ip, { mulai: sekarangMs, hitung: 1 });
		return false;
	}
	entri.hitung += 1;
	return entri.hitung > BATAS_LAJU_MAKS;
}

async function buatSidikHarian(
	tanggal: string,
	ip: string,
	ua: string,
	garam: string
): Promise<string> {
	const bahan = new TextEncoder().encode(`${tanggal}|${ip}|${ua}|${garam}`);
	const buf = await crypto.subtle.digest('SHA-256', bahan);
	return Array.from(new Uint8Array(buf))
		.map((b) => b.toString(16).padStart(2, '0'))
		.join('')
		.slice(0, 32);
}

function catatKeMemoriLokal(params: {
	tanggal: string;
	sidik: string;
	jalur: string;
	sumber: string;
	hp: boolean;
}): { unikBaru: boolean } {
	const kunciSidik = `${params.tanggal}|${params.sidik}`;
	const unikBaru = !memoriSidik.has(kunciSidik);
	if (unikBaru) {
		if (memoriSidik.size > 5000) memoriSidik.clear();
		memoriSidik.add(kunciSidik);
	}

	const baris = memoriHarian.get(params.tanggal) ?? {
		tanggal: params.tanggal,
		pengunjung_unik: 0,
		tayangan: 0,
		perangkat_hp: 0,
		perangkat_desktop: 0
	};
	baris.tayangan += 1;
	if (unikBaru) {
		baris.pengunjung_unik += 1;
		if (params.hp) baris.perangkat_hp += 1;
		else baris.perangkat_desktop += 1;
	}
	memoriHarian.set(params.tanggal, baris);

	const kunciDetail = `${params.tanggal}|${params.jalur}|${params.sumber}`;
	const det = memoriDetail.get(kunciDetail) ?? {
		tanggal: params.tanggal,
		jalur: params.jalur,
		sumber: params.sumber,
		tayangan: 0
	};
	det.tayangan += 1;
	memoriDetail.set(kunciDetail, det);

	return { unikBaru };
}

function ambilRingkasanMemori() {
	const harian = [...memoriHarian.values()].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
	const detail = [...memoriDetail.values()];
	return hitungRingkasanInsight(harian, detail, new Date());
}

/** GET /api/kunjungan — ringkasan publik untuk lencana footer, atau ?rinci=1 untuk dashboard admin. */
export const GET: RequestHandler = async ({ request, url }) => {
	const rinci = url.searchParams.get('rinci') === '1';

	if (rinci) {
		const token = ekstrakBearerToken(request.headers.get('authorization'));
		if (supabaseTersedia() && token) {
			const sb = buatSupabaseServer(token);
			if (sb) {
				try {
					const batasDetail = new Date(Date.now() - 35 * 86_400_000).toISOString().slice(0, 10);
					const [resHarian, resDetail] = await Promise.all([
						sb
							.from('web_kunjungan_harian')
							.select('tanggal, pengunjung_unik, tayangan, perangkat_hp, perangkat_desktop')
							.order('tanggal', { ascending: true }),
						sb
							.from('web_kunjungan_detail')
							.select('tanggal, jalur, sumber, tayangan')
							.gte('tanggal', batasDetail)
					]);

					if (!resHarian.error && !resDetail.error) {
						const ringkasanDb = hitungRingkasanInsight(
							(resHarian.data as BarisKunjunganHarian[] | null) ?? [],
							(resDetail.data as BarisKunjunganDetail[] | null) ?? [],
							new Date()
						);
						return Response.json(
							{
								ok: true,
								sumberData: 'supabase',
								ringkasan: ringkasanDb
							},
							{ headers: { 'Cache-Control': 'no-store' } }
						);
					}
				} catch {
					// Jatuh ke memori lokal bila jaringan atau migrasi belum siap
				}
			}
		}

		return Response.json(
			{
				ok: true,
				sumberData: 'memori_lokal',
				ringkasan: ambilRingkasanMemori()
			},
			{ headers: { 'Cache-Control': 'no-store' } }
		);
	}

	// Ringkasan publik untuk lencana footer
	if (supabaseTersedia() && !adalahHostLokal(url.hostname)) {
		const sb = buatSupabaseServer();
		if (sb) {
			try {
				const { data, error } = await sb.rpc('web_ringkasan_pengunjung_publik', {
					p_tanggal: tanggalWibIso(new Date())
				});
				if (!error && data && typeof data === 'object') {
					const r = data as { hari_ini?: number; total?: number; total_tayangan?: number };
					return Response.json(
						{
							ok: true,
							sumberData: 'supabase',
							hariIni: Number(r.hari_ini) || 0,
							total: Number(r.total) || 0,
							totalTayangan: Number(r.total_tayangan) || 0
						},
						{ headers: { 'Cache-Control': 'no-store' } }
					);
				}
			} catch {
				// Jatuh ke memori lokal bila RPC belum terpasang
			}
		}
	}

	const ringkasan = ambilRingkasanMemori();
	return Response.json(
		{
			ok: true,
			sumberData: 'memori_lokal',
			hariIni: ringkasan.hariIniUnik,
			total: ringkasan.totalUnik,
			totalTayangan: ringkasan.totalTayangan
		},
		{ headers: { 'Cache-Control': 'no-store' } }
	);
};

/** POST /api/kunjungan — catat kunjungan manusia asli (anti-bot, 1 unik/hari WIB). */
export const POST: RequestHandler = async ({ request, url }) => {
	const siteUrl = 'https://qiraatisidoarjo.com';

	if (
		!originKunjunganSah(
			request.headers.get('origin'),
			request.headers.get('referer'),
			url.origin,
			siteUrl
		)
	) {
		return Response.json({ ok: false, dicatat: false }, { status: 403 });
	}

	try {
		const ua = request.headers.get('user-agent') ?? '';
		if (adalahBot(ua)) {
			return Response.json({ ok: true, dicatat: false });
		}

		const ip =
			request.headers.get('cf-connecting-ip') ||
			(request.headers.get('x-forwarded-for') || '').split(',')[0]?.trim() ||
			request.headers.get('x-real-ip') ||
			'127.0.0.1';

		if (lewatiBatasLaju(ip)) {
			return Response.json({ ok: false, dicatat: false }, { status: 429 });
		}

		const body = (await request.json().catch(() => ({}))) as {
			jalur?: string;
			perujuk?: string;
		};
		const jalur = normalisasiJalur(typeof body.jalur === 'string' ? body.jalur : '/');
		if (!jalur) {
			return Response.json({ ok: true, dicatat: false });
		}

		const tanggal = tanggalWibIso(new Date());
		const sidik = await buatSidikHarian(tanggal, ip, ua, 'qiraati-sidoarjo-web-v1');
		const sumber = sumberDariPerujuk(typeof body.perujuk === 'string' ? body.perujuk : '');
		const hp = adalahPerangkatHp(ua);

		// Penjaga pengujian lokal: jangan pernah menulis kunjungan localhost ke database produksi
		if (supabaseTersedia() && !adalahHostLokal(url.hostname)) {
			const sb = buatSupabaseServer();
			if (sb) {
				try {
					const { data, error } = await sb.rpc('web_catat_kunjungan', {
						p_tanggal: tanggal,
						p_sidik: sidik,
						p_jalur: jalur,
						p_sumber: sumber,
						p_hp: hp
					});
					if (!error) {
						const unikBaru = Boolean((data as { unik_baru?: boolean } | null)?.unik_baru);
						return Response.json({
							ok: true,
							dicatat: true,
							unikBaru,
							sumberData: 'supabase'
						});
					}
				} catch {
					// Jatuh ke memori lokal bila migrasi belum dijalankan
				}
			}
		}

		const hasil = catatKeMemoriLokal({ tanggal, sidik, jalur, sumber, hp });

		return Response.json({
			ok: true,
			dicatat: true,
			unikBaru: hasil.unikBaru,
			sumberData: 'memori_lokal'
		});
	} catch {
		return Response.json({ ok: false, dicatat: false }, { status: 200 });
	}
};
