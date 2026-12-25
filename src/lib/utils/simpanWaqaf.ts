// Aturan simpan tanda waqaf satu halaman, dipakai layar baca dan panel: periksa dulu apakah halaman sudah
// diubah orang lain, gabungkan bila perlu, lalu catat riwayatnya. Pintu ke database disuntikkan agar teruji.

import type { RiwayatWaqafItem, TandaWaqaf } from '#lib/data/waqafBawaan';
import {
	bersihkanDaftarTanda,
	buatEntriRiwayat,
	gabungkanSuntingan,
	hitungDiffWaqafHalaman,
	idRiwayatBaru,
	isiHalamanSama,
	normalisasiHalaman,
	ringkasTeksDiff
} from './waqafAdmin';

/** Keadaan halaman saat terakhir dibaca: patokan untuk mengetahui siapa mengubah apa. */
export interface DasarWaqaf {
	tanda: TandaWaqaf[];
	/** Penanda versi dari database. null = halaman belum ada di sana, undefined = belum pernah dibaca */
	versi?: string | null;
	oleh?: string;
}

export interface BarisHalaman {
	tanda: TandaWaqaf[];
	versi: string;
	oleh: string;
}

/** Satu rangkaian suntingan memakai satu baris riwayat, isinya diperbarui setiap kali tersimpan. */
export interface RangkaianSunting {
	id: string;
	/** Isi halaman saat rangkaian dimulai, untuk menyebut apa saja yang berubah */
	awal: TandaWaqaf[];
	/** Isi yang terakhir berhasil dicatat di riwayat; null = belum tercatat */
	tercatat: TandaWaqaf[] | null;
	/** Keadaan di database yang sudah tergantikan, tetapi belum dipastikan ada di riwayat */
	diganti: DasarWaqaf | null;
}

export interface PintuWaqaf {
	baca(halaman: number): Promise<BarisHalaman | null>;
	/** Mengubah hanya bila versinya masih sama. Hasilnya versi baru, atau null bila tidak ada yang berubah */
	ubah(halaman: number, versiLama: string, isi: BarisHalaman): Promise<string | null>;
	/** null = barisnya sudah lebih dulu dibuat orang lain */
	buat(halaman: number, isi: BarisHalaman): Promise<string | null>;
	/** Isi riwayat terbaru halaman itu; null = belum ada riwayat */
	riwayatTerakhir(halaman: number): Promise<TandaWaqaf[] | null>;
	/** Urut dari yang terlama */
	catat(daftar: Array<{ entri: RiwayatWaqafItem; pada: string }>): Promise<void>;
}

export interface PermintaanSimpan {
	halaman: number;
	dasar: DasarWaqaf;
	tanda: TandaWaqaf[];
	oleh: string;
	catatan: string;
	/** Panel berhenti dan memberi tahu dulu; layar baca mengikuti yang terbaru lalu mengabarkan */
	saatBentrok: 'berhenti' | 'ikutiTerbaru';
	rangkaian: RangkaianSunting;
}

export type HasilSimpan =
	| {
			jenis: 'tersimpan';
			dasar: DasarWaqaf;
			rangkaian: RangkaianSunting;
			/** Orang yang suntingannya ikut tergabung; kosong bila tidak ada */
			olehLain: string;
			/** Jumlah tanda saya yang mengalah karena orang lain sudah mengubahnya */
			mengalah: number;
			/** Baris riwayat yang baru dicatat, terbaru di depan */
			entri: RiwayatWaqafItem[];
			galatRiwayat: string;
	  }
	| {
			jenis: 'bentrok';
			dasar: DasarWaqaf;
			/** Suntingan saya di atas keadaan terbaru, siap diterbitkan bila memang itu yang diinginkan */
			gabungan: TandaWaqaf[];
			olehLain: string;
			jumlah: number;
	  }
	| { jenis: 'galat'; galat: string };

/** Kiriman yang jawabannya hilang di jalan: bisa sudah masuk, bisa belum. */
export type KirimanMenggantung = Map<number, { kiriman: BarisHalaman; sebelum: DasarWaqaf }>;

const MAKS_PUTARAN = 4;
const DITOLAK = 'Akun Anda belum terdaftar sebagai Amanah Cabang aktif untuk menyimpan perubahan ini.';

/** Selalu naik walau jam perangkat keliru: versi kembar membuat suntingan orang lain tidak terlihat. */
export function versiBerikut(versiLama: string | null | undefined, kini: number): string {
	const lama = Date.parse(versiLama ?? '');
	return new Date(Number.isNaN(lama) ? kini : Math.max(kini, lama + 1)).toISOString();
}

/** Jawaban yang datang terlambat bisa membawa isi yang sudah tergantikan. */
export function sudahTergantikan(dasar: DasarWaqaf, dikenal: DasarWaqaf | undefined): boolean {
	if (!dikenal?.versi) return false;
	return !(Date.parse(dasar.versi ?? '') >= Date.parse(dikenal.versi));
}

export function mulaiRangkaian(
	halaman: number,
	awal: TandaWaqaf[],
	diganti: DasarWaqaf | null = null
): RangkaianSunting {
	return { id: idRiwayatBaru(halaman), awal, tercatat: null, diganti };
}

function pesanGalat(err: unknown): string {
	return err instanceof Error && err.message ? err.message : 'Perubahan belum tersimpan. Coba lagi.';
}

export async function simpanHalamanWaqaf(
	minta: PermintaanSimpan,
	pintu: PintuWaqaf,
	menggantung: KirimanMenggantung,
	kini: () => number = Date.now
): Promise<HasilSimpan> {
	try {
		return await tulisHalaman(minta, pintu, menggantung, kini);
	} catch (err) {
		return { jenis: 'galat', galat: pesanGalat(err) };
	}
}

async function tulisHalaman(
	minta: PermintaanSimpan,
	pintu: PintuWaqaf,
	menggantung: KirimanMenggantung,
	kini: () => number
): Promise<HasilSimpan> {
	const halaman = normalisasiHalaman(minta.halaman);
	let dasar: DasarWaqaf = { ...minta.dasar, tanda: bersihkanDaftarTanda(minta.dasar.tanda) };
	let isi = bersihkanDaftarTanda(minta.tanda);
	const rangkaian = { ...minta.rangkaian };
	let olehLain = '';
	let mengalah = 0;

	const selesai = async (): Promise<HasilSimpan> => ({
		jenis: 'tersimpan',
		dasar,
		olehLain,
		mengalah,
		...(await catatRangkaian(minta, rangkaian, dasar, pintu, kini))
	});

	for (let putaran = 0; putaran < MAKS_PUTARAN; putaran += 1) {
		let gantung = menggantung.get(halaman);
		let ditolak = false;

		if (dasar.versi !== undefined && !gantung) {
			if (isiHalamanSama(dasar.tanda, isi)) return selesai();

			const kiriman = { tanda: isi, versi: versiBerikut(dasar.versi, kini()), oleh: minta.oleh };
			const kirimanIni = { kiriman, sebelum: dasar };
			menggantung.set(halaman, kirimanIni);
			const versiBaru =
				dasar.versi === null
					? await pintu.buat(halaman, kiriman)
					: await pintu.ubah(halaman, dasar.versi, kiriman);
			menggantung.delete(halaman);
			if (versiBaru) {
				rangkaian.diganti ??= dasar;
				dasar = { ...kiriman, versi: versiBaru };
				return selesai();
			}
			ditolak = true;
			// Peramban bisa mengulang kiriman sendiri: yang kedua ditolak karena yang pertama sudah masuk
			gantung = kirimanIni;
		}

		const terbaru = await pintu.baca(halaman);
		menggantung.delete(halaman);

		if (!terbaru) {
			// Barisnya belum ada, jadi tidak ada suntingan orang lain yang perlu dijaga
			dasar = { tanda: dasar.tanda, versi: null };
			continue;
		}
		if (
			gantung &&
			Date.parse(gantung.kiriman.versi) === Date.parse(terbaru.versi) &&
			isiHalamanSama(gantung.kiriman.tanda, terbaru.tanda)
		) {
			// Kiriman yang jawabannya hilang ternyata sudah masuk: itu suntingan saya sendiri
			rangkaian.diganti ??= gantung.sebelum;
			dasar = terbaru;
			continue;
		}
		if (terbaru.versi === dasar.versi) {
			// Aturan akses menolak tanpa galat: tidak ada baris berubah padahal versinya masih sama
			if (ditolak) return { jenis: 'galat', galat: DITOLAK };
			continue;
		}

		const gabung = gabungkanSuntingan(dasar.tanda, isi, terbaru.tanda, 'terbaru');
		if (!isiHalamanSama(dasar.tanda, terbaru.tanda)) olehLain = terbaru.oleh || 'amanah lain';
		if (gabung.bentrok.length > 0 && minta.saatBentrok === 'berhenti') {
			return {
				jenis: 'bentrok',
				dasar: terbaru,
				gabungan: gabungkanSuntingan(dasar.tanda, isi, terbaru.tanda, 'saya').tanda,
				olehLain,
				jumlah: gabung.bentrok.length
			};
		}
		mengalah += gabung.bentrok.length;
		rangkaian.awal = gabungkanSuntingan(
			dasar.tanda,
			rangkaian.awal,
			terbaru.tanda,
			'saya'
		).tanda;
		isi = gabung.tanda;
		dasar = terbaru;
	}
	return {
		jenis: 'galat',
		galat: 'Halaman ini sedang disunting beberapa orang sekaligus. Coba simpan lagi.'
	};
}

/** Riwayat yang gagal dicatat tidak membatalkan simpan, tetapi harus dilaporkan agar bisa diulang. */
async function catatRangkaian(
	minta: PermintaanSimpan,
	rangkaian: RangkaianSunting,
	dasar: DasarWaqaf,
	pintu: PintuWaqaf,
	kini: () => number
): Promise<{ rangkaian: RangkaianSunting; entri: RiwayatWaqafItem[]; galatRiwayat: string }> {
	const halaman = normalisasiHalaman(minta.halaman);
	const { awal, tercatat, diganti } = rangkaian;
	const sudahSesuai = isiHalamanSama(tercatat ?? awal, dasar.tanda);
	if (sudahSesuai && (!diganti || isiHalamanSama(diganti.tanda, dasar.tanda))) {
		return { rangkaian: { ...rangkaian, diganti: null }, entri: [], galatRiwayat: '' };
	}

	const waktuSimpan = Date.parse(dasar.versi ?? '') || kini();
	const daftar: Array<{ entri: RiwayatWaqafItem; pada: string }> = [];
	try {
		// Yang digantikan harus bisa dikembalikan, siapa pun yang membuatnya dan dari layar mana pun
		if (
			diganti?.versi &&
			diganti.tanda.length > 0 &&
			!(tercatat && isiHalamanSama(tercatat, diganti.tanda))
		) {
			const waktuDiganti = Date.parse(diganti.versi) || waktuSimpan - 1;
			const terakhir = await pintu.riwayatTerakhir(halaman);
			if (!terakhir || !isiHalamanSama(terakhir, diganti.tanda)) {
				daftar.push({
					entri: buatEntriRiwayat({
						// Id dari versinya: diulang berapa kali pun, keadaan yang sama tercatat sekali
						id: `awal-${halaman}-${waktuDiganti.toString(36)}`,
						halaman,
						oleh: diganti.oleh ?? '',
						ringkas: 'Keadaan sebelum disunting',
						catatan: 'Dicatat otomatis supaya bisa dikembalikan.',
						snapshot: diganti.tanda,
						kini: waktuDiganti
					}),
					pada: new Date(waktuSimpan - 1).toISOString()
				});
			}
		}
		daftar.push({
			entri: buatEntriRiwayat({
				id: rangkaian.id,
				halaman,
				oleh: minta.oleh,
				ringkas:
					ringkasTeksDiff(hitungDiffWaqafHalaman(awal, dasar.tanda)) || 'Dikembalikan seperti semula',
				catatan: minta.catatan,
				snapshot: dasar.tanda,
				kini: kini()
			}),
			pada: new Date(waktuSimpan).toISOString()
		});
		await pintu.catat(daftar);
		return {
			rangkaian: { ...rangkaian, tercatat: dasar.tanda, diganti: null },
			entri: daftar.map((d) => d.entri).reverse(),
			galatRiwayat: ''
		};
	} catch (err) {
		return { rangkaian, entri: [], galatRiwayat: pesanGalat(err) };
	}
}
