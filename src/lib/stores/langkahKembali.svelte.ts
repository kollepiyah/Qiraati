// Satu pembantu tombol Kembali HP untuk semua lembar, dialog, dan foto besar. Komponen cukup menulis:
//   tutupDenganKembali(() => lembarBuka, () => (lembarBuka = false));
// Aturan hitungannya ada di utils/langkahKembali.ts.

import { tick, untrack } from 'svelte';
import { goto } from '$app/navigation';
import { navigating, page } from '$app/state';
import {
	aksiRiwayat,
	bukaLapisan,
	ikutiRiwayat,
	kedalamanTercatat,
	tutupLapisan,
	TUMPUKAN_KOSONG
} from '#lib/utils/langkahKembali';

/** Mundur ditunda sebentar: lembar pengganti bisa memakai langkah yang sama, dan ketukan tautan tidak terpotong. */
const JEDA_MUNDUR_MS = 90;
/** Batas menunggu peramban selesai mundur, supaya antrean tidak macet kalau langkahnya ternyata tidak ada. */
const BATAS_MENDARAT_MS = 500;

let tumpukan = TUMPUKAN_KOSONG;
let nomorTerakhir = 0;
let sudahDipantau = false;
let mendarat: (() => void) | null = null;
// Riwayat peramban tidak serentak, jadi perubahannya dikerjakan satu per satu
let antrean: Promise<unknown> = Promise.resolve();
const penutup = new Map<number, () => void>();

/**
 * Selama `terbuka()` bernilai true, tombol Kembali memanggil `tutup()` dan layar tidak ditinggalkan.
 * Panggil saat komponen dibuat. `tutup` boleh menolak dengan tidak menutup apa-apa.
 */
export function tutupDenganKembali(terbuka: () => boolean, tutup: () => void): void {
	const sedangTerbuka = $derived(terbuka());
	$effect(() => {
		pantauRiwayat();
		if (!sedangTerbuka) return;
		const nomor = ++nomorTerakhir;
		penutup.set(nomor, tutup);
		tumpukan = bukaLapisan(tumpukan, nomor);
		selaraskan();
		return () => {
			penutup.delete(nomor);
			tumpukan = tutupLapisan(tumpukan, nomor);
			selaraskan();
		};
	});
}

/**
 * Ganti alamat tanpa menambah langkah riwayat. Langkah lapisan dilepas dulu: kalau langkah itu yang diganti,
 * tombol Kembali mendarat di alamat lama sementara isi layarnya tetap yang baru.
 */
export function gantiAlamat(url: string): Promise<void> {
	if (kedalamanTercatat(page.state) === 0) return goto(url, { replace: true });
	return antre(async () => {
		const sisa = kedalamanTercatat(page.state);
		tumpukan = { ...tumpukan, terikat: 0 };
		if (sisa > 0) await mundur(sisa);
		await goto(url, { replace: true });
	});
}

function antre(kerja: () => Promise<void>): Promise<void> {
	const hasil = antrean.then(kerja);
	antrean = hasil.catch(() => {});
	return hasil;
}

function pantauRiwayat(): void {
	if (sudahDipantau) return;
	sudahDipantau = true;
	$effect.root(() => {
		$effect(() => {
			const kedalaman = kedalamanTercatat(page.state);
			untrack(() => {
				const { tumpukan: baru, ditutup } = ikutiRiwayat(tumpukan, kedalaman);
				tumpukan = baru;
				for (const nomor of ditutup) penutup.get(nomor)?.();
				mendarat?.();
				selaraskan();
			});
		});
		// Pindah halaman yang selesai atau batal bisa menyisakan langkah yang tadi ditunda
		$effect(() => {
			if (!navigating.to) selaraskan();
		});
	});
}

function selaraskan(): void {
	antre(async () => {
		await tick();
		let aksi = aksiRiwayat(tumpukan, kedalamanTercatat(page.state));
		if (aksi.jenis === 'mundur') {
			await new Promise((lanjut) => setTimeout(lanjut, JEDA_MUNDUR_MS));
			aksi = aksiRiwayat(tumpukan, kedalamanTercatat(page.state));
		}
		// Menyentuh riwayat sekarang akan membatalkan halaman yang sedang dibuka pengguna
		if (navigating.to) return;
		if (aksi.jenis === 'mundur') await mundur(aksi.langkah);
		else if (aksi.jenis === 'catat') await catat(aksi.kedalaman);
		else tumpukan = ikutiRiwayat(tumpukan, kedalamanTercatat(page.state)).tumpukan;
	}).catch(() => {
		// Perpindahan halaman lain mendahului; keadaan terbarunya diperiksa lagi oleh pemantau
	});
}

/** `persistState`: sesudah aplikasi dimuat ulang, langkah sisa tetap dikenali lalu dibuang. */
function catat(kedalaman: number): Promise<void> {
	return goto(location.href, {
		shallow: true,
		state: { lapisan: kedalaman },
		persistState: true
	});
}

function mundur(langkah: number): Promise<void> {
	return new Promise((selesai) => {
		const batas = setTimeout(selesai, BATAS_MENDARAT_MS);
		mendarat = () => {
			mendarat = null;
			clearTimeout(batas);
			selesai();
		};
		history.go(-langkah);
	});
}
