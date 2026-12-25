// Store reaktif sesi Amanah Cabang khusus aplikasi /app (berbagi sesi Supabase Auth dengan /admin).
// Pengguna umum tetap membuka /app tanpa login; login opsional di Pengaturan membuka kontrol edit langsung.

import { browser } from '$app/env';
import { situs } from '#lib/stores/situs.svelte';
import {
	ambilSesiAmanah,
	keluarAmanah,
	masukAmanah,
	pantauSesiAmanah,
	supabaseTersedia
} from '#lib/supabase/client';
import { tampilUsernameAmanah } from '#lib/supabase/pemetaan';

export const KUNCI_ADMIN_AKTIF = 'qiraati_sidoarjo_admin_aktif';
const KUNCI_PRATINJAU_AMANAH = 'qiraati_amanah_pratinjau_v1';

function setFlagAdmin(aktif: boolean): void {
	if (!browser) return;
	try {
		if (aktif) localStorage.setItem(KUNCI_ADMIN_AKTIF, '1');
		else localStorage.removeItem(KUNCI_ADMIN_AKTIF);
	} catch {
		// Abaikan bila penyimpanan lokal dibatasi
	}
}

class AmanahAppStore {
	aktif = $state(false);
	memeriksa = $state(supabaseTersedia());
	username = $state('');
	surel = $state('');
	readonly modeSupabase = supabaseTersedia();

	private terapkanMasuk(surelAtauUser: string): void {
		const mentah = String(surelAtauUser || '').trim();
		this.aktif = true;
		this.surel = mentah;
		this.username = tampilUsernameAmanah(mentah) || 'Amanah Cabang';
		setFlagAdmin(true);
	}

	private terapkanKeluar(): void {
		this.aktif = false;
		this.surel = '';
		this.username = '';
		setFlagAdmin(false);
	}

	pasang(): () => void {
		if (!browser) return () => {};

		if (!this.modeSupabase) {
			try {
				const tersimpan = localStorage.getItem(KUNCI_PRATINJAU_AMANAH);
				if (tersimpan) {
					this.terapkanMasuk(tersimpan);
				} else {
					this.terapkanKeluar();
				}
			} catch {
				this.terapkanKeluar();
			}
			this.memeriksa = false;
			return () => {};
		}

		let berjalan = true;
		this.memeriksa = true;

		void ambilSesiAmanah().then((sesi) => {
			if (!berjalan) return;
			this.memeriksa = false;
			if (sesi?.user) {
				this.terapkanMasuk(sesi.user.email || '');
				// Muat ulang agar artikel berstatus draf ikut terbaca oleh Amanah
				void situs.muatDariSupabase(true);
			} else {
				this.terapkanKeluar();
			}
		});

		const lepasAuth = pantauSesiAmanah((sesi) => {
			if (!berjalan) return;
			this.memeriksa = false;
			if (sesi?.user) {
				this.terapkanMasuk(sesi.user.email || '');
				void situs.muatDariSupabase(true);
			} else {
				this.terapkanKeluar();
			}
		});

		return () => {
			berjalan = false;
			lepasAuth();
		};
	}

	async masuk(
		masukanUsername: string,
		sandi: string
	): Promise<{ ok: boolean; galat?: string }> {
		const akun = String(masukanUsername || '').trim();
		if (!akun) {
			return { ok: false, galat: 'Isi username terlebih dahulu.' };
		}
		if (!sandi) {
			return { ok: false, galat: 'Isi kata sandi terlebih dahulu.' };
		}

		if (this.modeSupabase) {
			const res = await masukAmanah(akun, sandi);
			if (res.galat || !res.sesi) {
				return {
					ok: false,
					galat: res.galat || 'Username atau kata sandi belum sesuai.'
				};
			}
			this.terapkanMasuk(res.sesi.user.email || akun);
			await situs.muatDariSupabase(true);
			return { ok: true };
		}

		if (sandi.trim() !== 'contoh') {
			return { ok: false, galat: 'Sandi pratinjau lokal adalah "contoh".' };
		}
		try {
			localStorage.setItem(KUNCI_PRATINJAU_AMANAH, akun);
		} catch {
			// Abaikan bila penuh
		}
		this.terapkanMasuk(akun);
		return { ok: true };
	}

	async keluar(): Promise<void> {
		if (this.modeSupabase) {
			await keluarAmanah();
		}
		if (browser) {
			try {
				localStorage.removeItem(KUNCI_PRATINJAU_AMANAH);
			} catch {
				// Abaikan
			}
		}
		this.terapkanKeluar();
		if (this.modeSupabase) {
			await situs.muatDariSupabase(true);
		}
	}
}

export const amanahApp = new AmanahAppStore();
