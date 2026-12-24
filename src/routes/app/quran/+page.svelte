<script lang="ts">
	// Halaman Indeks Al-Qur'an Guru: Terakhir Dibaca, Penanda, Pencarian,
	// Tab Juz (bawaan), Tab Surah (7 Manzil Fami Bisyauqin + 114 Surah per Juz),
	// dan kotak kelola simpanan baca tanpa internet (per juz atau seluruh 604 halaman).
	import { browser } from '$app/env';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { situs } from '#lib/stores/situs.svelte';
	import {
		kelompokSurahPerJuz,
		manzilHariIni,
		type ManzilMeta,
		type MetaQuran,
		type SurahMeta
	} from '#lib/quran/waqaf';
	import {
		adaHurufArab,
		bacaRujukan,
		cariArab,
		cariSurah,
		cariTerjemah,
		rapikanKueri,
		sorotArab,
		sorotLatin,
		type BarisTerjemahMentah,
		type IndeksArabItem
	} from '#lib/quran/cari';
	import {
		bacaBookmarks,
		bacaRecentPages,
		bacaRiwayatCari,
		catatRiwayatCari,
		cekStatusOfflineQuran,
		hapusRiwayatCari,
		hapusSimpananQuran,
		muatIndeksArab,
		muatIndeksPencarian,
		muatMetaQuran,
		sedangMengunduhQuran,
		toggleBookmark,
		unduhJuzQuran,
		unduhSemuaDataQuran,
		type PenandaAyat,
		type ProgresUnduhQuran,
		type RiwayatHalaman,
		type StatusSimpananQuran
	} from '#lib/quran/layanan';

	type TabIndeks = 'juz' | 'surah' | 'bookmark' | 'cari';

	const idt = $derived(situs.pengaturan.identitas);
	const manzilKini = $derived(manzilHariIni());

	let tab = $state<TabIndeks>('juz');
	let memuat = $state(true);
	let galat = $state('');
	let meta = $state<MetaQuran>({ surah: [], juz: [], manzil: [], p2j: {} });
	let recent = $state<RiwayatHalaman[]>([]);
	let bookmarks = $state<PenandaAyat[]>([]);

	// Status & aksi simpanan baca tanpa internet
	let statusSimpanan = $state<StatusSimpananQuran>({
		siap: false,
		jumlahJuz: 0,
		jumlahGambar: 0,
		total: 604,
		juzTersimpan: []
	});
	let sedangUnduhSemua = $state(false);
	let juzSedangUnduh = $state<number | null>(null);
	let progresUnduh = $state<ProgresUnduhQuran>({ selesai: 0, total: 638, persen: 0, label: '' });
	let galatUnduh = $state('');
	let tampilPilihanJuz = $state(false);
	let konfirmasiHapus = $state(false);

	// Pencarian Al-Qur'an
	const SERING_DICARI = ['Ayat Kursi', 'Yasin', 'Al-Mulk', "Al-Waqi'ah", 'Al-Kahfi'];
	const CARA_CARI = [
		{ cara: 'Teks Arab tanpa harakat', contoh: 'العسر يسرا', arab: true },
		{ cara: 'Nomor surah dan ayat', contoh: '2:255', arab: false },
		{ cara: 'Nama surah dan ayat', contoh: 'baqarah 255', arab: false },
		{ cara: 'Kata terjemahan', contoh: 'sabar', arab: false }
	];
	let cariTeks = $state('');
	let kueriAktif = $state('');
	let saringanCari = $state<'semua' | 'surah' | 'ayat' | 'terjemah'>('semua');
	let batasHasil = $state(30);
	let riwayatCari = $state<string[]>([]);
	let indeksMemuat = $state(false);
	let indeksSiap = $state(false);
	let indeksGalat = $state('');
	let indeksArab = $state<IndeksArabItem[]>([]);
	let indeksTerjemah = $state<BarisTerjemahMentah[]>([]);
	let timerKetik: ReturnType<typeof setTimeout> | null = null;

	const surahByNo = $derived(new Map<number, SurahMeta>(meta.surah.map((s) => [s.no, s])));
	const surahPerJuz = $derived(kelompokSurahPerJuz(meta.surah));
	const juzTersimpanSet = $derived(new Set<number>(statusSimpanan.juzTersimpan));

	const arabByKey = $derived(new Map(indeksArab.map((r) => [`${r.surah}:${r.ayat}`, r])));
	const terjemahByKey = $derived(new Map(indeksTerjemah.map((r) => [`${r[0]}:${r[1]}`, r])));
	const berhurufArab = $derived(adaHurufArab(kueriAktif));
	const rujukan = $derived(bacaRujukan(kueriAktif, meta.surah));

	interface AyatHasilCari {
		key: string;
		surah: number;
		ayat: number;
		hal: number;
		juz: number;
		nama: string;
		arab: string;
		terjemah: string;
	}

	function susunAyatCari(surah: number, ayat: number): AyatHasilCari {
		const key = `${surah}:${ayat}`;
		const a = arabByKey.get(key);
		const t = terjemahByKey.get(key);
		return {
			key,
			surah,
			ayat,
			hal: a?.hal || t?.[2] || surahByNo.get(surah)?.hal || 1,
			juz: a?.juz || 0,
			nama: surahByNo.get(surah)?.nama || `Surah ${surah}`,
			arab: a?.teks || '',
			terjemah: t?.[3] || ''
		};
	}

	const ayatRujukan = $derived(
		rujukan && !rujukan.lebih ? susunAyatCari(rujukan.surah, rujukan.ayat) : null
	);

	const hasilSurah = $derived.by(() => {
		if (rujukan) {
			const s = surahByNo.get(rujukan.surah);
			return s ? [s] : [];
		}
		return cariSurah(meta.surah, kueriAktif).slice(0, 8);
	});

	const kenaArab = $derived(berhurufArab && !rujukan ? cariArab(indeksArab, kueriAktif) : []);
	const kenaTerjemah = $derived(
		!berhurufArab && !rujukan ? cariTerjemah(indeksTerjemah, kueriAktif) : []
	);

	const hasilAyatTampil = $derived.by<AyatHasilCari[]>(() => {
		if (kenaArab.length && (saringanCari === 'semua' || saringanCari === 'ayat')) {
			return kenaArab.slice(0, batasHasil).map((r) => susunAyatCari(r.surah, r.ayat));
		}
		if (kenaTerjemah.length && (saringanCari === 'semua' || saringanCari === 'terjemah')) {
			return kenaTerjemah.slice(0, batasHasil).map((r) => susunAyatCari(r[0], r[1]));
		}
		return [];
	});

	const totalAyatKena = $derived(
		kenaArab.length && (saringanCari === 'semua' || saringanCari === 'ayat')
			? kenaArab.length
			: kenaTerjemah.length && (saringanCari === 'semua' || saringanCari === 'terjemah')
				? kenaTerjemah.length
				: 0
	);

	const hasilCariKosong = $derived(
		Boolean(kueriAktif) &&
			!rujukan &&
			hasilSurah.length === 0 &&
			kenaArab.length === 0 &&
			kenaTerjemah.length === 0
	);

	function labelGolongan(tempat: string): string {
		const t = String(tempat || '').toLowerCase();
		if (t.includes('madin')) return 'Madaniyah';
		if (t.includes('mek') || t.includes('makk')) return 'Makkiyah';
		return tempat || '';
	}

	function waktuRelatif(ts: number): string {
		const sel = Math.max(0, Date.now() - Number(ts || 0));
		const mnt = Math.floor(sel / 60000);
		if (mnt < 1) return 'Baru saja';
		if (mnt < 60) return `${mnt} menit lalu`;
		const jam = Math.floor(mnt / 60);
		if (jam < 24) return `${jam} jam lalu`;
		const hari = Math.floor(jam / 24);
		return `${hari} hari lalu`;
	}

	async function siapkanIndeksCari() {
		if (indeksSiap || indeksMemuat) return;
		indeksMemuat = true;
		indeksGalat = '';
		const [a, t] = await Promise.allSettled([muatIndeksArab(), muatIndeksPencarian()]);
		if (a.status === 'fulfilled') indeksArab = a.value;
		if (t.status === 'fulfilled') indeksTerjemah = t.value;
		if (a.status === 'rejected' || t.status === 'rejected') {
			indeksGalat =
				'Pencarian ayat lengkap memerlukan sambungan internet atau simpanan mushaf terlebih dahulu. Pencarian nama surah tetap bisa dipakai.';
		} else {
			indeksSiap = true;
		}
		indeksMemuat = false;
	}

	function ubahTab(target: TabIndeks) {
		tab = target;
		if (target === 'cari') siapkanIndeksCari();
	}

	function saatKetikCari(nilai: string) {
		cariTeks = nilai;
		saringanCari = 'semua';
		batasHasil = 30;
		if (timerKetik) clearTimeout(timerKetik);
		timerKetik = setTimeout(() => {
			kueriAktif = rapikanKueri(nilai);
		}, 180);
	}

	function isiCariCepat(contoh: string) {
		cariTeks = contoh;
		kueriAktif = rapikanKueri(contoh);
		saringanCari = 'semua';
		batasHasil = 30;
		siapkanIndeksCari();
	}

	function bukaHalaman(hal: number, query = '') {
		goto(`/app/quran/${hal}${query}`);
	}

	function bukaManzil(m: ManzilMeta) {
		bukaHalaman(m.halAwal, `?manzil=${m.no}`);
	}

	function bukaAyat(surah: number, ayat: number, hal: number) {
		if (cariTeks.trim()) riwayatCari = catatRiwayatCari(cariTeks);
		bukaHalaman(hal, `?ayat=${surah}:${ayat}`);
	}

	function hapusPenanda(b: PenandaAyat) {
		const { list } = toggleBookmark(b);
		bookmarks = list;
	}

	async function mulaiUnduhSemua() {
		if (sedangUnduhSemua || juzSedangUnduh !== null) return;
		sedangUnduhSemua = true;
		galatUnduh = '';
		try {
			statusSimpanan = await unduhSemuaDataQuran(
				(p) => {
					progresUnduh = p;
				},
				{ paksa: statusSimpanan.siap }
			);
		} catch (e) {
			galatUnduh =
				e instanceof Error
					? e.message
					: "Gagal menyimpan Al-Qur'an. Periksa sambungan internet Anda.";
		} finally {
			sedangUnduhSemua = false;
		}
	}

	async function mulaiUnduhJuz(juzNo: number) {
		if (sedangUnduhSemua || juzSedangUnduh !== null) return;
		juzSedangUnduh = juzNo;
		galatUnduh = '';
		try {
			statusSimpanan = await unduhJuzQuran(juzNo, (p) => {
				progresUnduh = p;
			});
		} catch (e) {
			galatUnduh =
				e instanceof Error
					? e.message
					: `Gagal menyimpan Juz ${juzNo}. Periksa sambungan internet Anda.`;
		} finally {
			juzSedangUnduh = null;
		}
	}

	async function bersihkanSimpanan() {
		await hapusSimpananQuran();
		konfirmasiHapus = false;
		statusSimpanan = await cekStatusOfflineQuran();
	}

	$effect(() => {
		if (!browser) return;
		recent = bacaRecentPages();
		bookmarks = bacaBookmarks();
		riwayatCari = bacaRiwayatCari();

		const qTab = page.url.searchParams.get('tab');
		const qCari = page.url.searchParams.get('q');
		if (qTab === 'surah' || qTab === 'bookmark' || qTab === 'cari' || qTab === 'juz') {
			tab = qTab;
		}
		if (qCari) {
			cariTeks = qCari;
			kueriAktif = rapikanKueri(qCari);
			tab = 'cari';
		}
		if (tab === 'cari') siapkanIndeksCari();

		let batal = false;
		(async () => {
			try {
				const [m, st] = await Promise.all([muatMetaQuran(), cekStatusOfflineQuran()]);
				if (batal) return;
				meta = m;
				statusSimpanan = st;
				if (sedangMengunduhQuran()) {
					mulaiUnduhSemua();
				}
			} catch (e) {
				if (!batal) {
					galat =
						e instanceof Error
							? e.message
							: "Indeks Al-Qur'an belum dapat dimuat. Periksa sambungan internet Anda.";
				}
			} finally {
				if (!batal) memuat = false;
			}
		})();

		return () => {
			batal = true;
			if (timerKetik) clearTimeout(timerKetik);
		};
	});
</script>

<svelte:head>
	<title>Al-Qur'an 15 Baris - {idt.nama_situs}</title>
</svelte:head>

<div class="quran-indeks-app min-h-dvh" style="background-color: var(--app-bg); color: var(--app-ink);">
	<!-- Topbar penuh ala Ammu: Kembali ke Beranda · Segmented [Juz | Surah] · Penanda & Cari -->
	<header
		class="sticky top-0 z-30"
		style="padding-top: env(safe-area-inset-top, 0px); background-color: var(--app-surface); border-bottom: 1px solid var(--app-line);"
	>
		<div class="mx-auto flex h-[56px] w-full max-w-3xl items-center justify-between gap-2 px-2.5 sm:px-6">
			<a
				href="/app"
				aria-label="Kembali ke Beranda"
				class="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full no-underline transition-opacity active:opacity-70"
				style="color: var(--app-ink);"
			>
				<svg class="h-[22px] w-[22px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<path d="m15 18-6-6 6-6" />
				</svg>
			</a>

			<div
				role="tablist"
				aria-label="Daftar Al-Qur'an"
				class="inline-grid h-[38px] w-[164px] grid-cols-2 items-center gap-1 rounded-full p-1"
				style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line);"
			>
				<button
					type="button"
					role="tab"
					aria-selected={tab === 'juz'}
					onclick={() => ubahTab('juz')}
					class="h-full rounded-full text-[13px] font-bold transition"
					style="background-color: {tab === 'juz'
						? 'var(--app-accent)'
						: 'transparent'}; color: {tab === 'juz'
						? 'var(--app-accent-btn-ink)'
						: 'var(--app-muted)'};"
				>
					Juz
				</button>
				<button
					type="button"
					role="tab"
					aria-selected={tab === 'surah'}
					onclick={() => ubahTab('surah')}
					class="h-full rounded-full text-[13px] font-bold transition"
					style="background-color: {tab === 'surah'
						? 'var(--app-accent)'
						: 'transparent'}; color: {tab === 'surah'
						? 'var(--app-accent-btn-ink)'
						: 'var(--app-muted)'};"
				>
					Surah
				</button>
			</div>

			<div class="flex shrink-0 items-center gap-1">
				<button
					type="button"
					aria-label="Penanda ayat tersimpan"
					aria-pressed={tab === 'bookmark'}
					onclick={() => ubahTab(tab === 'bookmark' ? 'juz' : 'bookmark')}
					class="inline-flex h-[40px] min-w-[40px] items-center justify-center gap-1 rounded-xl px-2 text-xs font-bold transition"
					style="background-color: {tab === 'bookmark'
						? 'var(--app-accent-soft)'
						: 'transparent'}; border: 1px solid {tab === 'bookmark'
						? 'var(--app-accent-border)'
						: 'transparent'}; color: {tab === 'bookmark'
						? 'var(--app-accent-teks)'
						: 'var(--app-ink)'};"
				>
					<svg class="h-[18px] w-[18px]" viewBox="0 0 24 24" fill={tab === 'bookmark' ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
					</svg>
					{#if bookmarks.length > 0}
						<span class="angka text-[11px]">{bookmarks.length}</span>
					{/if}
				</button>

				<button
					type="button"
					aria-label="Cari surah atau ayat"
					aria-pressed={tab === 'cari'}
					onclick={() => ubahTab(tab === 'cari' ? 'juz' : 'cari')}
					class="inline-flex h-[40px] w-[40px] items-center justify-center rounded-xl transition"
					style="background-color: {tab === 'cari'
						? 'var(--app-accent-soft)'
						: 'transparent'}; border: 1px solid {tab === 'cari'
						? 'var(--app-accent-border)'
						: 'transparent'}; color: {tab === 'cari'
						? 'var(--app-accent-teks)'
						: 'var(--app-ink)'};"
				>
					<svg class="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<circle cx="11" cy="11" r="8" />
						<path d="M21 21l-4.35-4.35" />
					</svg>
				</button>
			</div>
		</div>
	</header>

	<div class="mx-auto w-full max-w-3xl space-y-5 px-4 pt-4 pb-10 sm:px-6 sm:py-6" style="padding-bottom: calc(env(safe-area-inset-bottom, 0px) + 28px);">

	{#if memuat}
		<div class="rounded-2xl border border-[#e4dbc9] bg-white px-4 py-12 text-center text-sm text-[#4f5b6d]">
			Menyiapkan indeks Al-Qur'an 15 baris...
		</div>
	{:else if galat}
		<div class="rounded-2xl border border-[#b42318]/30 bg-white p-5 text-center">
			<p class="text-sm font-semibold text-[#b42318]">{galat}</p>
			<button
				type="button"
				onclick={() => window.location.reload()}
				class="btn btn-sm btn-garis btn-kotak mt-3"
			>
				Muat Ulang
			</button>
		</div>
	{:else}
		<!-- Terakhir Dibaca (muncul di tab Juz & Surah) -->
		{#if (tab === 'juz' || tab === 'surah') && recent.length > 0}
			<section class="space-y-2">
				<h2 class="px-1 text-xs font-bold text-[#7d4e21]">Terakhir dibaca</h2>
				<div class="overflow-hidden rounded-2xl border border-[#e4dbc9] bg-[#fcf9f2] divide-y divide-[#e4dbc9]">
					{#each recent.slice(0, 3) as r (r.halaman)}
						<button
							type="button"
							onclick={() => bukaHalaman(r.halaman)}
							class="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-[#f2e5d3]/55"
						>
							<div class="min-w-0">
								<p class="truncate text-sm font-bold text-[#1a2332]">
									{r.surahNama || `Halaman ${r.halaman}`}
									{#if r.surahArab}
										<span class="ml-1.5 font-[family-name:var(--font-arab)] text-base font-normal text-[#7d4e21]">
											{r.surahArab}
										</span>
									{/if}
								</p>
								<p class="angka text-xs text-[#4f5b6d]">
									Juz {r.juz}, {waktuRelatif(r.ts)}
								</p>
							</div>
							<span class="angka shrink-0 rounded-lg bg-[#efe6d8] px-2.5 py-1 text-xs font-bold text-[#1a2332]">
								Hal. {r.halaman}
							</span>
						</button>
					{/each}
				</div>
			</section>
		{/if}

		<!-- ===================== TAB 1 (DEFAULT): JUZ 1-30 ===================== -->
		{#if tab === 'juz'}
			<section class="space-y-2">
				<div class="flex items-center justify-between px-1">
					<h1 class="font-serif-judul text-lg font-semibold text-[#1a2332]">Daftar Juz (1 sampai 30)</h1>
					<span class="angka text-xs font-semibold text-[#4f5b6d]">604 halaman</span>
				</div>

				<div class="overflow-hidden rounded-3xl border border-[#e4dbc9] bg-white divide-y divide-[#e4dbc9]">
					{#each meta.juz as j (j.juz)}
						<button
							type="button"
							onclick={() => bukaHalaman(j.hal)}
							class="flex min-h-[64px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-[#fcf9f2]"
						>
							<div class="flex min-w-0 items-center gap-3.5">
								<span class="angka inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#e4dbc9] bg-[#f7f2ea] text-sm font-bold text-[#7d4e21]">
									{j.juz}
								</span>
								<div class="min-w-0">
									<p class="flex flex-wrap items-center gap-1.5 text-sm font-bold text-[#1a2332]">
										<span>Juz {j.juz}</span>
										<span class="text-xs font-normal text-[#4f5b6d]">
											{surahByNo.get(j.surah)?.nama || `Surah ${j.surah}`} ayat {j.ayat}
										</span>
										{#if juzTersimpanSet.has(j.juz)}
											<span class="rounded-full bg-[#1d6b43]/12 px-2 py-0.5 text-[11px] font-bold text-[#1d6b43]">
												Tersimpan
											</span>
										{/if}
									</p>
									{#if j.teks}
										<p
											dir="rtl"
											class="mt-1 truncate text-right font-[family-name:var(--font-quran)] text-lg leading-relaxed text-[#1a2332]"
										>
											{j.teks}
										</p>
									{/if}
								</div>
							</div>

							<span class="angka shrink-0 text-sm font-semibold text-[#4f5b6d]">
								{j.hal}
							</span>
						</button>
					{/each}
				</div>
			</section>

		<!-- ===================== TAB 2: SURAH (7 MANZIL + 114 SURAH) ===================== -->
		{:else if tab === 'surah'}
			<!-- 7 Manzil (Fami Bisyauqin) -->
			<section class="space-y-2">
				<div class="flex items-baseline justify-between gap-2 px-1">
					<h1 class="font-serif-judul text-lg font-semibold text-[#1a2332]">7 Manzil (Fami Bisyauqin)</h1>
					<span dir="rtl" class="font-[family-name:var(--font-quran)] text-lg text-[#7d4e21]">
						فَمِي بِشَوْقٍ
					</span>
				</div>

				<div class="overflow-hidden rounded-3xl border border-[#e4dbc9] bg-white divide-y divide-[#e4dbc9]">
					{#each meta.manzil as m (m.no)}
						<button
							type="button"
							onclick={() => bukaManzil(m)}
							class="flex min-h-[66px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition {m.no ===
							manzilKini
								? 'bg-[#f2e5d3]/75 hover:bg-[#f2e5d3]'
								: 'hover:bg-[#fcf9f2]'}"
						>
							<div class="flex min-w-0 items-center gap-3.5">
								<span
									class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-[family-name:var(--font-quran)] text-xl {m.no ===
									manzilKini
										? 'bg-[#1a2332] text-[#e5bc91]'
										: 'border border-[#e4dbc9] bg-[#f7f2ea] text-[#7d4e21]'}"
								>
									{m.rumus}
								</span>
								<div class="min-w-0 space-y-0.5">
									<p class="flex flex-wrap items-center gap-2 text-sm font-bold text-[#1a2332]">
										<span>Manzil {m.no}, {m.hari}</span>
										{#if m.no === manzilKini}
											<span class="rounded-full bg-[#1a2332] px-2 py-0.5 text-[11px] font-bold text-[#e5bc91]">
												Hari ini
											</span>
										{/if}
									</p>
									<p class="truncate text-xs font-semibold text-[#7d4e21]">
										{m.namaDari} sampai {m.namaSampai}
									</p>
									<p class="angka text-xs text-[#4f5b6d]">
										{m.jmlSurah} surah, {m.ket}, {m.jmlAyat} ayat
									</p>
									{#if m.no === manzilKini}
										<span class="rentang rentang-terang mt-1 w-16" aria-hidden="true"></span>
									{/if}
								</div>
							</div>

							<span class="angka shrink-0 text-xs font-bold text-[#4f5b6d]">
								Hal. {m.halAwal}-{m.halAkhir}
							</span>
						</button>
					{/each}
				</div>
			</section>

			<!-- 114 Surah dikelompokkan per Juz -->
			<div class="space-y-4">
				{#each surahPerJuz as grp (grp.juz)}
					<section class="space-y-1.5">
						<h2 class="px-1 text-xs font-bold text-[#7d4e21]">Juz {grp.juz}</h2>
						<div class="overflow-hidden rounded-2xl border border-[#e4dbc9] bg-white divide-y divide-[#e4dbc9]">
							{#each grp.surah as s (s.no)}
								<button
									type="button"
									onclick={() => bukaHalaman(s.hal)}
									class="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-[#fcf9f2]"
								>
									<div class="flex min-w-0 items-center gap-3">
										<span class="angka inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#e4dbc9] bg-[#f7f2ea] text-xs font-bold text-[#1a2332]">
											{s.no}
										</span>
										<div class="min-w-0">
											<p class="flex flex-wrap items-baseline gap-2 text-sm font-bold text-[#1a2332]">
												<span>{s.nama}</span>
												<span class="font-[family-name:var(--font-arab)] text-lg font-normal text-[#1a2332]">
													{s.arab}
												</span>
											</p>
											<p class="angka text-xs text-[#4f5b6d]">
												{labelGolongan(s.tempat)}, {s.ayat} ayat ({s.arti})
											</p>
										</div>
									</div>
									<span class="angka shrink-0 text-sm font-semibold text-[#4f5b6d]">{s.hal}</span>
								</button>
							{/each}
						</div>
					</section>
				{/each}
			</div>

		<!-- ===================== TAB 3: PENANDA (BOOKMARK) ===================== -->
		{:else if tab === 'bookmark'}
			<section class="space-y-3">
				<h1 class="font-serif-judul px-1 text-lg font-semibold text-[#1a2332]">
					Penanda Ayat Tersimpan (<span class="angka">{bookmarks.length}</span>)
				</h1>

				{#if bookmarks.length === 0}
					<div class="rounded-3xl border border-[#e4dbc9] bg-white px-6 py-12 text-center">
						<p class="text-base font-bold text-[#1a2332]">Belum ada ayat yang ditandai</p>
						<p class="mx-auto mt-1.5 max-w-sm text-sm text-[#4f5b6d]">
							Saat membaca mushaf, ketuk ayat lalu pilih Tandai agar mudah ditemukan kembali di sini.
						</p>
						<button
							type="button"
							onclick={() => ubahTab('juz')}
							class="btn btn-md btn-tembaga mt-5"
						>
							Buka Daftar Juz
						</button>
					</div>
				{:else}
					<div class="overflow-hidden rounded-3xl border border-[#e4dbc9] bg-white divide-y divide-[#e4dbc9]">
						{#each bookmarks as b (b.key)}
							<div class="flex items-center">
								<button
									type="button"
									onclick={() => bukaAyat(b.surah, b.ayat, b.halaman)}
									class="flex min-h-[60px] flex-1 items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-[#fcf9f2]"
								>
									<div class="min-w-0">
										<p class="truncate text-sm font-bold text-[#1a2332]">
											{b.surahNama} ayat <span class="angka">{b.ayat}</span>
											{#if b.surahArab}
												<span class="ml-1.5 font-[family-name:var(--font-arab)] text-base font-normal text-[#7d4e21]">
													{b.surahArab}
												</span>
											{/if}
										</p>
										<p class="angka text-xs text-[#4f5b6d]">Halaman {b.halaman}</p>
									</div>
								</button>
								<button
									type="button"
									aria-label="Hapus penanda {b.surahNama} ayat {b.ayat}"
									onclick={() => hapusPenanda(b)}
									class="mr-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#b42318] transition hover:bg-[#b42318]/10"
								>
									<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
										<polyline points="3 6 5 6 21 6" />
										<path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
										<path d="M10 11v6M14 11v6" />
									</svg>
								</button>
							</div>
						{/each}
					</div>
				{/if}
			</section>

		<!-- ===================== TAB 4: PENCARIAN ===================== -->
		{:else if tab === 'cari'}
			<section class="space-y-4">
				<div class="relative">
					<input
						type="text"
						inputmode="search"
						enterkeyhint="search"
						dir="auto"
						autocomplete="off"
						aria-label="Cari surah, nomor ayat, atau kata terjemahan"
						placeholder="Cari surah, ayat (mis. 2:255), atau teks Arab"
						value={cariTeks}
						oninput={(e) => saatKetikCari((e.currentTarget as HTMLInputElement).value)}
						onkeydown={(e) => {
							if (e.key === 'Enter' && cariTeks.trim()) {
								kueriAktif = rapikanKueri(cariTeks);
								riwayatCari = catatRiwayatCari(cariTeks);
							}
						}}
						class="min-h-[48px] w-full rounded-2xl border border-[#b9ae9c] bg-white pr-12 pl-4 text-sm text-[#1a2332] placeholder:text-[#4f5b6d] focus:border-[#c58f5c] focus:outline-none"
					/>
					{#if cariTeks}
						<button
							type="button"
							aria-label="Hapus kata pencarian"
							onclick={() => saatKetikCari('')}
							class="absolute top-1/2 right-1 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-[#4f5b6d] hover:bg-[#f7f2ea] hover:text-[#1a2332]"
						>
							<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<path d="M18 6L6 18M6 6l12 12" />
							</svg>
						</button>
					{/if}
				</div>

				{#if indeksGalat && !indeksMemuat}
					<div class="flex items-center justify-between gap-3 rounded-2xl border border-[#c58f5c]/45 bg-[#fcf9f2] px-4 py-3 text-xs text-[#7d4e21]">
						<span>{indeksGalat}</span>
						<button type="button" onclick={siapkanIndeksCari} class="shrink-0 font-bold underline">
							Coba lagi
						</button>
					</div>
				{/if}

				{#if !cariTeks.trim()}
					{#if riwayatCari.length > 0}
						<div class="space-y-2">
							<p class="px-1 text-xs font-bold text-[#7d4e21]">Terakhir dicari</p>
							<div class="overflow-hidden rounded-2xl border border-[#e4dbc9] bg-white divide-y divide-[#e4dbc9]">
								{#each riwayatCari as r (r)}
									<div class="flex items-center">
										<button
											type="button"
											onclick={() => isiCariCepat(r)}
											class="min-h-[44px] flex-1 px-4 text-left text-sm text-[#1a2332] hover:bg-[#fcf9f2]"
										>
											<span dir="auto">{r}</span>
										</button>
										<button
											type="button"
											aria-label="Hapus riwayat {r}"
											onclick={() => (riwayatCari = hapusRiwayatCari(r))}
											class="inline-flex h-11 w-11 shrink-0 items-center justify-center text-[#4f5b6d] hover:text-[#1a2332]"
										>
											<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
												<path d="M18 6L6 18M6 6l12 12" />
											</svg>
										</button>
									</div>
								{/each}
							</div>
						</div>
					{/if}

					<div class="space-y-2">
						<p class="px-1 text-xs font-bold text-[#7d4e21]">Sering dicari</p>
						<div class="flex flex-wrap gap-2">
							{#each SERING_DICARI as s (s)}
								<button
									type="button"
									onclick={() => isiCariCepat(s)}
									class="btn btn-sm btn-garis"
								>
									{s}
								</button>
							{/each}
						</div>
					</div>

					<div class="space-y-2">
						<p class="px-1 text-xs font-bold text-[#7d4e21]">Contoh cara mencari</p>
						<div class="overflow-hidden rounded-2xl border border-[#e4dbc9] bg-white divide-y divide-[#e4dbc9]">
							{#each CARA_CARI as c (c.cara)}
								<button
									type="button"
									onclick={() => isiCariCepat(c.contoh)}
									class="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-[#fcf9f2]"
								>
									<span class="text-sm text-[#1a2332]">{c.cara}</span>
									<span
										dir={c.arab ? 'rtl' : 'ltr'}
										class={c.arab
											? 'font-[family-name:var(--font-quran)] text-lg text-[#7d4e21]'
											: 'angka text-xs font-semibold text-[#7d4e21]'}
									>
										{c.contoh}
									</span>
								</button>
							{/each}
						</div>
					</div>
				{:else if indeksMemuat}
					<p class="py-8 text-center text-sm text-[#4f5b6d]">Menyiapkan daftar pencarian ayat...</p>
				{:else if hasilCariKosong}
					<div class="rounded-3xl border border-[#e4dbc9] bg-white px-6 py-10 text-center">
						<p class="text-base font-bold text-[#1a2332]">Tidak ditemukan hasil</p>
						<p class="mx-auto mt-1.5 max-w-sm text-sm text-[#4f5b6d]">
							Pencarian "{cariTeks.trim()}" tidak cocok dengan surah atau ayat. Coba ejaan lebih singkat atau nomor ayat seperti 2:255.
						</p>
					</div>
				{:else}
					<div class="flex flex-wrap gap-2" role="group" aria-label="Saring hasil pencarian">
						<button
							type="button"
							aria-pressed={saringanCari === 'semua'}
							onclick={() => (saringanCari = 'semua')}
							class="btn btn-sm {saringanCari === 'semua' ? 'btn-gelap' : 'btn-garis'}"
						>
							Semua
						</button>
						<button
							type="button"
							aria-pressed={saringanCari === 'surah'}
							onclick={() => (saringanCari = 'surah')}
							class="btn btn-sm {saringanCari === 'surah' ? 'btn-gelap' : 'btn-garis'}"
						>
							Surah ({hasilSurah.length})
						</button>
						{#if kenaArab.length > 0 || ayatRujukan}
							<button
								type="button"
								aria-pressed={saringanCari === 'ayat'}
								onclick={() => (saringanCari = 'ayat')}
								class="btn btn-sm {saringanCari === 'ayat' ? 'btn-gelap' : 'btn-garis'}"
							>
								Ayat ({kenaArab.length || 1})
							</button>
						{/if}
						{#if kenaTerjemah.length > 0}
							<button
								type="button"
								aria-pressed={saringanCari === 'terjemah'}
								onclick={() => (saringanCari = 'terjemah')}
								class="btn btn-sm {saringanCari === 'terjemah' ? 'btn-gelap' : 'btn-garis'}"
							>
								Terjemah ({kenaTerjemah.length})
							</button>
						{/if}
					</div>

					<!-- Langsung ke nomor ayat -->
					{#if rujukan && (saringanCari === 'semua' || saringanCari === 'ayat')}
						<div class="space-y-2">
							<p class="px-1 text-xs font-bold text-[#7d4e21]">Langsung ke ayat</p>
							{#if rujukan.lebih}
								<p class="rounded-2xl border border-[#e4dbc9] bg-white px-4 py-3 text-sm text-[#4f5b6d]">
									Surah {surahByNo.get(rujukan.surah)?.nama} hanya memiliki {surahByNo.get(rujukan.surah)?.ayat} ayat.
								</p>
							{:else if ayatRujukan}
								<div class="rounded-2xl border border-[#c58f5c] bg-[#fcf9f2] p-4 space-y-2.5">
									<div class="flex items-center justify-between gap-2">
										<p class="text-sm font-bold text-[#1a2332]">
											QS. {ayatRujukan.nama} : <span class="angka">{ayatRujukan.ayat}</span>
										</p>
										<p class="angka text-xs font-semibold text-[#7d4e21]">
											Halaman {ayatRujukan.hal}
										</p>
									</div>
									{#if ayatRujukan.arab}
										<p dir="rtl" class="font-[family-name:var(--font-quran)] text-xl leading-loose text-[#1a2332]">
											{ayatRujukan.arab}
										</p>
									{/if}
									{#if ayatRujukan.terjemah}
										<p class="text-sm leading-relaxed text-[#4f5b6d]">{ayatRujukan.terjemah}</p>
									{/if}
									<button
										type="button"
										onclick={() => bukaAyat(ayatRujukan.surah, ayatRujukan.ayat, ayatRujukan.hal)}
										class="btn btn-sm btn-tembaga"
									>
										Buka di Mushaf
									</button>
								</div>
							{/if}
						</div>
					{/if}

					<!-- Daftar Surah cocok -->
					{#if hasilSurah.length > 0 && (saringanCari === 'semua' || saringanCari === 'surah')}
						<div class="space-y-2">
							<p class="px-1 text-xs font-bold text-[#7d4e21]">Surah</p>
							<div class="overflow-hidden rounded-2xl border border-[#e4dbc9] bg-white divide-y divide-[#e4dbc9]">
								{#each hasilSurah as s (s.no)}
									<button
										type="button"
										onclick={() => {
											riwayatCari = catatRiwayatCari(cariTeks);
											bukaHalaman(s.hal);
										}}
										class="flex min-h-[54px] w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[#fcf9f2]"
									>
										<span class="text-sm font-bold text-[#1a2332]">
											{s.no}. {s.nama}
											<span class="font-normal text-[#4f5b6d]">({s.arti})</span>
										</span>
										<span class="angka shrink-0 text-xs font-semibold text-[#4f5b6d]">
											{s.ayat} ayat, hal. {s.hal}
										</span>
									</button>
								{/each}
							</div>
						</div>
					{/if}

					<!-- Daftar Ayat cocok -->
					{#if hasilAyatTampil.length > 0}
						<div class="space-y-2">
							<p class="px-1 text-xs font-bold text-[#7d4e21]" aria-live="polite">
								<span class="angka">{totalAyatKena}</span> ayat ditemukan
							</p>
							<div class="overflow-hidden rounded-2xl border border-[#e4dbc9] bg-white divide-y divide-[#e4dbc9]">
								{#each hasilAyatTampil as a (a.key)}
									<button
										type="button"
										onclick={() => bukaAyat(a.surah, a.ayat, a.hal)}
										class="block w-full space-y-1.5 px-4 py-3.5 text-left hover:bg-[#fcf9f2]"
									>
										<div class="flex items-center justify-between gap-2">
											<span class="text-xs font-bold text-[#7d4e21]">
												QS. {a.nama} : <span class="angka">{a.ayat}</span>
											</span>
											<span class="angka text-xs text-[#4f5b6d]">
												{a.juz ? `Juz ${a.juz}, hal. ${a.hal}` : `Hal. ${a.hal}`}
											</span>
										</div>

										{#if a.arab}
											<p dir="rtl" class="font-[family-name:var(--font-quran)] text-xl leading-loose text-[#1a2332]">
												{#each berhurufArab ? sorotArab(a.arab, kueriAktif) : [{ teks: a.arab, sorot: false }] as pot, i (i)}
													{#if pot.sorot}
														<mark class="rounded bg-[#f2e5d3] px-0.5 text-[#1a2332]">{pot.teks}</mark>
													{:else}
														{pot.teks}
													{/if}
												{/each}
											</p>
										{/if}

										{#if a.terjemah}
											<p class="text-xs leading-relaxed text-[#4f5b6d]">
												{#each berhurufArab ? [{ teks: a.terjemah, sorot: false }] : sorotLatin(a.terjemah, kueriAktif) as pot, i (i)}
													{#if pot.sorot}
														<mark class="rounded bg-[#f2e5d3] px-0.5 font-semibold text-[#1a2332]">{pot.teks}</mark>
													{:else}
														{pot.teks}
													{/if}
												{/each}
											</p>
										{/if}
									</button>
								{/each}
							</div>

							{#if totalAyatKena > batasHasil}
								<button
									type="button"
									onclick={() => (batasHasil += 30)}
									class="btn btn-md btn-garis w-full"
								>
									Tampilkan lagi (<span class="angka">{totalAyatKena - batasHasil}</span> ayat)
								</button>
							{/if}
						</div>
					{/if}
				{/if}
			</section>
		{/if}

		<!-- ===================== KOTAK SIMPANAN BACA TANPA INTERNET ===================== -->
		<section
			id="simpan-tanpa-internet"
			class="rounded-3xl border border-[#e4dbc9] bg-[#fcf9f2] p-5 space-y-4"
		>
			<div class="flex flex-wrap items-start justify-between gap-3">
				<div class="min-w-0 space-y-1">
					<h2 class="font-serif-judul text-lg font-semibold text-[#1a2332]">
						Simpanan Baca Tanpa Internet
					</h2>
					<p class="text-sm text-[#4f5b6d]">
						{#if statusSimpanan.siap}
							Seluruh 604 halaman Al-Qur'an tersimpan di ponsel dan dapat dibuka kapan saja tanpa internet.
						{:else if statusSimpanan.jumlahGambar > 0}
							Tersimpan <span class="angka font-bold text-[#1a2332]">{statusSimpanan.jumlahGambar}</span> dari 604 halaman (<span class="angka">{statusSimpanan.juzTersimpan.length}</span> dari 30 juz lengkap).
						{:else}
							Simpan Al-Qur'an agar tetap terbuka saat tanpa internet. Ukuran penuh sekitar 50 MB, disarankan memakai Wi-Fi.
						{/if}
					</p>
				</div>

				<div class="flex flex-wrap gap-2">
					<button
						type="button"
						disabled={sedangUnduhSemua || juzSedangUnduh !== null}
						onclick={mulaiUnduhSemua}
						class="btn btn-md {statusSimpanan.siap ? 'btn-garis' : 'btn-tembaga'}"
					>
						{#if sedangUnduhSemua}
							Menyimpan ({progresUnduh.persen}%)...
						{:else if statusSimpanan.siap}
							Perbarui Semua
						{:else}
							Simpan Seluruh 604 Halaman
						{/if}
					</button>

					<button
						type="button"
						onclick={() => (tampilPilihanJuz = !tampilPilihanJuz)}
						class="btn btn-md btn-garis"
					>
						{tampilPilihanJuz ? 'Tutup Pilihan Juz' : 'Simpan per Juz'}
					</button>
				</div>
			</div>

			{#if sedangUnduhSemua || juzSedangUnduh !== null}
				<div class="space-y-1.5">
					<div class="flex items-center justify-between gap-2 text-xs font-semibold text-[#7d4e21]">
						<span class="truncate">{progresUnduh.label || 'Menyimpan halaman...'}</span>
						<span class="angka shrink-0">{progresUnduh.persen}%</span>
					</div>
					<div class="h-2.5 overflow-hidden rounded-full bg-[#efe6d8]">
						<div
							class="h-full bg-[#c58f5c] transition-all duration-200"
							style:width="{progresUnduh.persen}%"
						></div>
					</div>
				</div>
			{/if}

			{#if galatUnduh}
				<p class="rounded-xl border border-[#b42318]/25 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#b42318]">
					{galatUnduh}
				</p>
			{/if}

			{#if tampilPilihanJuz && meta.juz.length > 0}
				<div class="space-y-2 border-t border-[#e4dbc9] pt-3">
					<p class="text-xs font-semibold text-[#4f5b6d]">
						Pilih juz tertentu untuk disimpan di ponsel (sekitar 1,5 MB per juz):
					</p>
					<div class="grid grid-cols-3 gap-2 sm:grid-cols-5">
						{#each meta.juz as j (j.juz)}
							<button
								type="button"
								disabled={sedangUnduhSemua || juzSedangUnduh !== null}
								onclick={() => mulaiUnduhJuz(j.juz)}
								class="flex min-h-[44px] flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-xs font-bold transition {juzTersimpanSet.has(
									j.juz
								)
									? 'border-[#1d6b43]/40 bg-[#1d6b43]/10 text-[#1d6b43]'
									: juzSedangUnduh === j.juz
										? 'border-[#c58f5c] bg-[#1a2332] text-[#f7f2ea]'
										: 'border-[#e4dbc9] bg-white text-[#1a2332] hover:bg-[#f7f2ea]'}"
							>
								<span class="angka">Juz {j.juz}</span>
								<span class="text-[10px] font-medium">
									{#if juzSedangUnduh === j.juz}
										{progresUnduh.persen}%
									{:else if juzTersimpanSet.has(j.juz)}
										Tersimpan
									{:else}
										Simpan
									{/if}
								</span>
							</button>
						{/each}
					</div>
				</div>
			{/if}

			{#if statusSimpanan.jumlahGambar > 0 && !sedangUnduhSemua && juzSedangUnduh === null}
				<div class="border-t border-[#e4dbc9] pt-3">
					{#if !konfirmasiHapus}
						<button
							type="button"
							onclick={() => (konfirmasiHapus = true)}
							class="text-xs font-bold text-[#4f5b6d] underline hover:text-[#b42318]"
						>
							Hapus simpanan mushaf dari ponsel
						</button>
					{:else}
						<div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#b42318]/25 bg-white p-3">
							<p class="text-xs font-semibold text-[#1a2332]">
								Hapus seluruh halaman yang tersimpan di ponsel?
							</p>
							<div class="flex gap-2">
								<button
									type="button"
									onclick={() => (konfirmasiHapus = false)}
									class="btn btn-sm btn-garis"
								>
									Batal
								</button>
								<button
									type="button"
									onclick={bersihkanSimpanan}
									class="btn btn-sm btn-kotak bg-[#b42318] text-white"
								>
									Ya, Hapus
								</button>
							</div>
						</div>
					{/if}
				</div>
			{/if}
		</section>
	{/if}
	</div>
</div>
