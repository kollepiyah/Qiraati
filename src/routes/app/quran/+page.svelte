<script lang="ts">
	// Indeks Al-Qur'an 15 baris disamakan 1-to-1 dengan konsep QuranIndeksView Ammu
	// dalam tema Qahwa (Gelap & Terang), tanpa lencana "Tersimpan" dan tanpa kotak unduh penuh.
	import { untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { situs } from '#lib/stores/situs.svelte';
	import { tutupDenganKembali } from '#lib/stores/langkahKembali.svelte';
	import { unduhanMushaf } from '#lib/stores/unduhanMushaf.svelte';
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
		hapusRiwayatCari,
		muatIndeksArab,
		muatIndeksPencarian,
		muatMetaQuran,
		toggleBookmark,
		type PenandaAyat,
		type RiwayatHalaman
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

	// Dialog unduhan hanya terbuka kalau tawaran di bawah layar diketuk, tidak pernah dengan sendirinya
	let modalUnduhBuka = $state(false);
	const tahapUnduh = $derived(unduhanMushaf.tahap);
	const tawaranTampil = $derived(modalUnduhBuka ? null : unduhanMushaf.tawaran);

	tutupDenganKembali(
		() => modalUnduhBuka,
		() => (modalUnduhBuka = false)
	);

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
				'Pencarian ayat lengkap memerlukan sambungan internet atau unduhan data terlebih dahulu. Pencarian nama surah tetap bisa dipakai.';
		} else {
			indeksSiap = true;
		}
		indeksMemuat = false;
	}

	function ubahTab(target: TabIndeks) {
		tab = target;
		if (target === 'cari') void siapkanIndeksCari();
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
		void siapkanIndeksCari();
	}

	function bukaHalaman(hal: number, query = '') {
		void goto(`/app/quran/${hal}${query}`);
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

	async function muatIndeks() {
		try {
			meta = await muatMetaQuran();
			galat = '';
		} catch (e) {
			galat =
				e instanceof Error
					? e.message
					: "Indeks Al-Qur'an belum dapat dimuat. Periksa sambungan internet Anda.";
		} finally {
			memuat = false;
		}
	}

	async function mulaiUnduh() {
		// Indeks yang tadi gagal dimuat kini ada di perangkat
		if ((await unduhanMushaf.mulai()) && !meta.surah.length) await muatIndeks();
	}

	$effect(() => {
		recent = bacaRecentPages();
		bookmarks = bacaBookmarks();
		riwayatCari = bacaRiwayatCari();
		void unduhanMushaf.periksa();
		void muatIndeks();

		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') modalUnduhBuka = false;
		};
		window.addEventListener('keydown', onKey);

		return () => {
			if (timerKetik) clearTimeout(timerKetik);
			window.removeEventListener('keydown', onKey);
		};
	});

	// Yang dipantau teksnya, bukan objek alamatnya: Kembali membuat objek baru walau isinya sama,
	// dan tab pilihan pembaca tidak boleh tertarik lagi ke tab yang tertulis di alamat
	const tabDiAlamat = $derived(page.url.searchParams.get('tab'));
	const cariDiAlamat = $derived(page.url.searchParams.get('q'));

	$effect(() => {
		const kueri = cariDiAlamat;
		const tujuan = kueri ? 'cari' : tabDiAlamat;
		untrack(() => {
			if (kueri) {
				cariTeks = kueri;
				kueriAktif = rapikanKueri(kueri);
			}
			if (tujuan === 'surah' || tujuan === 'bookmark' || tujuan === 'cari' || tujuan === 'juz') {
				ubahTab(tujuan);
			}
		});
	});

	// Sesudah tuntas, beri waktu sebentar untuk melihat 100% lalu tutup sendiri.
	// Pesan gagal saat memperbarui jangan ikut hilang.
	$effect(() => {
		if (!modalUnduhBuka || tahapUnduh !== 'siap' || unduhanMushaf.galat) return;
		const timer = setTimeout(() => (modalUnduhBuka = false), 900);
		return () => clearTimeout(timer);
	});
</script>

<svelte:head>
	<title>Al-Qur'an 15 Baris - {idt.nama_situs}</title>
</svelte:head>

<div class="quran-indeks-app min-h-dvh" style="background-color: var(--app-bg); color: var(--app-ink);">
	<!-- Topbar Soft Native ala Ammu: Kembali · Segmented [Juz | Surah] · Penanda & Cari -->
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
				aria-label="Mode daftar Al-Qur'an"
				class="inline-flex h-[38px] w-[176px] items-center gap-1 rounded-full p-[3px]"
				style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line);"
			>
				<button
					type="button"
					role="tab"
					aria-selected={tab === 'juz'}
					onclick={() => ubahTab('juz')}
					class="inline-flex h-[30px] flex-1 items-center justify-center rounded-full text-[13px] font-bold transition"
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
					class="inline-flex h-[30px] flex-1 items-center justify-center rounded-full text-[13px] font-bold transition"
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
					aria-label="Penanda ayat"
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

	<div
		class="mx-auto w-full max-w-3xl space-y-5 px-4 pt-4 sm:px-6 sm:pt-5"
		style="padding-bottom: calc(env(safe-area-inset-bottom, 0px) + {tawaranTampil ? '84px' : '32px'});"
	>
		{#if memuat}
			<div class="py-14 text-center text-sm" style="color: var(--app-muted);">
				Memuat Al-Qur'an…
			</div>
		{:else if galat}
			<div
				class="rounded-2xl p-5 text-center"
				style="background-color: var(--app-surface); border: 1px solid rgba(225, 29, 72, 0.35);"
			>
				<p class="m-0 text-sm font-semibold text-rose-500">{galat}</p>
				<button
					type="button"
					onclick={() => window.location.reload()}
					class="mt-3 min-h-[40px] rounded-xl px-4 text-xs font-bold"
					style="background-color: var(--app-accent); color: var(--app-accent-btn-ink);"
				>
					Muat Ulang
				</button>
			</div>
		{:else}
			<!-- TERAKHIR DIBACA (tampil di tab Juz & Surah) -->
			{#if (tab === 'juz' || tab === 'surah') && recent.length > 0}
				<section class="space-y-1.5">
					<p
						class="m-0 px-3.5 text-[10.5px] font-bold tracking-widest uppercase"
						style="color: var(--app-muted);"
					>
						Terakhir Dibaca
					</p>
					<div
						class="overflow-hidden rounded-2xl divide-y"
						style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
					>
						{#each recent as r (r.halaman)}
							<button
								type="button"
								onclick={() => bukaHalaman(r.halaman)}
								class="flex min-h-[54px] w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-opacity active:opacity-75"
								style="border-color: var(--app-line);"
							>
								<div class="flex min-w-0 items-center gap-3">
									<svg
										class="h-[16px] w-[16px] shrink-0"
										style="color: var(--app-accent-teks);"
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										stroke-width="2"
										stroke-linecap="round"
										stroke-linejoin="round"
										aria-hidden="true"
									>
										<path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
										<path d="M3 3v5h5" />
										<path d="M12 7v5l3 2" />
									</svg>
									<div class="min-w-0">
										<p class="m-0 truncate text-sm font-bold" style="color: var(--app-ink);">
											{r.surahNama || `Halaman ${r.halaman}`}
											{#if r.surahArab}
												<span
													class="ml-1 font-[family-name:var(--font-quran)] text-base font-normal"
													style="color: var(--app-muted);"
												>
													{r.surahArab}
												</span>
											{/if}
										</p>
										<p class="angka m-0 text-[11.5px]" style="color: var(--app-muted);">
											Juz {r.juz} &middot; {waktuRelatif(r.ts)}
										</p>
									</div>
								</div>
								<span
									class="angka shrink-0 text-sm font-bold"
									style="color: var(--app-muted);"
								>
									{r.halaman}
								</span>
							</button>
						{/each}
					</div>
				</section>
			{/if}

			<!-- ===================== TAB 1 (DEFAULT): JUZ 1–30 ===================== -->
			{#if tab === 'juz'}
				<section class="space-y-1.5">
					<h1
						class="m-0 px-3.5 text-[11px] font-semibold tracking-wider uppercase"
						style="color: var(--app-muted);"
					>
						Daftar Juz (1 – 30)
					</h1>
					<div
						class="overflow-hidden rounded-2xl divide-y"
						style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
					>
						{#each meta.juz as j (j.juz)}
							<button
								type="button"
								onclick={() => bukaHalaman(j.hal)}
								class="flex min-h-[58px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-opacity active:opacity-75"
								style="border-color: var(--app-line);"
							>
								<div class="flex min-w-0 items-center gap-3">
									<span
										class="angka inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold"
										style="background-color: var(--app-accent-soft); color: var(--app-accent-teks);"
									>
										{j.juz}
									</span>
									<div class="min-w-0">
										<p class="m-0 truncate text-[15px] font-semibold" style="color: var(--app-ink);">
											Juz' {j.juz}
											<span class="angka text-xs font-normal" style="color: var(--app-muted);">
												&middot; {surahByNo.get(j.surah)?.nama || `Surah ${j.surah}`} : {j.ayat}
											</span>
										</p>
										{#if j.teks}
											<p
												dir="rtl"
												class="m-0 mt-0.5 truncate text-left font-[family-name:var(--font-quran)] text-[16px] leading-snug"
												style="color: var(--app-muted);"
											>
												{j.teks}
											</p>
										{/if}
									</div>
								</div>
								<span
									class="angka shrink-0 text-[15px] font-medium"
									style="color: var(--app-muted);"
								>
									{j.hal}
								</span>
							</button>
						{/each}
					</div>
				</section>

			<!-- ===================== TAB 2: SURAH (7 MANZIL + 114 SURAH) ===================== -->
			{:else if tab === 'surah'}
				<!-- 7 Manzil (Fami Bisyauqin) -->
				<section class="space-y-1.5">
					<div class="flex items-center justify-between px-3.5">
						<p
							class="m-0 text-[11px] font-semibold tracking-wider uppercase"
							style="color: var(--app-muted);"
						>
							7 Manzil (Fami Bisyauqin)
						</p>
						<span
							dir="rtl"
							class="font-[family-name:var(--font-quran)] text-base"
							style="color: var(--app-accent-teks);"
						>
							فَمِي بِشَوْقٍ
						</span>
					</div>
					<div
						class="overflow-hidden rounded-2xl divide-y"
						style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
					>
						{#each meta.manzil as m (m.no)}
							<button
								type="button"
								onclick={() => bukaManzil(m)}
								class="flex min-h-[62px] w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-opacity active:opacity-75"
								style="border-color: var(--app-line); background-color: {m.no === manzilKini
									? 'var(--app-accent-soft)'
									: 'transparent'};"
							>
								<div class="flex min-w-0 items-center gap-3">
									<span
										class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-[family-name:var(--font-quran)] text-lg"
										style="background-color: {m.no === manzilKini
											? 'var(--app-accent)'
											: 'var(--app-surface-alt)'}; color: {m.no === manzilKini
											? 'var(--app-accent-btn-ink)'
											: 'var(--app-accent-teks)'};"
									>
										{m.rumus}
									</span>
									<div class="min-w-0">
										<p
											class="m-0 flex flex-wrap items-center gap-1.5 text-sm font-bold"
											style="color: var(--app-ink);"
										>
											<span>Manzil {m.no} &middot; {m.hari}</span>
											{#if m.no === manzilKini}
												<span
													class="rounded px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase"
													style="background-color: var(--app-accent); color: var(--app-accent-btn-ink);"
												>
													Hari ini
												</span>
											{/if}
										</p>
										<p
											class="m-0 truncate text-xs font-semibold"
											style="color: var(--app-accent-teks);"
										>
											{m.namaDari} s.d. {m.namaSampai}
										</p>
										<p class="angka m-0 text-[10.5px]" style="color: var(--app-muted);">
											{m.jmlSurah} surah &middot; {m.ket} &middot; {m.jmlAyat} ayat
										</p>
									</div>
								</div>
								<span
									class="angka shrink-0 text-xs font-bold"
									style="color: var(--app-muted);"
								>
									{m.halAwal}–{m.halAkhir}
								</span>
							</button>
						{/each}
					</div>
				</section>

				<!-- 114 Surah dikelompokkan per Juz (bersih ala Ammu) -->
				{#each surahPerJuz as grp (grp.juz)}
					<section class="space-y-1.5">
						<p
							class="m-0 px-3.5 text-[11px] font-semibold tracking-wider uppercase"
							style="color: var(--app-muted);"
						>
							Juz' {grp.juz}
						</p>
						<div
							class="overflow-hidden rounded-2xl divide-y"
							style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
						>
							{#each grp.surah as s (s.no)}
								<button
									type="button"
									onclick={() => bukaHalaman(s.hal)}
									class="flex min-h-[58px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-opacity active:opacity-75"
									style="border-color: var(--app-line);"
								>
									<div class="min-w-0">
										<p
											class="m-0 flex flex-wrap items-center gap-2 text-[15px] font-semibold"
											style="color: var(--app-ink);"
										>
											<span>{s.no}. {s.nama}</span>
											<span class="font-[family-name:var(--font-quran)] text-lg font-normal">
												{s.arab}
											</span>
										</p>
										<p class="angka m-0 mt-0.5 text-xs" style="color: var(--app-muted);">
											{labelGolongan(s.tempat)} &middot; {s.ayat} ayat
										</p>
									</div>
									<span
										class="angka shrink-0 text-[15px] font-medium"
										style="color: var(--app-muted);"
									>
										{s.hal}
									</span>
								</button>
							{/each}
						</div>
					</section>
				{/each}

			<!-- ===================== TAB 3: PENANDA (BOOKMARK) ===================== -->
			{:else if tab === 'bookmark'}
				<section class="space-y-2">
					<h1
						class="m-0 px-3.5 text-[11px] font-semibold tracking-wider uppercase"
						style="color: var(--app-muted);"
					>
						Penanda Ayat (<span class="angka">{bookmarks.length}</span>)
					</h1>

					{#if bookmarks.length === 0}
						<div
							class="rounded-2xl p-8 text-center text-xs leading-relaxed"
							style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-muted);"
						>
							<svg
								class="mx-auto mb-2.5 h-6 w-6 opacity-45"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="1.8"
								aria-hidden="true"
							>
								<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
							</svg>
							Belum ada ayat yang ditandai. Tekan lama ayat saat membaca lalu pilih <strong>Tandai Ayat</strong>.
						</div>
					{:else}
						<div
							class="overflow-hidden rounded-2xl divide-y"
							style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
						>
							{#each bookmarks as b (b.key)}
								<div
									class="flex items-center justify-between gap-2 px-3.5 py-2.5"
									style="border-color: var(--app-line);"
								>
									<button
										type="button"
										onclick={() => bukaAyat(b.surah, b.ayat, b.halaman)}
										class="min-w-0 flex-1 text-left"
									>
										<p class="m-0 truncate text-sm font-bold" style="color: var(--app-ink);">
											{b.surahNama} : <span class="angka">{b.ayat}</span>
											{#if b.surahArab}
												<span
													class="ml-1 font-[family-name:var(--font-quran)] text-base font-normal"
													style="color: var(--app-muted);"
												>
													{b.surahArab}
												</span>
											{/if}
										</p>
										<p class="angka m-0 text-[11.5px]" style="color: var(--app-muted);">
											Halaman {b.halaman}
										</p>
									</button>
									<button
										type="button"
										aria-label="Hapus penanda {b.surahNama} ayat {b.ayat}"
										onclick={() => hapusPenanda(b)}
										class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-rose-500 transition hover:bg-rose-500/12"
									>
										<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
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
							class="min-h-[46px] w-full rounded-2xl pr-12 pl-4 text-sm outline-none"
							style="background-color: var(--app-search-bg); border: 1px solid var(--app-search-border); color: var(--app-search-ink);"
						/>
						{#if cariTeks}
							<button
								type="button"
								aria-label="Hapus kata pencarian"
								onclick={() => saatKetikCari('')}
								class="absolute top-1/2 right-1 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl"
								style="color: var(--app-muted);"
							>
								<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
									<path d="M18 6L6 18M6 6l12 12" />
								</svg>
							</button>
						{/if}
					</div>

					{#if indeksGalat && !indeksMemuat}
						<div
							class="flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs"
							style="background-color: var(--app-accent-soft); border: 1px solid var(--app-accent-border); color: var(--app-accent-teks);"
						>
							<span>{indeksGalat}</span>
							<button type="button" onclick={() => void siapkanIndeksCari()} class="shrink-0 font-bold underline">
								Coba lagi
							</button>
						</div>
					{/if}

					{#if !cariTeks.trim()}
						{#if riwayatCari.length > 0}
							<div class="space-y-1.5">
								<p class="m-0 px-2 text-[11px] font-semibold tracking-wider uppercase" style="color: var(--app-muted);">
									Terakhir Dicari
								</p>
								<div
									class="overflow-hidden rounded-2xl divide-y"
									style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
								>
									{#each riwayatCari as r (r)}
										<div class="flex items-center" style="border-color: var(--app-line);">
											<button
												type="button"
												onclick={() => isiCariCepat(r)}
												class="min-h-[44px] flex-1 px-4 text-left text-sm"
												style="color: var(--app-ink);"
											>
												<span dir="auto">{r}</span>
											</button>
											<button
												type="button"
												aria-label="Hapus riwayat {r}"
												onclick={() => (riwayatCari = hapusRiwayatCari(r))}
												class="inline-flex h-10 w-10 shrink-0 items-center justify-center"
												style="color: var(--app-muted);"
											>
												<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
													<path d="M18 6L6 18M6 6l12 12" />
												</svg>
											</button>
										</div>
									{/each}
								</div>
							</div>
						{/if}

						<div class="space-y-2">
							<p class="m-0 px-2 text-[11px] font-semibold tracking-wider uppercase" style="color: var(--app-muted);">
								Sering Dicari
							</p>
							<div class="flex flex-wrap gap-2">
								{#each SERING_DICARI as s (s)}
									<button
										type="button"
										onclick={() => isiCariCepat(s)}
										class="min-h-[36px] rounded-full px-3.5 text-xs font-bold"
										style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-ink);"
									>
										{s}
									</button>
								{/each}
							</div>
						</div>

						<div class="space-y-1.5">
							<p class="m-0 px-2 text-[11px] font-semibold tracking-wider uppercase" style="color: var(--app-muted);">
								Contoh Cara Mencari
							</p>
							<div
								class="overflow-hidden rounded-2xl divide-y"
								style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
							>
								{#each CARA_CARI as c (c.cara)}
									<button
										type="button"
										onclick={() => isiCariCepat(c.contoh)}
										class="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left"
										style="border-color: var(--app-line);"
									>
										<span class="text-sm" style="color: var(--app-ink);">{c.cara}</span>
										<span
											dir={c.arab ? 'rtl' : 'ltr'}
											class={c.arab
												? 'font-[family-name:var(--font-quran)] text-lg'
												: 'angka text-xs font-semibold'}
											style="color: var(--app-accent-teks);"
										>
											{c.contoh}
										</span>
									</button>
								{/each}
							</div>
						</div>
					{:else if indeksMemuat}
						<p class="py-8 text-center text-sm" style="color: var(--app-muted);">
							Menyiapkan daftar pencarian ayat…
						</p>
					{:else if hasilCariKosong}
						<div
							class="rounded-2xl px-6 py-10 text-center"
							style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
						>
							<p class="m-0 text-sm font-bold" style="color: var(--app-ink);">Tidak ditemukan hasil</p>
							<p class="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed" style="color: var(--app-muted);">
								Pencarian "{cariTeks.trim()}" tidak cocok dengan surah atau ayat. Coba ejaan lebih singkat atau nomor ayat seperti 2:255.
							</p>
						</div>
					{:else}
						<div class="flex flex-wrap gap-2" role="group" aria-label="Saring hasil pencarian">
							<button
								type="button"
								aria-pressed={saringanCari === 'semua'}
								onclick={() => (saringanCari = 'semua')}
								class="min-h-[34px] rounded-full px-3.5 text-xs font-bold"
								style="background-color: {saringanCari === 'semua'
									? 'var(--app-accent)'
									: 'var(--app-surface)'}; color: {saringanCari === 'semua'
									? 'var(--app-accent-btn-ink)'
									: 'var(--app-muted)'}; border: 1px solid {saringanCari === 'semua'
									? 'var(--app-accent)'
									: 'var(--app-line)'};"
							>
								Semua
							</button>
							<button
								type="button"
								aria-pressed={saringanCari === 'surah'}
								onclick={() => (saringanCari = 'surah')}
								class="min-h-[34px] rounded-full px-3.5 text-xs font-bold"
								style="background-color: {saringanCari === 'surah'
									? 'var(--app-accent)'
									: 'var(--app-surface)'}; color: {saringanCari === 'surah'
									? 'var(--app-accent-btn-ink)'
									: 'var(--app-muted)'}; border: 1px solid {saringanCari === 'surah'
									? 'var(--app-accent)'
									: 'var(--app-line)'};"
							>
								Surah ({hasilSurah.length})
							</button>
							{#if kenaArab.length > 0 || ayatRujukan}
								<button
									type="button"
									aria-pressed={saringanCari === 'ayat'}
									onclick={() => (saringanCari = 'ayat')}
									class="min-h-[34px] rounded-full px-3.5 text-xs font-bold"
									style="background-color: {saringanCari === 'ayat'
										? 'var(--app-accent)'
										: 'var(--app-surface)'}; color: {saringanCari === 'ayat'
										? 'var(--app-accent-btn-ink)'
										: 'var(--app-muted)'}; border: 1px solid {saringanCari === 'ayat'
										? 'var(--app-accent)'
										: 'var(--app-line)'};"
								>
									Ayat ({kenaArab.length || 1})
								</button>
							{/if}
							{#if kenaTerjemah.length > 0}
								<button
									type="button"
									aria-pressed={saringanCari === 'terjemah'}
									onclick={() => (saringanCari = 'terjemah')}
									class="min-h-[34px] rounded-full px-3.5 text-xs font-bold"
									style="background-color: {saringanCari === 'terjemah'
										? 'var(--app-accent)'
										: 'var(--app-surface)'}; color: {saringanCari === 'terjemah'
										? 'var(--app-accent-btn-ink)'
										: 'var(--app-muted)'}; border: 1px solid {saringanCari === 'terjemah'
										? 'var(--app-accent)'
										: 'var(--app-line)'};"
								>
									Terjemah ({kenaTerjemah.length})
								</button>
							{/if}
						</div>

						{#if rujukan && (saringanCari === 'semua' || saringanCari === 'ayat')}
							<div class="space-y-2">
								<p class="m-0 px-2 text-[11px] font-semibold tracking-wider uppercase" style="color: var(--app-muted);">
									Langsung ke Ayat
								</p>
								{#if rujukan.lebih}
									<p
										class="m-0 rounded-2xl px-4 py-3 text-sm"
										style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-muted);"
									>
										Surah {surahByNo.get(rujukan.surah)?.nama} hanya memiliki {surahByNo.get(rujukan.surah)?.ayat} ayat.
									</p>
								{:else if ayatRujukan}
									<div
										class="space-y-2.5 rounded-2xl p-4"
										style="background-color: var(--app-surface); border: 1px solid var(--app-accent-border);"
									>
										<div class="flex items-center justify-between gap-2">
											<p class="m-0 text-sm font-bold" style="color: var(--app-ink);">
												QS. {ayatRujukan.nama} : <span class="angka">{ayatRujukan.ayat}</span>
											</p>
											<p class="angka m-0 text-xs font-semibold" style="color: var(--app-accent-teks);">
												Halaman {ayatRujukan.hal}
											</p>
										</div>
										{#if ayatRujukan.arab}
											<p
												dir="rtl"
												class="m-0 font-[family-name:var(--font-quran)] text-xl leading-loose"
												style="color: var(--app-ink);"
											>
												{ayatRujukan.arab}
											</p>
										{/if}
										{#if ayatRujukan.terjemah}
											<p class="m-0 text-sm leading-relaxed" style="color: var(--app-muted);">
												{ayatRujukan.terjemah}
											</p>
										{/if}
										<button
											type="button"
											onclick={() => bukaAyat(ayatRujukan.surah, ayatRujukan.ayat, ayatRujukan.hal)}
											class="min-h-[38px] rounded-xl px-4 text-xs font-bold"
											style="background-color: var(--app-accent); color: var(--app-accent-btn-ink);"
										>
											Buka di Mushaf
										</button>
									</div>
								{/if}
							</div>
						{/if}

						{#if hasilSurah.length > 0 && (saringanCari === 'semua' || saringanCari === 'surah')}
							<div class="space-y-1.5">
								<p class="m-0 px-2 text-[11px] font-semibold tracking-wider uppercase" style="color: var(--app-muted);">
									Surah
								</p>
								<div
									class="overflow-hidden rounded-2xl divide-y"
									style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
								>
									{#each hasilSurah as s (s.no)}
										<button
											type="button"
											onclick={() => {
												riwayatCari = catatRiwayatCari(cariTeks);
												bukaHalaman(s.hal);
											}}
											class="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left"
											style="border-color: var(--app-line);"
										>
											<span class="text-sm font-bold" style="color: var(--app-ink);">
												{s.no}. {s.nama}
												<span class="font-normal" style="color: var(--app-muted);">({s.arti})</span>
											</span>
											<span class="angka shrink-0 text-xs font-semibold" style="color: var(--app-muted);">
												{s.hal}
											</span>
										</button>
									{/each}
								</div>
							</div>
						{/if}

						{#if hasilAyatTampil.length > 0}
							<div class="space-y-1.5">
								<p
									class="m-0 px-2 text-[11px] font-semibold tracking-wider uppercase"
									style="color: var(--app-muted);"
									aria-live="polite"
								>
									<span class="angka">{totalAyatKena}</span> ayat ditemukan
								</p>
								<div
									class="overflow-hidden rounded-2xl divide-y"
									style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
								>
									{#each hasilAyatTampil as a (a.key)}
										<button
											type="button"
											onclick={() => bukaAyat(a.surah, a.ayat, a.hal)}
											class="block w-full space-y-1.5 px-4 py-3.5 text-left"
											style="border-color: var(--app-line);"
										>
											<div class="flex items-center justify-between gap-2">
												<span class="text-xs font-bold" style="color: var(--app-accent-teks);">
													QS. {a.nama} : <span class="angka">{a.ayat}</span>
												</span>
												<span class="angka text-xs" style="color: var(--app-muted);">
													{a.juz ? `Juz ${a.juz}, hal. ${a.hal}` : `Hal. ${a.hal}`}
												</span>
											</div>

											{#if a.arab}
												<p
													dir="rtl"
													class="m-0 font-[family-name:var(--font-quran)] text-xl leading-loose"
													style="color: var(--app-ink);"
												>
													{#each berhurufArab ? sorotArab(a.arab, kueriAktif) : [{ teks: a.arab, sorot: false }] as pot, i (i)}
														{#if pot.sorot}
															<mark
																class="rounded px-0.5"
																style="background-color: var(--app-accent-soft); color: var(--app-accent-teks);"
															>
																{pot.teks}
															</mark>
														{:else}
															{pot.teks}
														{/if}
													{/each}
												</p>
											{/if}

											{#if a.terjemah}
												<p class="m-0 text-xs leading-relaxed" style="color: var(--app-muted);">
													{#each berhurufArab ? [{ teks: a.terjemah, sorot: false }] : sorotLatin(a.terjemah, kueriAktif) as pot, i (i)}
														{#if pot.sorot}
															<mark
																class="rounded px-0.5 font-semibold"
																style="background-color: var(--app-accent-soft); color: var(--app-accent-teks);"
															>
																{pot.teks}
															</mark>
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
										class="min-h-[42px] w-full rounded-2xl text-xs font-bold"
										style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-ink);"
									>
										Tampilkan lagi (<span class="angka">{totalAyatKena - batasHasil}</span> ayat)
									</button>
								{/if}
							</div>
						{/if}
					{/if}
				</section>
			{/if}
		{/if}
	</div>

	<!-- Tawaran kecil di bawah layar: satu-satunya jalan ke dialog unduhan -->
	{#if tawaranTampil}
		<div
			class="fixed inset-x-3 z-30 mx-auto flex max-w-md items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 shadow-xl"
			style="bottom: max(14px, env(safe-area-inset-bottom, 14px)); background-color: var(--app-surface); border: 1px solid var(--app-accent-border);"
		>
			<p class="angka m-0 truncate text-xs font-extrabold" style="color: var(--app-ink);">
				{tawaranTampil.teks}
			</p>
			<button
				type="button"
				onclick={() => (modalUnduhBuka = true)}
				class="min-h-[34px] shrink-0 rounded-xl px-3.5 text-xs font-extrabold"
				style="background-color: var(--app-accent); color: var(--app-accent-btn-ink);"
			>
				{tawaranTampil.tombol}
			</button>
		</div>
	{/if}

	<!-- Dialog Unduh Data Al-Qur'an: boleh ditutup kapan saja, unduhannya tetap berjalan -->
	{#if modalUnduhBuka}
		<div
			role="dialog"
			aria-modal="true"
			aria-label="Unduh Data Al-Qur'an"
			tabindex="-1"
			class="app-lapis z-50 flex items-center justify-center p-4"
		>
			<button
				type="button"
				aria-label="Tutup dialog unduh"
				onclick={() => (modalUnduhBuka = false)}
				class="absolute inset-0 border-0 p-0"
				style="background-color: var(--app-sheet-backdrop);"
			></button>

			<div
				class="relative z-10 w-full max-w-sm space-y-4 rounded-3xl p-5 shadow-2xl"
				style="background-color: var(--app-surface); border: 1px solid var(--app-accent-border); color: var(--app-ink);"
			>
				<div class="space-y-1 text-center">
					<h2 class="font-serif-judul m-0 text-[18px] font-bold">Unduh Data Al-Qur'an</h2>
					<p class="angka m-0 text-xs" style="color: var(--app-muted);">
						{#if tahapUnduh === 'mengunduh'}
							Boleh ditutup, unduhan tetap berjalan
						{:else if tahapUnduh === 'terhenti'}
							{unduhanMushaf.keterangan} &middot; tinggal dilanjutkan
						{:else if tahapUnduh === 'siap'}
							{unduhanMushaf.keterangan}
						{:else}
							Sekitar 50 MB &middot; disarankan memakai Wi-Fi
						{/if}
					</p>
				</div>

				{#if tahapUnduh === 'mengunduh' || unduhanMushaf.progres.persen === 100}
					<div class="space-y-1.5">
						<div class="flex items-center justify-between text-[11px] font-bold">
							<span class="truncate" style="color: var(--app-accent-teks);">
								{unduhanMushaf.progres.label || 'Mengunduh…'}
							</span>
							<span class="angka">{unduhanMushaf.progres.persen}%</span>
						</div>
						<div
							class="h-2 overflow-hidden rounded-full"
							style="background-color: var(--app-surface-alt);"
						>
							<div
								class="h-full transition-all duration-200"
								style="width: {unduhanMushaf.progres.persen}%; background-color: var(--app-accent);"
							></div>
						</div>
					</div>
				{/if}

				{#if unduhanMushaf.galat}
					<p
						role="alert"
						class="m-0 rounded-xl px-3 py-2 text-xs font-semibold text-rose-500"
						style="background-color: rgba(225, 29, 72, 0.12);"
					>
						{unduhanMushaf.galat}
					</p>
				{/if}

				<div class="flex items-center gap-2 pt-1">
					{#if tahapUnduh !== 'siap'}
						<button
							type="button"
							onclick={() =>
								tahapUnduh === 'mengunduh' ? unduhanMushaf.batalkan() : (modalUnduhBuka = false)}
							class="min-h-[42px] flex-1 rounded-xl text-xs font-bold"
							style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line); color: var(--app-muted);"
						>
							{tahapUnduh === 'mengunduh' ? 'Batalkan' : 'Nanti Saja'}
						</button>
					{/if}
					<button
						type="button"
						onclick={() =>
							tahapUnduh === 'mengunduh' || tahapUnduh === 'siap'
								? (modalUnduhBuka = false)
								: mulaiUnduh()}
						class="min-h-[42px] flex-1 rounded-xl text-xs font-extrabold"
						style="background-color: var(--app-accent); color: var(--app-accent-btn-ink);"
					>
						{#if tahapUnduh === 'mengunduh' || tahapUnduh === 'siap'}
							Tutup
						{:else}
							{tahapUnduh === 'terhenti' ? 'Lanjutkan' : 'Unduh Sekarang'}
						{/if}
					</button>
				</div>
			</div>
		</div>
	{/if}
</div>
