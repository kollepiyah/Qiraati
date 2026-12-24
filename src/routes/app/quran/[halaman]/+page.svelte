<script lang="ts">
	// Layar Baca Mushaf 15 Baris (halaman 1 sampai 604) dengan lapisan tanda waqaf metode Ibu Sa'ad,
	// navigasi arah mushaf (berikutnya di kiri, sebelumnya di kanan), lembar ayat, audio murottal, dan mode gelap.
	import { browser } from '$app/env';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { situs } from '#lib/stores/situs.svelte';
	import LapisanWaqaf from '#lib/components/app/LapisanWaqaf.svelte';
	import LembarAyat from '#lib/components/app/LembarAyat.svelte';
	import LembarPengaturanBaca from '#lib/components/app/LembarPengaturanBaca.svelte';
	import {
		ayatDariPosisiBaris,
		urlAudioAyat,
		type AyatPosisi,
		type HalamanQuranData,
		type MetaQuran,
		type QariItem,
		type SurahMeta,
		type TandaKoordinat
	} from '#lib/quran/waqaf';
	import { ayatDiTitik, kotakAyat, type BatasHalaman } from '#lib/quran/cari';
	import {
		ambilGambarCepat,
		ambilHalamanCepat,
		ambilMetaCepat,
		bacaBookmarks,
		bacaDaftarQariAktif,
		bacaPrefsQuran,
		catatRecentPage,
		cekStatusOfflineQuran,
		KUNCI_QARI_CABANG,
		KUNCI_WAQAF_CABANG,
		muatBatasHalaman,
		muatGambarHalaman,
		muatHalamanQuran,
		muatMetaQuran,
		muatWaqafHalaman,
		pramuatHalaman,
		simpanPrefsQuran,
		toggleBookmark,
		unduhSemuaDataQuran,
		type PenandaAyat,
		type PengaturanBacaQuran,
		type ProgresUnduhQuran,
		type StatusSimpananQuran
	} from '#lib/quran/layanan';

	const idt = $derived(situs.pengaturan.identitas);
	const halaman = $derived(
		Math.min(604, Math.max(1, Math.trunc(Number(page.params.halaman)) || 1))
	);
	const halamanKanan = $derived(halaman % 2 === 1);

	let meta = $state<MetaQuran>({ surah: [], juz: [], manzil: [], p2j: {} });
	let pageData = $state<HalamanQuranData | null>(null);
	let imgUrl = $state('');
	let batasHalaman = $state<BatasHalaman | null>(null);
	let batasUntukHal = $state(0);
	let waqafItems = $state<TandaKoordinat[]>([]);
	let memuat = $state(true);
	let galat = $state('');

	// Preferensi baca, qari aktif, dan status simpanan tanpa internet
	let prefs = $state<PengaturanBacaQuran>({
		tampilWaqaf: true,
		qari: 'Alafasy_128kbps',
		temaKertas: 'terang',
		layarMenyala: false
	});
	let daftarQari = $state<QariItem[]>([]);
	let bookmarks = $state<PenandaAyat[]>([]);
	let statusSimpanan = $state<StatusSimpananQuran>({
		siap: false,
		jumlahJuz: 0,
		jumlahGambar: 0,
		total: 604,
		juzTersimpan: []
	});
	let sedangUnduh = $state(false);
	let progresUnduh = $state<ProgresUnduhQuran>({ selesai: 0, total: 638, persen: 0, label: '' });
	let galatUnduh = $state('');

	// Kontrol tampilan bilah alat & lembar bawah
	let bilahTerbuka = $state(false);
	let ayatAktif = $state<AyatPosisi | null>(null);
	let lembarAyatBuka = $state(false);
	let pengaturanBuka = $state(false);
	let lompatBuka = $state(false);
	let daftarAyatBuka = $state(false);
	let inputLompatHal = $state('1');
	let tabLompat = $state<'halaman' | 'juz' | 'surah'>('halaman');
	let infoToast = $state('');
	let timerToast: ReturnType<typeof setTimeout> | null = null;

	// Audio murottal
	let audioEl: HTMLAudioElement | null = null;
	let audioKey = $state('');
	let audioSedangMain = $state(false);
	let audioRepeat = $state(false);
	let audioMemuat = $state(false);

	// WakeLock agar layar tidak meredup saat membaca
	let wakeLockSentinel: { release: () => Promise<void> } | null = null;
	const wakeLockDidukung = $derived(browser && 'wakeLock' in navigator);

	let layarEl = $state<HTMLElement | null>(null);
	let kanvasEl = $state<HTMLElement | null>(null);
	let sentuhMulaiX = 0;
	let sentuhMulaiY = 0;
	let seqMuat = 0;

	const sedangGelap = $derived(prefs.temaKertas === 'gelap');
	const surahByNo = $derived(new Map<number, SurahMeta>(meta.surah.map((s) => [s.no, s])));
	const surahUtama = $derived.by<SurahMeta | null>(() => {
		const sn = pageData?.s?.[0];
		if (sn) return surahByNo.get(sn) ?? null;
		// Cadangan dari indeks meta bila data baris belum selesai dimuat
		const cocok = meta.surah.filter((s) => s.hal <= halaman).at(-1);
		return cocok ?? null;
	});
	const juzKini = $derived(pageData?.j || Number(meta.p2j?.[String(halaman)]) || 1);

	const daftarAyatHalaman = $derived.by<AyatPosisi[]>(() => {
		const out: AyatPosisi[] = [];
		const seen = new Set<string>();
		for (const line of pageData?.l || []) {
			for (const w of line.w || []) {
				const k = `${w[0]}:${w[1]}`;
				if (!seen.has(k)) {
					seen.add(k);
					out.push({ surah: w[0], ayat: w[1], key: k });
				}
			}
		}
		return out;
	});

	const bookmarkSet = $derived(new Set(bookmarks.map((b) => b.key)));

	// Sorotan ayat hanya tampil saat ayat benar-benar dipilih guru (hilang saat lembar ditutup / ganti halaman)
	const kotakSorot = $derived.by(() => {
		if (!ayatAktif || batasUntukHal !== halaman || !batasHalaman) return [];
		return kotakAyat(batasHalaman, ayatAktif.key);
	});

	const indeksAyatAktif = $derived(
		ayatAktif ? daftarAyatHalaman.findIndex((a) => a.key === ayatAktif?.key) : -1
	);

	function labelGolongan(tempat?: string): string {
		const t = String(tempat || '').toLowerCase();
		if (t.includes('madin')) return 'Madaniyah';
		if (t.includes('mek') || t.includes('makk')) return 'Makkiyah';
		return tempat || '';
	}

	function tampilInfo(pesan: string) {
		infoToast = pesan;
		if (timerToast) clearTimeout(timerToast);
		timerToast = setTimeout(() => {
			infoToast = '';
		}, 2400);
	}

	function teksArabAyat(surah: number, ayat: number): string {
		const kata: string[] = [];
		for (const line of pageData?.l || []) {
			for (const w of line.w || []) {
				if (w[0] === surah && w[1] === ayat && !w[4]) kata.push(w[3]);
			}
		}
		return kata.join(' ');
	}

	function ubahPrefs(patch: Partial<PengaturanBacaQuran>) {
		prefs = simpanPrefsQuran(patch);
	}

	function hentikanAudio() {
		if (audioEl) {
			audioEl.pause();
			audioEl.removeAttribute('src');
			audioEl.load();
		}
		audioKey = '';
		audioSedangMain = false;
		audioMemuat = false;
	}

	function putarAyat(surah: number, ayat: number, repeat = false) {
		if (!browser) return;
		audioRepeat = repeat;
		const key = `${surah}:${ayat}`;
		if (!audioEl) {
			audioEl = new Audio();
			audioEl.addEventListener('playing', () => {
				audioMemuat = false;
				audioSedangMain = true;
			});
			audioEl.addEventListener('pause', () => {
				audioSedangMain = false;
			});
			audioEl.addEventListener('error', () => {
				if (!audioKey) return;
				audioMemuat = false;
				audioSedangMain = false;
				tampilInfo('Suara murottal belum dapat diputar. Periksa sambungan internet.');
			});
			audioEl.addEventListener('ended', () => {
				if (audioRepeat && audioEl) {
					audioEl.currentTime = 0;
					audioEl.play().catch(() => {});
					return;
				}
				const idx = daftarAyatHalaman.findIndex((x) => x.key === audioKey);
				if (idx >= 0 && idx + 1 < daftarAyatHalaman.length) {
					const lanjut = daftarAyatHalaman[idx + 1]!;
					putarAyat(lanjut.surah, lanjut.ayat, false);
				} else {
					audioSedangMain = false;
					audioKey = '';
				}
			});
		}

		audioKey = key;
		ayatAktif = { surah, ayat, key };
		audioMemuat = true;
		audioEl.src = urlAudioAyat(surah, ayat, prefs.qari, daftarQari);
		audioEl.play().catch((err: unknown) => {
			if (audioKey !== key) return;
			if (err && typeof err === 'object' && 'name' in err && err.name === 'AbortError') return;
			audioMemuat = false;
			audioSedangMain = false;
		});
	}

	function toggleJedaAudio() {
		if (!audioEl || !audioKey) return;
		if (audioEl.paused) audioEl.play().catch(() => {});
		else audioEl.pause();
	}

	function pindahHalaman(target: number) {
		const p = Math.min(604, Math.max(1, Math.trunc(Number(target) || 1)));
		if (p === halaman) return;
		hentikanAudio();
		ayatAktif = null;
		lembarAyatBuka = false;
		daftarAyatBuka = false;
		lompatBuka = false;
		const manzilQ = page.url.searchParams.get('manzil');
		goto(`/app/quran/${p}${manzilQ ? `?manzil=${manzilQ}` : ''}`, { replaceState: true });
	}

	function geserAyat(arah: 1 | -1) {
		if (!ayatAktif || indeksAyatAktif < 0) return;
		const tujuan = daftarAyatHalaman[indeksAyatAktif + arah];
		if (tujuan) ayatAktif = tujuan;
	}

	function tutupLembarAyat() {
		lembarAyatBuka = false;
		// Lepas sorotan ayat ketika lembar ditutup agar halaman kembali bersih
		if (!audioKey) ayatAktif = null;
	}

	function aksiBookmark() {
		if (!ayatAktif) return;
		const s = surahByNo.get(ayatAktif.surah);
		const { added, list } = toggleBookmark({
			surah: ayatAktif.surah,
			ayat: ayatAktif.ayat,
			halaman,
			surahNama: s?.nama || `Surah ${ayatAktif.surah}`,
			surahArab: s?.arab || ''
		});
		bookmarks = list;
		tampilInfo(added ? 'Ayat disimpan ke penanda.' : 'Penanda ayat dihapus.');
	}

	function onKetukKanvas(e: MouseEvent) {
		const el = kanvasEl;
		if (!el) {
			bilahTerbuka = !bilahTerbuka;
			return;
		}
		const r = el.getBoundingClientRect();
		if (!r.width || !r.height) {
			bilahTerbuka = !bilahTerbuka;
			return;
		}
		const x = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100));
		const y = Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100));

		// Ketuk area ayat memilih ayat dan membuka lembar ayat; bila tidak mengenai ayat, buka/tutup bilah alat
		const tepat = batasUntukHal === halaman ? ayatDiTitik(batasHalaman, x, y) : null;
		const ketemu = tepat || (pageData ? ayatDariPosisiBaris(pageData, y, x) : null);
		if (ketemu && !bilahTerbuka) {
			ayatAktif = ketemu;
			lembarAyatBuka = true;
			return;
		}
		bilahTerbuka = !bilahTerbuka;
	}

	function onSentuhMulai(e: TouchEvent) {
		if (e.touches.length !== 1) return;
		sentuhMulaiX = e.touches[0]!.clientX;
		sentuhMulaiY = e.touches[0]!.clientY;
	}

	function onSentuhSelesai(e: TouchEvent) {
		if (lembarAyatBuka || pengaturanBuka || lompatBuka || daftarAyatBuka) return;
		const t = e.changedTouches?.[0];
		if (!t) return;
		const dx = t.clientX - sentuhMulaiX;
		const dy = t.clientY - sentuhMulaiY;
		if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
			// Arah baca mushaf Arab: geser ke kanan = halaman berikutnya; geser ke kiri = sebelumnya
			if (dx > 0) pindahHalaman(halaman + 1);
			else pindahHalaman(halaman - 1);
		}
	}

	async function simpanSemuaOffline() {
		if (sedangUnduh) return;
		sedangUnduh = true;
		galatUnduh = '';
		try {
			statusSimpanan = await unduhSemuaDataQuran(
				(p) => {
					progresUnduh = p;
				},
				{ paksa: statusSimpanan.siap }
			);
			tampilInfo("Seluruh 604 halaman Al-Qur'an tersimpan di ponsel.");
		} catch (e) {
			galatUnduh =
				e instanceof Error
					? e.message
					: "Gagal menyimpan Al-Qur'an. Periksa sambungan internet Anda.";
		} finally {
			sedangUnduh = false;
		}
	}

	function jalankanLompatHalaman(e: SubmitEvent) {
		e.preventDefault();
		const target = Math.min(604, Math.max(1, Math.trunc(Number(inputLompatHal) || 1)));
		pindahHalaman(target);
	}

	// Muat halaman setiap kali nomor halaman berubah
	$effect(() => {
		if (!browser) return;
		const p = halaman;
		const seq = ++seqMuat;
		galat = '';
		inputLompatHal = String(p);
		waqafItems = muatWaqafHalaman(p);

		const selesaiSiapkan = (m: MetaQuran, pg: HalamanQuranData | null) => {
			const s0 = pg?.s?.[0] ? m.surah.find((x) => x.no === pg.s?.[0]) : m.surah.filter((x) => x.hal <= p).at(-1);
			catatRecentPage({
				halaman: p,
				surahNama: s0?.nama || `Halaman ${p}`,
				surahArab: s0?.arab || '',
				juz: pg?.j || Number(m.p2j?.[String(p)]) || 1
			});
			pramuatHalaman(p + 1);
			pramuatHalaman(p + 2);
			pramuatHalaman(p - 1);
			pramuatHalaman(p - 2);

			muatBatasHalaman(p)
				.then((b) => {
					if (seq !== seqMuat) return;
					batasHalaman = b;
					batasUntukHal = p;
				})
				.catch(() => {});

			const qAyat = page.url.searchParams.get('ayat');
			if (qAyat) {
				const [sStr, aStr] = qAyat.split(':');
				const sNo = Number(sStr);
				const aNo = Number(aStr);
				if (sNo && aNo) {
					ayatAktif = { surah: sNo, ayat: aNo, key: `${sNo}:${aNo}` };
				}
			}
		};

		const cMeta = ambilMetaCepat();
		const cPg = ambilHalamanCepat(p);
		const cImg = ambilGambarCepat(p);
		if (cMeta && cPg && cImg) {
			meta = cMeta;
			pageData = cPg;
			imgUrl = cImg;
			memuat = false;
			selesaiSiapkan(cMeta, cPg);
			return;
		}

		if (!imgUrl) memuat = true;
		(async () => {
			try {
				const [m, urlGbr, pgRes] = await Promise.all([
					muatMetaQuran(),
					muatGambarHalaman(p),
					muatHalamanQuran(p).catch(() => null)
				]);
				if (seq !== seqMuat) return;
				meta = m;
				imgUrl = urlGbr;
				pageData = pgRes;
				selesaiSiapkan(m, pgRes);
			} catch (e) {
				if (seq === seqMuat) {
					galat =
						e instanceof Error
							? e.message
							: `Halaman ${p} belum dapat dibuka. Periksa sambungan internet atau simpan mushaf di ponsel.`;
				}
			} finally {
				if (seq === seqMuat) memuat = false;
			}
		})();
	});

	// Inisialisasi preferensi, qari, simpanan, pintasan keyboard, dan sinkronisasi tanda waqaf cabang
	$effect(() => {
		if (!browser) return;
		prefs = bacaPrefsQuran();
		daftarQari = bacaDaftarQariAktif();
		bookmarks = bacaBookmarks();
		cekStatusOfflineQuran()
			.then((st) => (statusSimpanan = st))
			.catch(() => {});

		const onKey = (e: KeyboardEvent) => {
			const target = e.target as HTMLElement | null;
			if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
			if (lembarAyatBuka || pengaturanBuka || lompatBuka || daftarAyatBuka) {
				if (e.key === 'Escape') {
					lompatBuka = false;
					daftarAyatBuka = false;
				}
				return;
			}
			if (e.key === 'ArrowLeft') pindahHalaman(halaman + 1);
			else if (e.key === 'ArrowRight') pindahHalaman(halaman - 1);
		};

		const onStorage = (e: StorageEvent) => {
			if (e.key === KUNCI_WAQAF_CABANG) waqafItems = muatWaqafHalaman(halaman);
			if (e.key === KUNCI_QARI_CABANG) daftarQari = bacaDaftarQariAktif();
		};

		window.addEventListener('keydown', onKey);
		window.addEventListener('storage', onStorage);
		return () => {
			window.removeEventListener('keydown', onKey);
			window.removeEventListener('storage', onStorage);
			hentikanAudio();
			if (timerToast) clearTimeout(timerToast);
		};
	});

	// Pasang pendengar sentuhan pasif pada pembungkus layar untuk geser halaman mushaf
	$effect(() => {
		if (!browser || !layarEl) return;
		const el = layarEl;
		el.addEventListener('touchstart', onSentuhMulai, { passive: true });
		el.addEventListener('touchend', onSentuhSelesai, { passive: true });
		return () => {
			el.removeEventListener('touchstart', onSentuhMulai);
			el.removeEventListener('touchend', onSentuhSelesai);
		};
	});

	// Kelola WakeLock agar layar tetap menyala bila diaktifkan guru
	$effect(() => {
		if (!browser || !('wakeLock' in navigator)) return;
		const aktif = prefs.layarMenyala;

		async function mintaKunci() {
			if (!aktif || document.visibilityState !== 'visible') return;
			try {
				const wl = (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock;
				if (wl) wakeLockSentinel = await wl.request('screen');
			} catch {
				// Abaikan bila peramban menolak sementara
			}
		}

		function lepasKunci() {
			if (wakeLockSentinel) {
				wakeLockSentinel.release().catch(() => {});
				wakeLockSentinel = null;
			}
		}

		if (aktif) mintaKunci();
		else lepasKunci();

		const onVis = () => {
			if (document.visibilityState === 'visible' && aktif) mintaKunci();
		};
		document.addEventListener('visibilitychange', onVis);
		return () => {
			document.removeEventListener('visibilitychange', onVis);
			lepasKunci();
		};
	});
</script>

<svelte:head>
	<title>Halaman {halaman} - Al-Qur'an 15 Baris - {idt.nama_situs}</title>
</svelte:head>

<div
	bind:this={layarEl}
	class="mushaf-layar relative flex h-dvh flex-col overflow-hidden select-none {sedangGelap
		? 'mushaf-gelap bg-[#121823] text-[#f4efe6]'
		: 'mushaf-terang bg-[#fcf9f2] text-[#1a2332]'}"
>
	<!-- Bilah alat atas (muncul saat layar atau tombol atas diketuk) -->
	{#if bilahTerbuka}
		<header
			class="fixed inset-x-0 top-0 z-40 border-b px-3 py-2 shadow-md {sedangGelap
				? 'border-[#e5bc91]/18 bg-[#1a2332]/96 text-[#f4efe6]'
				: 'border-[#e4dbc9] bg-[#f7f2ea]/96 text-[#1a2332]'}"
			style="padding-top: max(0.5rem, env(safe-area-inset-top, 0px));"
		>
			<div class="mx-auto flex max-w-2xl items-center justify-between gap-2">
				<a
					href="/app/quran"
					aria-label="Kembali ke daftar Juz dan Surah"
					class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition {sedangGelap
						? 'hover:bg-white/10'
						: 'hover:bg-[#efe6d8]'}"
				>
					<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M15 18l-6-6 6-6" />
					</svg>
				</a>

				<button
					type="button"
					onclick={() => (lompatBuka = true)}
					class="min-h-[44px] min-w-0 flex-1 rounded-xl px-2 text-center transition {sedangGelap
						? 'hover:bg-white/10'
						: 'hover:bg-[#efe6d8]'}"
				>
					<span class="block truncate text-sm font-bold">
						{surahUtama?.nama || `Halaman ${halaman}`}
					</span>
					<span class="angka block truncate text-xs opacity-75">
						Juz {juzKini}, Hal. {halaman} / 604
					</span>
				</button>

				<div class="flex shrink-0 items-center gap-1">
					<button
						type="button"
						aria-label="Daftar ayat di halaman ini"
						onclick={() => (daftarAyatBuka = true)}
						class="inline-flex h-11 w-11 items-center justify-center rounded-xl transition {sedangGelap
							? 'hover:bg-white/10'
							: 'hover:bg-[#efe6d8]'}"
					>
						<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<line x1="8" y1="6" x2="21" y2="6" />
							<line x1="8" y1="12" x2="21" y2="12" />
							<line x1="8" y1="18" x2="21" y2="18" />
							<circle cx="4" cy="6" r="1" fill="currentColor" />
							<circle cx="4" cy="12" r="1" fill="currentColor" />
							<circle cx="4" cy="18" r="1" fill="currentColor" />
						</svg>
					</button>

					<button
						type="button"
						aria-label={prefs.tampilWaqaf ? 'Sembunyikan tanda waqaf' : 'Tampilkan tanda waqaf'}
						aria-pressed={prefs.tampilWaqaf}
						onclick={() => {
							ubahPrefs({ tampilWaqaf: !prefs.tampilWaqaf });
							tampilInfo(prefs.tampilWaqaf ? 'Tanda waqaf ditampilkan.' : 'Tanda waqaf disembunyikan.');
						}}
						class="inline-flex h-11 items-center justify-center rounded-xl px-2.5 text-xs font-bold transition {prefs.tampilWaqaf
							? 'bg-[#c58f5c] text-[#171008]'
							: sedangGelap
								? 'border border-[#e5bc91]/25 text-[#cdd4df]'
								: 'border border-[#b9ae9c] text-[#4f5b6d]'}"
					>
						Waqaf
					</button>

					<button
						type="button"
						aria-label="Pengaturan baca"
						onclick={() => (pengaturanBuka = true)}
						class="inline-flex h-11 w-11 items-center justify-center rounded-xl transition {sedangGelap
							? 'hover:bg-white/10'
							: 'hover:bg-[#efe6d8]'}"
					>
						<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<line x1="4" y1="21" x2="4" y2="14" />
							<line x1="4" y1="10" x2="4" y2="3" />
							<line x1="12" y1="21" x2="12" y2="12" />
							<line x1="12" y1="8" x2="12" y2="3" />
							<line x1="20" y1="21" x2="20" y2="16" />
							<line x1="20" y1="12" x2="20" y2="3" />
							<line x1="1" y1="14" x2="7" y2="14" />
							<line x1="9" y1="8" x2="15" y2="8" />
							<line x1="17" y1="16" x2="23" y2="16" />
						</svg>
					</button>
				</div>
			</div>
		</header>
	{/if}

	<!-- Kanvas Mushaf Utama -->
	<main class="mx-auto flex min-h-0 w-full max-w-[500px] flex-1 flex-col justify-between px-4 py-2 sm:px-6">
		<!-- Kepala tipis mushaf (tap untuk memunculkan bilah alat cepat) -->
		<div class="flex shrink-0 items-center justify-between gap-2 py-1 text-xs {sedangGelap ? 'text-[#cdd4df]' : 'text-[#4f5b6d]'}">
			<button
				type="button"
				onclick={() => (bilahTerbuka = !bilahTerbuka)}
				class="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-1.5 text-left transition {sedangGelap
					? 'hover:bg-white/8'
					: 'hover:bg-[#efe6d8]'}"
			>
				{#if surahUtama?.tempat}
					<span class="font-semibold">{labelGolongan(surahUtama.tempat)}</span>
					<span>/</span>
				{/if}
				<span class="angka font-semibold">Juz {juzKini}</span>
			</button>

			<button
				type="button"
				onclick={() => (bilahTerbuka = !bilahTerbuka)}
				class="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-1.5 text-right transition {sedangGelap
					? 'hover:bg-white/8'
					: 'hover:bg-[#efe6d8]'}"
			>
				{#if surahUtama}
					<span class="font-semibold">{surahUtama.no}. {surahUtama.nama}</span>
					<span class="font-[family-name:var(--font-arab)] text-base leading-none">
						{surahUtama.arab}
					</span>
				{:else}
					<span class="angka font-semibold">Halaman {halaman}</span>
				{/if}
			</button>
		</div>

		<!-- Area gambar halaman mushaf 15 baris + sorotan ayat + lapisan tanda waqaf -->
		<div class="flex min-h-0 flex-1 items-center justify-center py-1">
			{#if memuat}
				<div class="text-center text-sm opacity-75">
					Memuat halaman <span class="angka">{halaman}</span>...
				</div>
			{:else if galat}
				<div class="max-w-xs space-y-3 rounded-2xl border border-[#e4dbc9] bg-white p-5 text-center text-[#1a2332]">
					<p class="text-sm font-semibold">{galat}</p>
					<div class="flex flex-wrap justify-center gap-2">
						<button
							type="button"
							onclick={() => window.location.reload()}
							class="btn btn-sm btn-tembaga"
						>
							Coba Lagi
						</button>
						<a href="/app/quran" class="btn btn-sm btn-garis">
							Kembali ke Indeks
						</a>
					</div>
				</div>
			{:else if imgUrl}
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
				<div
					bind:this={kanvasEl}
					role="application"
					aria-label="Halaman {halaman} mushaf 15 baris. Ketuk ayat untuk membuka murottal dan tafsir."
					onclick={onKetukKanvas}
					class="relative inline-flex max-h-full max-w-full cursor-pointer items-center justify-center"
				>
					<!-- Sorotan ayat terpilih memakai tembaga lembut (tidak menyentuh 4 warna sakral tanda waqaf) -->
					{#if kotakSorot.length > 0}
						<div aria-hidden="true" class="pointer-events-none absolute inset-0 z-10">
							{#each kotakSorot as k, idx (idx)}
								<span
									class="absolute rounded {sedangGelap
										? 'border border-[#e5bc91]/60 bg-[#c58f5c]/28'
										: 'border border-[#7d4e21]/45 bg-[#c58f5c]/22'}"
									style:left="{k.x}%"
									style:top="{k.y}%"
									style:width="{k.w}%"
									style:height="{k.h}%"
								></span>
							{/each}
						</div>
					{/if}

					<img
						src={imgUrl}
						alt="Mushaf Al-Qur'an 15 baris halaman {halaman}"
						draggable="false"
						class="mushaf-img relative block h-auto w-auto max-w-full pointer-events-none"
					/>

					<LapisanWaqaf items={waqafItems} tampil={prefs.tampilWaqaf} gelap={sedangGelap} />
				</div>
			{/if}
		</div>

		<!-- Kaki halaman mushaf: Berikutnya di KIRI, nomor halaman di tengah, Sebelumnya di KANAN -->
		<footer class="grid shrink-0 grid-cols-3 items-center gap-1 py-1">
			<div class="justify-self-start">
				<button
					type="button"
					disabled={halaman >= 604}
					onclick={() => pindahHalaman(halaman + 1)}
					class="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-2.5 text-xs font-bold transition disabled:opacity-35 {sedangGelap
						? 'text-[#e5bc91] hover:bg-white/8'
						: 'text-[#7d4e21] hover:bg-[#efe6d8]'}"
				>
					<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M15 18l-6-6 6-6" />
					</svg>
					<span>Berikutnya</span>
				</button>
			</div>

			<div class="justify-self-center text-center">
				<button
					type="button"
					aria-label="Tampilkan atau sembunyikan bilah navigasi, halaman {halaman}"
					onclick={() => (bilahTerbuka = !bilahTerbuka)}
					class="angka inline-flex min-h-[44px] min-w-[68px] flex-col items-center justify-center rounded-xl px-2 text-xs font-bold transition {sedangGelap
						? 'text-[#f4efe6] hover:bg-white/8'
						: 'text-[#1a2332] hover:bg-[#efe6d8]'}"
				>
					<span>{halaman}</span>
					<span class="text-[10px] font-medium opacity-70">{halamanKanan ? 'Kanan' : 'Kiri'}</span>
				</button>
			</div>

			<div class="justify-self-end">
				<button
					type="button"
					disabled={halaman <= 1}
					onclick={() => pindahHalaman(halaman - 1)}
					class="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-2.5 text-xs font-bold transition disabled:opacity-35 {sedangGelap
						? 'text-[#e5bc91] hover:bg-white/8'
						: 'text-[#7d4e21] hover:bg-[#efe6d8]'}"
				>
					<span>Sebelumnya</span>
					<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M9 18l6-6-6-6" />
					</svg>
				</button>
			</div>
		</footer>
	</main>

	<!-- Bilah bawah: pemutar murottal mini & penggeser halaman RTL -->
	{#if bilahTerbuka || audioKey}
		<div
			class="fixed inset-x-0 bottom-0 z-40 border-t px-4 py-2.5 shadow-lg {sedangGelap
				? 'border-[#e5bc91]/18 bg-[#1a2332]/96 text-[#f4efe6]'
				: 'border-[#e4dbc9] bg-[#f7f2ea]/96 text-[#1a2332]'}"
			style="padding-bottom: max(0.65rem, env(safe-area-inset-bottom, 0px));"
		>
			<div class="mx-auto max-w-2xl space-y-2.5">
				{#if audioKey}
					<div class="flex items-center justify-between gap-2 rounded-2xl border border-[#c58f5c]/45 bg-[#1a2332] px-3 py-2 text-[#f7f2ea]">
						<div class="flex min-w-0 items-center gap-2.5">
							<button
								type="button"
								aria-label={audioSedangMain ? 'Jeda murottal' : 'Lanjutkan murottal'}
								onclick={toggleJedaAudio}
								class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#c58f5c] text-[#171008]"
							>
								{#if audioSedangMain}
									<svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
										<rect x="6" y="5" width="4" height="14" rx="1" />
										<rect x="14" y="5" width="4" height="14" rx="1" />
									</svg>
								{:else}
									<svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
										<polygon points="7 5 19 12 7 19 7 5" />
									</svg>
								{/if}
							</button>
							<div class="min-w-0">
								<p class="truncate text-xs font-bold text-white">
									QS. {audioKey}
									{#if audioRepeat}
										<span class="ml-1 text-[#e5bc91]">(Diulang)</span>
									{/if}
								</p>
								<p class="truncate text-[11px] text-[#cdd4df]">
									{audioMemuat ? 'Menyiapkan suara...' : audioSedangMain ? 'Murottal diputar' : 'Dijeda'}
								</p>
							</div>
						</div>

						<div class="flex shrink-0 items-center gap-1">
							<button
								type="button"
								aria-label="Ulangi ayat"
								aria-pressed={audioRepeat}
								onclick={() => (audioRepeat = !audioRepeat)}
								class="inline-flex h-10 w-10 items-center justify-center rounded-xl transition {audioRepeat
									? 'bg-[#c58f5c] text-[#171008]'
									: 'text-[#cdd4df] hover:bg-white/10'}"
							>
								<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
									<path d="M17 2l4 4-4 4" />
									<path d="M3 11v-1a4 4 0 0 1 4-4h14" />
									<path d="M7 22l-4-4 4-4" />
									<path d="M21 13v1a4 4 0 0 1-4 4H3" />
								</svg>
							</button>
							<button
								type="button"
								aria-label="Hentikan murottal"
								onclick={hentikanAudio}
								class="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#cdd4df] hover:bg-white/10"
							>
								<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
									<path d="M18 6L6 18M6 6l12 12" />
								</svg>
							</button>
						</div>
					</div>
				{/if}

				{#if bilahTerbuka}
					<div class="flex items-center gap-2.5">
						<button
							type="button"
							disabled={halaman >= 604}
							aria-label="Halaman berikutnya"
							onclick={() => pindahHalaman(halaman + 1)}
							class="inline-flex h-11 min-w-[44px] items-center justify-center rounded-xl border px-2.5 text-xs font-bold disabled:opacity-35 {sedangGelap
								? 'border-[#e5bc91]/25 text-[#f4efe6]'
								: 'border-[#b9ae9c] bg-white text-[#1a2332]'}"
						>
							<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
								<path d="M15 18l-6-6 6-6" />
							</svg>
						</button>

						<input
							type="range"
							min="1"
							max="604"
							dir="rtl"
							value={halaman}
							aria-label="Geser untuk berpindah halaman mushaf"
							onchange={(e) => pindahHalaman(Number((e.currentTarget as HTMLInputElement).value))}
							class="h-2 flex-1 cursor-pointer accent-[#c58f5c]"
						/>

						<button
							type="button"
							disabled={halaman <= 1}
							aria-label="Halaman sebelumnya"
							onclick={() => pindahHalaman(halaman - 1)}
							class="inline-flex h-11 min-w-[44px] items-center justify-center rounded-xl border px-2.5 text-xs font-bold disabled:opacity-35 {sedangGelap
								? 'border-[#e5bc91]/25 text-[#f4efe6]'
								: 'border-[#b9ae9c] bg-white text-[#1a2332]'}"
						>
							<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
								<path d="M9 18l6-6-6-6" />
							</svg>
						</button>
					</div>
				{/if}
			</div>
		</div>
	{/if}

	<!-- Umpan balik singkat -->
	{#if infoToast}
		<div
			role="status"
			class="pointer-events-none fixed bottom-20 left-1/2 z-[80] -translate-x-1/2 rounded-full bg-[#1a2332] px-4 py-2 text-xs font-semibold text-[#f7f2ea] shadow-xl"
		>
			{infoToast}
		</div>
	{/if}

	<!-- Lembar Daftar Ayat di Halaman Ini -->
	{#if daftarAyatBuka}
		<div class="fixed inset-0 z-[70] flex items-end justify-center p-0 sm:items-center sm:p-4">
			<button
				type="button"
				aria-label="Tutup daftar ayat"
				onclick={() => (daftarAyatBuka = false)}
				class="fixed inset-0 bg-[#0d131d]/60"
			></button>
			<div
				role="dialog"
				aria-modal="true"
				aria-label="Daftar ayat di halaman {halaman}"
				tabindex="-1"
				class="relative z-10 flex max-h-[82dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[#e4dbc9] bg-[#fcf9f2] text-[#1a2332] shadow-2xl sm:rounded-3xl"
			>
				<div class="flex items-center justify-between border-b border-[#e4dbc9] bg-[#f7f2ea] px-4 py-3">
					<h3 class="font-serif-judul text-base font-bold">Ayat di Halaman <span class="angka">{halaman}</span></h3>
					<button
						type="button"
						aria-label="Tutup daftar ayat"
						onclick={() => (daftarAyatBuka = false)}
						class="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[#4f5b6d] hover:bg-[#efe6d8]"
					>
						<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
							<path d="M18 6L6 18M6 6l12 12" />
						</svg>
					</button>
				</div>

				<div class="flex-1 overflow-y-auto divide-y divide-[#e4dbc9]">
					{#if daftarAyatHalaman.length === 0}
						<p class="px-4 py-8 text-center text-sm text-[#4f5b6d]">
							Daftar ayat halaman ini membutuhkan data teks mushaf.
						</p>
					{:else}
						{#each daftarAyatHalaman as a (a.key)}
							<button
								type="button"
								onclick={() => {
									ayatAktif = a;
									daftarAyatBuka = false;
									lembarAyatBuka = true;
								}}
								class="block w-full space-y-1.5 px-4 py-3.5 text-left transition hover:bg-[#f7f2ea]"
							>
								<p class="text-xs font-bold text-[#7d4e21]">
									QS. {surahByNo.get(a.surah)?.nama || `Surah ${a.surah}`} : <span class="angka">{a.ayat}</span>
								</p>
								{#if pageData?.tr?.[a.key]}
									<p class="line-clamp-2 text-xs leading-relaxed text-[#4f5b6d]">
										{pageData.tr[a.key]}
									</p>
								{/if}
							</button>
						{/each}
					{/if}
				</div>
			</div>
		</div>
	{/if}

	<!-- Lembar Lompat Halaman / Juz / Surah -->
	{#if lompatBuka}
		<div class="fixed inset-0 z-[70] flex items-end justify-center p-0 sm:items-center sm:p-4">
			<button
				type="button"
				aria-label="Tutup jendela pindah halaman"
				onclick={() => (lompatBuka = false)}
				class="fixed inset-0 bg-[#0d131d]/60"
			></button>
			<div
				role="dialog"
				aria-modal="true"
				aria-label="Lompat ke halaman, juz, atau surah"
				tabindex="-1"
				class="relative z-10 flex max-h-[82dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-[#e4dbc9] bg-[#fcf9f2] text-[#1a2332] shadow-2xl sm:rounded-3xl"
			>
				<div class="flex items-center justify-between border-b border-[#e4dbc9] bg-[#f7f2ea] px-4 py-3">
					<h3 class="font-serif-judul text-base font-bold">Pindah Halaman Mushaf</h3>
					<button
						type="button"
						aria-label="Tutup jendela pindah halaman"
						onclick={() => (lompatBuka = false)}
						class="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[#4f5b6d] hover:bg-[#efe6d8]"
					>
						<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
							<path d="M18 6L6 18M6 6l12 12" />
						</svg>
					</button>
				</div>

				<div class="grid grid-cols-3 gap-1 border-b border-[#e4dbc9] bg-[#f7f2ea] px-4 py-2">
					<button
						type="button"
						onclick={() => (tabLompat = 'halaman')}
						class="min-h-[40px] rounded-xl text-xs font-bold {tabLompat === 'halaman'
							? 'bg-[#1a2332] text-[#f7f2ea]'
							: 'text-[#4f5b6d]'}"
					>
						Halaman
					</button>
					<button
						type="button"
						onclick={() => (tabLompat = 'juz')}
						class="min-h-[40px] rounded-xl text-xs font-bold {tabLompat === 'juz'
							? 'bg-[#1a2332] text-[#f7f2ea]'
							: 'text-[#4f5b6d]'}"
					>
						Juz
					</button>
					<button
						type="button"
						onclick={() => (tabLompat = 'surah')}
						class="min-h-[40px] rounded-xl text-xs font-bold {tabLompat === 'surah'
							? 'bg-[#1a2332] text-[#f7f2ea]'
							: 'text-[#4f5b6d]'}"
					>
						Surah
					</button>
				</div>

				<div class="flex-1 overflow-y-auto p-4">
					{#if tabLompat === 'halaman'}
						<form onsubmit={jalankanLompatHalaman} class="space-y-3">
							<label for="input-lompat-halaman" class="block text-sm font-semibold text-[#1a2332]">
								Masukkan nomor halaman (1 sampai 604)
							</label>
							<input
								id="input-lompat-halaman"
								type="number"
								min="1"
								max="604"
								bind:value={inputLompatHal}
								class="angka min-h-[48px] w-full rounded-xl border border-[#b9ae9c] bg-white px-4 text-base font-bold text-[#1a2332]"
							/>
							<button type="submit" class="btn btn-lg btn-tembaga w-full">
								Buka Halaman
							</button>
						</form>
					{:else if tabLompat === 'juz'}
						<div class="grid grid-cols-3 gap-2">
							{#each meta.juz as j (j.juz)}
								<button
									type="button"
									onclick={() => pindahHalaman(j.hal)}
									class="min-h-[48px] rounded-xl border border-[#e4dbc9] bg-white px-2 text-xs font-bold text-[#1a2332] hover:bg-[#f2e5d3]"
								>
									<span class="angka block">Juz {j.juz}</span>
									<span class="angka text-[10px] font-normal text-[#4f5b6d]">Hal. {j.hal}</span>
								</button>
							{/each}
						</div>
					{:else}
						<div class="overflow-hidden rounded-2xl border border-[#e4dbc9] bg-white divide-y divide-[#e4dbc9]">
							{#each meta.surah as s (s.no)}
								<button
									type="button"
									onclick={() => pindahHalaman(s.hal)}
									class="flex min-h-[48px] w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-sm hover:bg-[#fcf9f2]"
								>
									<span class="truncate font-semibold text-[#1a2332]">{s.no}. {s.nama}</span>
									<span class="angka shrink-0 text-xs text-[#4f5b6d]">Hal. {s.hal}</span>
								</button>
							{/each}
						</div>
					{/if}
				</div>
			</div>
		</div>
	{/if}

	<!-- Lembar Ayat (Murottal, Ulangi, Terjemah, Tafsir Kemenag, Penanda, Salin, Bagikan) -->
	<LembarAyat
		terbuka={lembarAyatBuka}
		ayat={ayatAktif}
		surahNama={ayatAktif ? surahByNo.get(ayatAktif.surah)?.nama || `Surah ${ayatAktif.surah}` : ''}
		surahArab={ayatAktif ? surahByNo.get(ayatAktif.surah)?.arab || '' : ''}
		{halaman}
		teksArab={ayatAktif ? teksArabAyat(ayatAktif.surah, ayatAktif.ayat) : ''}
		terjemah={ayatAktif ? pageData?.tr?.[ayatAktif.key] || '' : ''}
		sudahDitandai={ayatAktif ? bookmarkSet.has(ayatAktif.key) : false}
		sedangPutar={Boolean(ayatAktif && audioKey === ayatAktif.key && audioSedangMain)}
		{audioRepeat}
		{audioMemuat}
		bisaSebelumnya={indeksAyatAktif > 0}
		bisaBerikutnya={indeksAyatAktif >= 0 && indeksAyatAktif + 1 < daftarAyatHalaman.length}
		onTutup={tutupLembarAyat}
		onGeserAyat={geserAyat}
		onPutar={(repeat) => ayatAktif && putarAyat(ayatAktif.surah, ayatAktif.ayat, repeat)}
		onHentikanAudio={hentikanAudio}
		onToggleBookmark={aksiBookmark}
		onInfo={tampilInfo}
	/>

	<!-- Lembar Pengaturan Baca -->
	<LembarPengaturanBaca
		terbuka={pengaturanBuka}
		{prefs}
		{daftarQari}
		{statusSimpanan}
		{sedangUnduh}
		{progresUnduh}
		{galatUnduh}
		{wakeLockDidukung}
		onTutup={() => (pengaturanBuka = false)}
		onUbahPrefs={ubahPrefs}
		onUnduhSemua={simpanSemuaOffline}
	/>
</div>

<style>
	.mushaf-img {
		max-height: calc(100dvh - 118px);
		aspect-ratio: 720 / 1355;
		object-fit: contain;
	}

	/* Menyatu lembut dengan kertas krem Qahwa di mode terang */
	.mushaf-terang .mushaf-img {
		mix-blend-mode: multiply;
	}

	/* Teks mushaf terang nyaman di atas latar malam gelap */
	.mushaf-gelap .mushaf-img {
		filter: invert(1) brightness(0.92);
		mix-blend-mode: screen;
	}
</style>
