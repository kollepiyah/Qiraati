// Store tunggal reaktif Svelte 5 untuk seluruh aplikasi /app i-Qiraati (tanpa login).
// Menyimpan tema Qahwa, lokasi & metode jadwal sholat, filter Korcam kalender,
// serta ukuran teks tafsir di perangkat lokal tanpa menyentuh server.

import { browser } from '$app/env';
import { keIsoLokal } from '#lib/utils/tanggal';
import { cariNamaTempat } from '#lib/utils/namaTempat';
import {
	detikMenuju,
	formatHitungMundur,
	hitungWaktuSholat,
	korcamDariLokasi,
	labelZonaWaktu,
	LOKASI_BAWAAN,
	METODE,
	METODE_BAWAAN,
	namaTempatPanjang,
	pakaiTitikBaru,
	waktuBerikutnya,
	type HasilJadwalSholat,
	type KotaManual,
	type LokasiSholat,
	type MetodeSholatKey
} from '#lib/utils/waktuSholat';

export type PilihanTemaApp = 'otomatis' | 'gelap' | 'terang';
export type UkuranTafsirApp = 'kecil' | 'sedang' | 'besar';
export type ModeWilayahKalender = 'wilayah' | 'semua';

const KUNCI_PREF = 'qiraati_app_preferensi_v1';
const JEDA_OTOMATIS_MS = 30 * 60 * 1000;

interface SimpananPref {
	tema?: PilihanTemaApp;
	metode?: MetodeSholatKey;
	metodeDipilih?: boolean;
	lokasiOtomatis?: boolean;
	lokasi?: LokasiSholat;
	filterWilayahKalender?: ModeWilayahKalender;
	ukuranTafsir?: UkuranTafsirApp;
}

function bacaSimpanan(): SimpananPref {
	if (!browser) return {};
	try {
		const o = JSON.parse(localStorage.getItem(KUNCI_PREF) || '{}') as unknown;
		return o && typeof o === 'object' ? (o as SimpananPref) : {};
	} catch {
		return {};
	}
}

class AppGuruStore {
	tema = $state<PilihanTemaApp>('gelap');
	temaSistem = $state<'gelap' | 'terang'>('gelap');
	metode = $state<MetodeSholatKey>(METODE_BAWAAN);
	metodeDipilih = $state(false);
	lokasiOtomatis = $state(true);
	lokasi = $state<LokasiSholat>({ ...LOKASI_BAWAAN });
	filterWilayahKalender = $state<ModeWilayahKalender>('wilayah');
	ukuranTafsir = $state<UkuranTafsirApp>('sedang');

	memuatLokasi = $state(false);
	galatLokasi = $state('');
	sekarang = $state<Date>(new Date());
	sudahMuat = $state(false);

	private _mencariNama = false;
	private _pemakai = 0;
	private _detak: ReturnType<typeof setInterval> | null = null;
	private _onVis: (() => void) | null = null;
	private _mediaQuery: MediaQueryList | null = null;
	private _onMedia: ((e: MediaQueryListEvent) => void) | null = null;

	temaAktual = $derived<'gelap' | 'terang'>(
		this.tema === 'otomatis' ? this.temaSistem : this.tema
	);

	korcamAktif = $derived<string | null>(korcamDariLokasi(this.lokasi));
	labelLokasi = $derived<string>(namaTempatPanjang(this.lokasi));
	hariIni = $derived<string>(keIsoLokal(this.sekarang));
	tzJam = $derived<number>(-this.sekarang.getTimezoneOffset() / 60);
	zonaWaktu = $derived<string>(labelZonaWaktu(this.tzJam));

	jadwalHariIni = $derived<HasilJadwalSholat>(this.jadwalTanggal(this.hariIni));
	jadwalBesok = $derived.by<HasilJadwalSholat>(() => {
		const b = new Date(this.sekarang);
		b.setDate(b.getDate() + 1);
		return this.jadwalTanggal(keIsoLokal(b));
	});

	menitSekarang = $derived<number>(
		this.sekarang.getHours() * 60 + this.sekarang.getMinutes()
	);

	berikutnya = $derived(
		waktuBerikutnya(this.jadwalHariIni, this.menitSekarang, this.jadwalBesok)
	);

	detikSisa = $derived<number>(detikMenuju(this.berikutnya, this.sekarang));
	teksHitungMundur = $derived<string>(formatHitungMundur(this.detikSisa));

	geolokasiTersedia(): boolean {
		return browser && typeof navigator !== 'undefined' && Boolean(navigator.geolocation);
	}

	jadwalTanggal(tanggalIso: string): HasilJadwalSholat {
		const [y, m, d] = tanggalIso.split('-').map(Number);
		const tz = -new Date(y || 2026, (m || 1) - 1, d || 1, 12).getTimezoneOffset() / 60;
		return hitungWaktuSholat({
			tanggal: tanggalIso,
			lat: this.lokasi.lat,
			lon: this.lokasi.lon,
			tz,
			metode: this.metode
		});
	}

	muatDariPeramban(): void {
		if (!browser || this.sudahMuat) return;
		const awal = bacaSimpanan();
		if (awal.tema === 'otomatis' || awal.tema === 'gelap' || awal.tema === 'terang') {
			this.tema = awal.tema;
		}
		this.metodeDipilih = Boolean(awal.metodeDipilih && awal.metode && METODE[awal.metode]);
		if (this.metodeDipilih && awal.metode) {
			this.metode = awal.metode;
		}
		if (typeof awal.lokasiOtomatis === 'boolean') {
			this.lokasiOtomatis = awal.lokasiOtomatis;
		}
		if (
			awal.lokasi &&
			Number.isFinite(awal.lokasi.lat) &&
			Number.isFinite(awal.lokasi.lon)
		) {
			this.lokasi =
				awal.lokasi.sumber === 'bawaan'
					? { ...awal.lokasi, ...LOKASI_BAWAAN }
					: { ...awal.lokasi };
		}
		if (awal.filterWilayahKalender === 'wilayah' || awal.filterWilayahKalender === 'semua') {
			this.filterWilayahKalender = awal.filterWilayahKalender;
		}
		if (
			awal.ukuranTafsir === 'kecil' ||
			awal.ukuranTafsir === 'sedang' ||
			awal.ukuranTafsir === 'besar'
		) {
			this.ukuranTafsir = awal.ukuranTafsir;
		}
		this.sudahMuat = true;
	}

	private simpan(): void {
		if (!browser) return;
		try {
			const payload: SimpananPref = {
				tema: this.tema,
				metode: this.metode,
				metodeDipilih: this.metodeDipilih,
				lokasiOtomatis: this.lokasiOtomatis,
				lokasi: $state.snapshot(this.lokasi),
				filterWilayahKalender: this.filterWilayahKalender,
				ukuranTafsir: this.ukuranTafsir
			};
			localStorage.setItem(KUNCI_PREF, JSON.stringify(payload));
		} catch {
			// Abaikan bila penyimpanan perangkat penuh
		}
	}

	/** Mengaktifkan detak hitung mundur, tema sistem, dan penyegaran lokasi bila izin sudah ada. */
	pasang(): () => void {
		if (!browser) return () => {};
		this.muatDariPeramban();
		this._pemakai += 1;

		if (this._pemakai === 1) {
			if (typeof window.matchMedia === 'function') {
				this._mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
				this.temaSistem = this._mediaQuery.matches ? 'gelap' : 'terang';
				this._onMedia = (e: MediaQueryListEvent) => {
					this.temaSistem = e.matches ? 'gelap' : 'terang';
				};
				this._mediaQuery.addEventListener?.('change', this._onMedia);
			}

			this.sekarang = new Date();
			this._detak = setInterval(() => {
				if (!document.hidden) this.sekarang = new Date();
			}, 1000);

			this._onVis = () => {
				if (document.hidden) return;
				this.sekarang = new Date();
				void this.perbaruiLokasi({ paksa: false });
			};
			document.addEventListener('visibilitychange', this._onVis);

			void this.perbaruiLokasi({ paksa: false });
			void this.lengkapiNamaTempat();
		}

		return () => {
			this._pemakai = Math.max(0, this._pemakai - 1);
			if (this._pemakai === 0) {
				if (this._detak) {
					clearInterval(this._detak);
					this._detak = null;
				}
				if (this._onVis) {
					document.removeEventListener('visibilitychange', this._onVis);
					this._onVis = null;
				}
				if (this._mediaQuery && this._onMedia) {
					this._mediaQuery.removeEventListener?.('change', this._onMedia);
					this._mediaQuery = null;
					this._onMedia = null;
				}
			}
		};
	}

	private async izinSudahAda(): Promise<boolean | null> {
		try {
			const perm = await navigator.permissions?.query?.({ name: 'geolocation' as PermissionName });
			if (!perm) return null;
			if (perm.state === 'granted') return true;
			if (perm.state === 'denied') return false;
			return false;
		} catch {
			return null;
		}
	}

	/**
	 * Memperbarui titik GPS. `paksa: false` hanya jalan bila izin sudah pernah diberikan
	 * sehingga membuka Beranda tidak langsung memunculkan dialog izin lokasi.
	 */
	async perbaruiLokasi({ paksa = false }: { paksa?: boolean } = {}): Promise<boolean> {
		if (!this.geolokasiTersedia() || this.memuatLokasi) return false;
		if (!paksa) {
			if (!this.lokasiOtomatis) return false;
			if (this.lokasi.sumber === 'kota') return false;
			const izin = await this.izinSudahAda();
			if (izin === false || (izin === null && this.lokasi.sumber !== 'gps')) return false;
			const terakhir = Date.parse(this.lokasi.diperbarui || '');
			if (this.lokasi.sumber === 'gps' && terakhir && Date.now() - terakhir < JEDA_OTOMATIS_MS) {
				return false;
			}
			if (this.memuatLokasi) return false;
		}

		this.memuatLokasi = true;
		this.galatLokasi = '';
		try {
			const baca = (teliti: boolean) =>
				new Promise<GeolocationPosition>((ok, gagal) =>
					navigator.geolocation.getCurrentPosition(ok, gagal, {
						enableHighAccuracy: teliti,
						timeout: 20000,
						maximumAge: paksa ? 0 : 10 * 60 * 1000
					})
				);

			const pos = await baca(paksa).catch((e: GeolocationPositionError) =>
				paksa && e?.code === 3 ? baca(false) : Promise.reject(e)
			);
			const baru = {
				lat: Math.round(pos.coords.latitude * 1e4) / 1e4,
				lon: Math.round(pos.coords.longitude * 1e4) / 1e4
			};
			const akurasi = Number.isFinite(pos.coords.accuracy) ? Math.round(pos.coords.accuracy) : null;
			const lama = this.lokasi;
			const pindah = pakaiTitikBaru({ lama, baru, paksa });
			this.lokasi = {
				...(pindah ? baru : { lat: lama.lat, lon: lama.lon }),
				akurasi,
				nama: 'Lokasi HP',
				desa: pindah ? '' : lama.desa || '',
				kecamatan: pindah ? '' : lama.kecamatan || '',
				kabupaten: pindah ? '' : lama.kabupaten || '',
				sumber: 'gps',
				diperbarui: new Date().toISOString()
			};
			if (paksa) this.lokasiOtomatis = true;
			this.simpan();
			void this.lengkapiNamaTempat();
			return true;
		} catch (e) {
			const code = (e as GeolocationPositionError | undefined)?.code;
			if (code === 1) {
				this.lokasiOtomatis = false;
				this.simpan();
			}
			this.galatLokasi =
				code === 1
					? 'Izin lokasi ditolak. Jadwal memakai lokasi terakhir atau Waru, Sidoarjo.'
					: 'Lokasi belum terbaca. Pastikan layanan lokasi ponsel aktif.';
			return false;
		} finally {
			this.memuatLokasi = false;
		}
	}

	private async lengkapiNamaTempat(): Promise<void> {
		const l = this.lokasi;
		if (l.sumber !== 'gps' || l.desa || l.kecamatan || this._mencariNama) return;
		this._mencariNama = true;
		try {
			const hasil = await cariNamaTempat(l.lat, l.lon);
			if (hasil && this.lokasi.lat === l.lat && this.lokasi.lon === l.lon) {
				this.lokasi = {
					...this.lokasi,
					desa: hasil.desa,
					kecamatan: hasil.kecamatan,
					kabupaten: hasil.kabupaten
				};
				this.simpan();
			}
		} finally {
			this._mencariNama = false;
		}
	}

	setTema(baru: PilihanTemaApp): void {
		this.tema = baru;
		this.simpan();
	}

	setMetode(k: MetodeSholatKey): void {
		if (!METODE[k]) return;
		this.metode = k;
		this.metodeDipilih = true;
		this.simpan();
	}

	setLokasiOtomatis(aktif: boolean): Promise<boolean> {
		this.lokasiOtomatis = aktif;
		this.galatLokasi = '';
		this.simpan();
		return aktif ? this.perbaruiLokasi({ paksa: true }) : Promise.resolve(false);
	}

	pilihKota(kota: KotaManual): void {
		this.lokasiOtomatis = false;
		this.galatLokasi = '';
		this.lokasi = {
			lat: kota.lat,
			lon: kota.lon,
			nama: kota.nama,
			desa: kota.desa || '',
			kecamatan: kota.kecamatan || '',
			kabupaten: kota.kabupaten || '',
			sumber: 'kota',
			diperbarui: new Date().toISOString()
		};
		this.simpan();
	}

	setFilterWilayahKalender(mode: ModeWilayahKalender): void {
		this.filterWilayahKalender = mode;
		this.simpan();
	}

	siklusUkuranTafsir(): void {
		const urutan: UkuranTafsirApp[] = ['kecil', 'sedang', 'besar'];
		const idx = urutan.indexOf(this.ukuranTafsir);
		this.ukuranTafsir = urutan[(idx + 1) % urutan.length] ?? 'sedang';
		this.simpan();
	}
}

export const appGuru = new AppGuruStore();
