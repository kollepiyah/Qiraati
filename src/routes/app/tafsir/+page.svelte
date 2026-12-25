<script lang="ts">
	// Layar penuh Terjemah & Tafsir (mengikuti 4 tangkapan layar NU Online dalam tema Qahwa).
	// Mode 1: Pencarian kata pada Terjemah, Tafsir Tahlili, dan Tafsir Wajiz + tombol Lihat per Ayat.
	// Mode 2: Baca per Ayat cepat (muat meta lokal + halaman juz terkait + tafsir Kemenag paralel
	// tanpa menunggu indeks pencarian penuh), teks Arab resmi Ammu (LPMQ Isep Misbah), pemilih 114 surah/ayat,
	// pengatur ukuran teks aA, tautan Buka di Mushaf, dan 3 tab Terjemah / Tahlili / Wajiz.
	import { untrack } from 'svelte';
	import { page } from '$app/state';
	import { situs } from '#lib/stores/situs.svelte';
	import { appGuru } from '#lib/stores/appGuru.svelte';
	import { tutupDenganKembali } from '#lib/stores/langkahKembali.svelte';
	import IkonMenu3D from '#lib/components/app/IkonMenu3D.svelte';
	import {
		ambilTafsirTersimpanLokal,
		muatHalamanQuran,
		muatIndeksArab,
		muatIndeksPencarian,
		muatMetaQuran,
		muatTafsirLengkapSurah,
		type ItemTafsirTersimpan,
		type TafsirAyatLengkap
	} from '#lib/quran/layanan';
	import {
		bacaRujukan,
		cariSurah,
		cariTerjemah,
		rapikanKueri,
		sorotLatin,
		type BarisTerjemahMentah,
		type IndeksArabItem
	} from '#lib/quran/cari';
	import { angkaArab, type HalamanQuranData, type MetaQuran, type SurahMeta } from '#lib/quran/waqaf';

	type ModeTafsir = 'cari' | 'ayat';
	type TabIsiTafsir = 'terjemah' | 'tahlili' | 'wajiz';

	interface AyatCepat {
		surah: number;
		ayat: number;
		hal: number;
		juz: number;
		arab: string;
		terjemah: string;
	}

	const idt = $derived(situs.pengaturan.identitas);
	// Teks, bukan page.url: menutup lembar lewat Kembali mengganti objek alamatnya walau isinya sama
	const kueriAlamat = $derived(page.url.search);

	let mode = $state<ModeTafsir>('cari');
	// Dibuka langsung dari tautan berarti tidak ada hasil pencarian untuk didatangi lagi
	let ayatDariCari = $state(false);
	let tab = $state<TabIsiTafsir>('terjemah');
	let surahNo = $state(1);
	let ayatNo = $state(1);
	let kataCari = $state('');
	let kueriAktif = $state('');

	let meta = $state<MetaQuran>({ surah: [], juz: [], manzil: [], p2j: {} });
	let indeksTerjemah = $state<BarisTerjemahMentah[]>([]);
	let indeksArab = $state<IndeksArabItem[]>([]);
	let daftarTafsirLokal = $state<ItemTafsirTersimpan[]>([]);

	let indeksCariMemuat = $state(false);
	let indeksCariSiap = $state(false);
	let galatIndeks = $state('');

	let ayatCepat = $state<AyatCepat | null>(null);
	let memuatAyat = $state(false);
	let galatAyat = $state('');

	let petaTafsirSurah = $state<Record<string, TafsirAyatLengkap>>({});
	let surahTafsirTermuat = $state(0);
	let memuatTafsir = $state(false);
	let galatTafsir = $state('');

	let pemilihTerbuka = $state(false);
	let cariSurahPemilih = $state('');
	let surahDiPemilih = $state<SurahMeta | null>(null);
	let ayatDariDaftarSurah = $state(false);
	let timerKetik: ReturnType<typeof setTimeout> | null = null;
	let tiketAyat = 0;

	tutupDenganKembali(
		() => mode === 'ayat' && ayatDariCari,
		() => (mode = 'cari')
	);
	tutupDenganKembali(
		() => pemilihTerbuka,
		() => (pemilihTerbuka = false)
	);
	tutupDenganKembali(
		() => pemilihTerbuka && surahDiPemilih !== null && ayatDariDaftarSurah,
		() => (surahDiPemilih = null)
	);

	const surahByNo = $derived(new Map<number, SurahMeta>(meta.surah.map((s) => [s.no, s])));
	const surahAktif = $derived(surahByNo.get(surahNo) ?? null);
	const arabByKey = $derived(new Map(indeksArab.map((r) => [`${r.surah}:${r.ayat}`, r])));
	const terjemahByKey = $derived(new Map(indeksTerjemah.map((r) => [`${r[0]}:${r[1]}`, r])));

	const kunciAktif = $derived(`${surahNo}:${ayatNo}`);
	const entriArabIndeks = $derived(arabByKey.get(kunciAktif) ?? null);
	const entriTerjemahIndeks = $derived(terjemahByKey.get(kunciAktif) ?? null);

	const teksArabAktif = $derived(
		entriArabIndeks?.teks ||
			(ayatCepat && ayatCepat.surah === surahNo && ayatCepat.ayat === ayatNo ? ayatCepat.arab : '')
	);
	const teksTerjemahAktif = $derived(
		entriTerjemahIndeks?.[3] ||
			(ayatCepat && ayatCepat.surah === surahNo && ayatCepat.ayat === ayatNo ? ayatCepat.terjemah : '')
	);
	const halamanAktif = $derived(
		entriArabIndeks?.hal ||
			entriTerjemahIndeks?.[2] ||
			(ayatCepat && ayatCepat.surah === surahNo && ayatCepat.ayat === ayatNo ? ayatCepat.hal : 0) ||
			surahAktif?.hal ||
			1
	);
	const juzAktif = $derived(
		entriArabIndeks?.juz ||
			(ayatCepat && ayatCepat.surah === surahNo && ayatCepat.ayat === ayatNo ? ayatCepat.juz : 0) ||
			surahAktif?.juz ||
			1
	);

	const entriTafsirAktif = $derived(
		surahTafsirTermuat === surahNo ? (petaTafsirSurah[String(ayatNo)] ?? null) : null
	);

	const ukuranFontCss = $derived(
		appGuru.ukuranTafsir === 'kecil'
			? '0.86rem'
			: appGuru.ukuranTafsir === 'besar'
				? '1.08rem'
				: '0.95rem'
	);

	const paragrafTahlili = $derived.by(() => {
		const mentah = entriTafsirAktif?.tahlili || '';
		return mentah
			.split(/\n+/)
			.map((p) => p.trim())
			.filter(Boolean);
	});

	const paragrafWajiz = $derived.by(() => {
		const mentah = entriTafsirAktif?.wajiz || '';
		return mentah
			.split(/\n+/)
			.map((p) => p.trim())
			.filter(Boolean);
	});

	const rujukanCari = $derived(bacaRujukan(kueriAktif, meta.surah));

	const hasilTerjemah = $derived.by(() => {
		if (!kueriAktif || tab !== 'terjemah') return [];
		return cariTerjemah(indeksTerjemah, kueriAktif).slice(0, 40);
	});

	const hasilTafsirCari = $derived.by(() => {
		if (!kueriAktif || tab === 'terjemah') return [];
		const q = kueriAktif.toLowerCase();
		if (q.length < 2) return [];
		const bidang: 'tahlili' | 'wajiz' = tab === 'tahlili' ? 'tahlili' : 'wajiz';
		return daftarTafsirLokal
			.filter((item) => item[bidang].toLowerCase().includes(q))
			.slice(0, 40);
	});

	const daftarSurahPemilih = $derived.by(() => {
		const q = cariSurahPemilih.trim();
		if (!q) return meta.surah;
		return cariSurah(meta.surah, q);
	});

	function ekstrakKataAyat(pg: HalamanQuranData, s: number, a: number): string {
		const kata: string[] = [];
		for (const baris of pg.l || []) {
			if (baris.t !== 'a' || !baris.w?.length) continue;
			for (const w of baris.w) {
				if (w[0] === s && w[1] === a && !w[4] && w[3]) {
					kata.push(w[3]);
				}
			}
		}
		return kata.join(' ').trim();
	}

	function cuplikanTeks(teks: string, q: string): string {
		const bersih = teks.replace(/\s+/g, ' ').trim();
		if (bersih.length <= 180) return bersih;
		const idx = bersih.toLowerCase().indexOf(q.toLowerCase());
		if (idx < 0) return `${bersih.slice(0, 175)}...`;
		const awal = Math.max(0, idx - 55);
		const akhir = Math.min(bersih.length, idx + 125);
		return `${awal > 0 ? '...' : ''}${bersih.slice(awal, akhir)}${akhir < bersih.length ? '...' : ''}`;
	}

	async function pastikanMeta() {
		if (meta.surah.length > 0) return meta;
		meta = await muatMetaQuran();
		return meta;
	}

	async function siapkanIndeksCari() {
		if (indeksCariSiap || indeksCariMemuat) return;
		indeksCariMemuat = true;
		galatIndeks = '';
		try {
			await pastikanMeta();
			const [t, a] = await Promise.all([muatIndeksPencarian(), muatIndeksArab()]);
			indeksTerjemah = t;
			indeksArab = a;
			indeksCariSiap = true;
		} catch (e) {
			galatIndeks =
				e instanceof Error
					? e.message
					: "Data pencarian Al-Qur'an belum dapat dimuat. Periksa sambungan internet Anda.";
		} finally {
			indeksCariMemuat = false;
		}
	}

	/** Memuat teks Arab & terjemah 1 ayat dengan cepat dari berkas juz halaman terkait (sumber resmi Ammu). */
	async function muatAyatCepat(s: number, a: number) {
		const key = `${s}:${a}`;
		if (arabByKey.has(key) && terjemahByKey.has(key)) {
			galatAyat = '';
			memuatAyat = false;
			return;
		}
		const tiket = ++tiketAyat;
		memuatAyat = true;
		galatAyat = '';
		try {
			const m = await pastikanMeta();
			const infoSurah = m.surah.find((x) => x.no === s);
			if (!infoSurah) return;

			const halAwal = infoSurah.hal || 1;
			const halAkhir = infoSurah.halAkhir || halAwal;
			// Perkirakan halaman awal pencarian secara proporsional agar surah panjang (Al-Baqarah) tetap cepat
			const rasio = infoSurah.ayat > 1 ? (a - 1) / (infoSurah.ayat - 1) : 0;
			const halTebak = Math.min(
				halAkhir,
				Math.max(halAwal, Math.round(halAwal + rasio * (halAkhir - halAwal)))
			);

			let halKetemu = halTebak;
			let arabBagian: string[] = [];
			let terjemah = '';
			let juz = infoSurah.juz || 1;

			// Cek mulai dari halaman perkiraan, lalu meluas ke kiri/kanan dalam rentang surah
			const urutanCek: number[] = [halTebak];
			for (let d = 1; d <= halAkhir - halAwal; d++) {
				if (halTebak - d >= halAwal) urutanCek.push(halTebak - d);
				if (halTebak + d <= halAkhir) urutanCek.push(halTebak + d);
			}

			for (const p of urutanCek) {
				if (tiket !== tiketAyat) return;
				const pg = await muatHalamanQuran(p);
				if (!pg) continue;
				const teksDiHal = ekstrakKataAyat(pg, s, a);
				const trDiHal = pg.tr?.[key] || '';
				if (teksDiHal || trDiHal) {
					halKetemu = pg.p;
					juz = pg.j || juz;
					if (teksDiHal) arabBagian.push(teksDiHal);
					if (trDiHal) terjemah = trDiHal;

					// Ayat panjang bisa berlanjut ke halaman sebelah (p-1 atau p+1)
					if (p - 1 >= halAwal) {
						const pgPrev = await muatHalamanQuran(p - 1);
						const teksPrev = pgPrev ? ekstrakKataAyat(pgPrev, s, a) : '';
						if (teksPrev) {
							arabBagian.unshift(teksPrev);
							halKetemu = pgPrev!.p;
							if (!terjemah && pgPrev?.tr?.[key]) terjemah = pgPrev.tr[key]!;
						}
					}
					if (p + 1 <= halAkhir) {
						const pgNext = await muatHalamanQuran(p + 1);
						const teksNext = pgNext ? ekstrakKataAyat(pgNext, s, a) : '';
						if (teksNext) {
							arabBagian.push(teksNext);
							if (!terjemah && pgNext?.tr?.[key]) terjemah = pgNext.tr[key]!;
						}
					}
					break;
				}
			}

			if (tiket !== tiketAyat) return;
			ayatCepat = {
				surah: s,
				ayat: a,
				hal: halKetemu,
				juz,
				arab: arabBagian.join(' ').trim(),
				terjemah
			};
		} catch (e) {
			if (tiket === tiketAyat) {
				galatAyat =
					e instanceof Error
						? e.message
						: 'Teks ayat belum dapat dimuat. Periksa sambungan internet Anda.';
			}
		} finally {
			if (tiket === tiketAyat) memuatAyat = false;
		}
	}

	async function muatTafsirAktif(noSurah: number) {
		if (surahTafsirTermuat === noSurah && Object.keys(petaTafsirSurah).length > 0) return;
		memuatTafsir = true;
		galatTafsir = '';
		try {
			const hasil = await muatTafsirLengkapSurah(noSurah);
			petaTafsirSurah = hasil;
			surahTafsirTermuat = noSurah;
			daftarTafsirLokal = await ambilTafsirTersimpanLokal();
		} catch (e) {
			petaTafsirSurah = {};
			surahTafsirTermuat = 0;
			galatTafsir =
				e instanceof Error
					? e.message
					: 'Tafsir belum dapat dimuat. Pastikan perangkat terhubung ke internet.';
		} finally {
			memuatTafsir = false;
		}
	}

	async function siapkanTafsirUntukCari() {
		daftarTafsirLokal = await ambilTafsirTersimpanLokal();
		if (daftarTafsirLokal.length === 0) {
			await Promise.allSettled([1, 36, 67, 112, 113, 114].map((s) => muatTafsirLengkapSurah(s)));
			daftarTafsirLokal = await ambilTafsirTersimpanLokal();
		}
	}

	function bukaPerAyat(s: number, a: number, targetTab?: TabIsiTafsir) {
		surahNo = Math.min(114, Math.max(1, s));
		const maks = surahByNo.get(surahNo)?.ayat || 286;
		ayatNo = Math.min(maks, Math.max(1, a));
		if (targetTab) tab = targetTab;
		if (mode === 'cari') ayatDariCari = true;
		mode = 'ayat';
		pemilihTerbuka = false;
		surahDiPemilih = null;
		void muatAyatCepat(surahNo, ayatNo);
		void muatTafsirAktif(surahNo);
	}

	function geserAyat(delta: number) {
		const maks = surahAktif?.ayat || 7;
		const baru = ayatNo + delta;
		if (baru >= 1 && baru <= maks) {
			ayatNo = baru;
			void muatAyatCepat(surahNo, ayatNo);
			return;
		}
		if (baru > maks && surahNo < 114) {
			bukaPerAyat(surahNo + 1, 1);
		} else if (baru < 1 && surahNo > 1) {
			const prev = surahByNo.get(surahNo - 1);
			bukaPerAyat(surahNo - 1, prev?.ayat || 1);
		}
	}

	function saatKetik(val: string) {
		kataCari = val;
		if (val.trim().length >= 2) {
			void siapkanIndeksCari();
			if (tab !== 'terjemah') void siapkanTafsirUntukCari();
		}
		if (timerKetik) clearTimeout(timerKetik);
		timerKetik = setTimeout(() => {
			kueriAktif = rapikanKueri(val);
		}, 180);
	}

	function pilihTab(t: TabIsiTafsir) {
		tab = t;
		if (mode === 'cari' && t !== 'terjemah') {
			void siapkanTafsirUntukCari();
		}
	}

	function bukaDariAlamat(params: URLSearchParams) {
		const qParam = params.get('q') || '';
		const mParam = params.get('mode');
		const sParam = Number(params.get('surah') || 0);
		const aParam = Number(params.get('ayat') || 0);
		const tParam = params.get('tab');

		let modeAwal: ModeTafsir = 'cari';
		let sAwal = 1;
		let aAwal = 1;

		if (tParam === 'terjemah' || tParam === 'tahlili' || tParam === 'wajiz') {
			tab = tParam;
		}
		if (qParam) {
			kataCari = qParam;
			kueriAktif = rapikanKueri(qParam);
			modeAwal = 'cari';
		} else if (mParam === 'ayat' || sParam > 0) {
			modeAwal = 'ayat';
			if (sParam >= 1 && sParam <= 114) sAwal = sParam;
			if (aParam >= 1) aAwal = aParam;
		}
		mode = modeAwal;
		ayatDariCari = false;
		surahNo = sAwal;
		ayatNo = aAwal;

		// Jalankan pemuatan meta lokal & konten aktif secara paralel tanpa saling memblokir
		void pastikanMeta();
		if (modeAwal === 'ayat') {
			void muatAyatCepat(sAwal, aAwal);
			void muatTafsirAktif(sAwal);
		} else {
			if (qParam) void siapkanIndeksCari();
			void ambilTafsirTersimpanLokal().then((d) => (daftarTafsirLokal = d));
		}
	}

	// Hanya alamat yang memicunya: data yang selesai dimuat tidak boleh mengembalikan layar ke awal
	$effect(() => {
		const params = new URLSearchParams(kueriAlamat);
		untrack(() => bukaDariAlamat(params));
		return () => {
			if (timerKetik) clearTimeout(timerKetik);
		};
	});
</script>

<svelte:head>
	<title>Terjemah &amp; Tafsir - {idt.nama_navbar || 'iQiraati'}</title>
</svelte:head>

<div class="flex min-h-dvh w-full flex-col">
	{#if mode === 'cari'}
		<!-- ===================== MODE 1: PENCARIAN TERJEMAH & TAFSIR ===================== -->
		<header
			class="sticky top-0 z-20"
			style="padding-top: env(safe-area-inset-top, 0px); background-color: var(--app-surface); border-bottom: 1px solid var(--app-line);"
		>
			<div class="app-pita flex h-[54px] items-center gap-2" style="--tepi: 0.625rem;">
			<a
				href="/app"
				aria-label="Kembali ke Beranda"
				class="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full no-underline"
				style="color: var(--app-ink);"
			>
				<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<path d="m15 18-6-6 6-6" />
				</svg>
			</a>

			<div class="relative flex flex-1 items-center">
				<svg
					class="pointer-events-none absolute left-3 h-4 w-4"
					style="color: var(--app-search-placeholder);"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
				>
					<circle cx="11" cy="11" r="7.5" />
					<path d="m20 20-3.8-3.8" />
				</svg>
				<input
					type="search"
					value={kataCari}
					oninput={(e) => saatKetik((e.currentTarget as HTMLInputElement).value)}
					placeholder="Tulis kata pencarian"
					aria-label="Tulis kata pencarian dalam terjemah atau tafsir"
					autocomplete="off"
					class="h-[38px] w-full rounded-[10px] pr-8 pl-9 text-[13.8px] outline-none"
					style="background-color: var(--app-search-bg); border: 1px solid var(--app-search-border); color: var(--app-search-ink);"
				/>
				{#if kataCari}
					<button
						type="button"
						onclick={() => saatKetik('')}
						aria-label="Hapus kata pencarian"
						class="absolute right-1 inline-flex h-[32px] w-[32px] items-center justify-center rounded-full"
						style="color: var(--app-muted);"
					>
						&times;
					</button>
				{/if}
			</div>
			</div>
		</header>

		<!-- 3 Tab -->
		<div
			role="tablist"
			aria-label="Pilihan bidang pencarian"
			class="app-pita grid shrink-0 grid-cols-3"
			style="--tepi: 0px; background-color: var(--app-surface); border-bottom: 1px solid var(--app-line);"
		>
			{#each [
				{ id: 'terjemah', label: 'Terjemah' },
				{ id: 'tahlili', label: 'Tafsir Tahlili' },
				{ id: 'wajiz', label: 'Tafsir Wajiz' }
			] as t (t.id)}
				<button
					type="button"
					role="tab"
					aria-selected={tab === t.id}
					onclick={() => pilihTab(t.id as TabIsiTafsir)}
					class="relative h-[44px] text-[13px] transition-colors {tab === t.id ? 'font-bold' : 'font-semibold'}"
					style="color: {tab === t.id ? 'var(--app-ink)' : 'var(--app-muted)'};"
				>
					{t.label}
					{#if tab === t.id}
						<span
							aria-hidden="true"
							class="absolute inset-x-4 bottom-0 h-[3px] rounded-t-[3px]"
							style="background-color: var(--app-accent);"
						></span>
					{/if}
				</button>
			{/each}
		</div>

		<!-- Isi Mode 1 -->
		{#if !kueriAktif}
			<div class="flex flex-1 flex-col items-center justify-center px-7 pt-10 pb-[calc(var(--app-dok)+4rem)] text-center">
				<IkonMenu3D jenis="tafsir" ukuran={86} />
				<h1 class="mt-5 mb-2 text-[16px] font-bold" style="color: var(--app-ink);">
					Cari Kata dalam Terjemah/Tafsir Al-Qur'an
				</h1>
				<p class="m-0 max-w-[290px] text-[13.5px] leading-[1.55]" style="color: var(--app-muted);">
					Tulis kata kunci pencarian pada kolom di atas untuk mencarinya dalam terjemah, tafsir tahlili, dan tafsir wajiz.
				</p>
				<p class="my-4 text-[12.5px]" style="color: var(--app-muted);">atau</p>
				<button
					type="button"
					onclick={() => bukaPerAyat(surahNo, ayatNo, tab)}
					class="min-h-[44px] rounded-[10px] px-5 text-[13.5px] font-bold transition-transform active:scale-95"
					style="background-color: var(--app-surface); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
				>
					Lihat Terjemah &amp; Tafsir per Ayat
				</button>
			</div>
		{:else}
			<div class="app-pita flex-1 space-y-2.5 pt-4 pb-[calc(var(--app-dok)+2.5rem)]">
				{#if indeksCariMemuat}
					<p class="py-8 text-center text-[13.5px]" style="color: var(--app-muted);">
						Menyiapkan daftar ayat dan terjemahan...
					</p>
				{:else if galatIndeks}
					<div
						class="rounded-[14px] p-4 text-center text-[13px]"
						style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-muted);"
					>
						<p class="m-0">{galatIndeks}</p>
						<button
							type="button"
							onclick={siapkanIndeksCari}
							class="mt-3 min-h-[38px] rounded-full px-4 text-[12.5px] font-bold"
							style="background-color: var(--app-accent); color: var(--app-accent-btn-ink);"
						>
							Coba Lagi
						</button>
					</div>
				{:else}
					{#if rujukanCari && !rujukanCari.lebih}
						<button
							type="button"
							onclick={() => bukaPerAyat(rujukanCari.surah, rujukanCari.ayat, tab)}
							class="w-full rounded-[14px] px-3.5 py-3 text-left"
							style="background-color: var(--app-accent-soft); border: 1px solid var(--app-accent-border);"
						>
							<strong class="block text-[13px] font-bold" style="color: var(--app-accent-teks);">
								Buka QS. {surahByNo.get(rujukanCari.surah)?.nama || `Surah ${rujukanCari.surah}`}: Ayat {rujukanCari.ayat}
							</strong>
							<span class="mt-0.5 block text-[12px]" style="color: var(--app-ink);">
								Ketuk untuk langsung membuka terjemah &amp; tafsir ayat ini.
							</span>
						</button>
					{/if}

					{#if tab === 'terjemah'}
						{#if hasilTerjemah.length === 0}
							<div
								class="rounded-[14px] p-5 text-center text-[13.5px]"
								style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-muted);"
							>
								Belum ditemukan terjemahan yang memuat "{kueriAktif}". Coba kata minimal 3 huruf atau ketik nomor surah:ayat (misal 1:5).
							</div>
						{:else}
							<p class="angka m-0 text-[12px]" style="color: var(--app-muted);">
								Menampilkan {hasilTerjemah.length} hasil teratas di Terjemah Kemenag RI
							</p>
							{#each hasilTerjemah as baris (`${baris[0]}:${baris[1]}`)}
								<button
									type="button"
									onclick={() => bukaPerAyat(baris[0], baris[1], 'terjemah')}
									class="w-full rounded-[14px] px-3.5 py-3 text-left transition-opacity active:opacity-80"
									style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
								>
									<strong class="block text-[13px] font-bold" style="color: var(--app-accent-teks);">
										QS. {surahByNo.get(baris[0])?.nama || `Surah ${baris[0]}`}: Ayat {baris[1]}
									</strong>
									<p class="m-0 mt-1 text-[13px] leading-[1.5]" style="color: var(--app-ink);">
										{#each sorotLatin(baris[3], kueriAktif) as pot}
											{#if pot.sorot}
												<mark
													class="rounded px-0.5 font-bold"
													style="background-color: var(--app-accent-soft); color: var(--app-accent-teks);"
												>{pot.teks}</mark>
											{:else}
												{pot.teks}
											{/if}
										{/each}
									</p>
								</button>
							{/each}
						{/if}
					{:else}
						{#if hasilTafsirCari.length === 0}
							<div
								class="rounded-[14px] p-5 text-center text-[13.5px]"
								style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-muted);"
							>
								<p class="m-0">
									Belum ditemukan kata "{kueriAktif}" pada tafsir surah yang sudah tersimpan di perangkat.
								</p>
								<button
									type="button"
									onclick={() => bukaPerAyat(surahNo, ayatNo, tab)}
									class="mt-3.5 min-h-[40px] rounded-[10px] px-4 text-[13px] font-bold"
									style="background-color: var(--app-accent-soft); border: 1px solid var(--app-accent-border); color: var(--app-accent-teks);"
								>
									Buka Tafsir per Ayat
								</button>
							</div>
						{:else}
							{#each hasilTafsirCari as item (`${item.surah}:${item.ayat}`)}
								<button
									type="button"
									onclick={() => bukaPerAyat(item.surah, item.ayat, tab)}
									class="w-full rounded-[14px] px-3.5 py-3 text-left transition-opacity active:opacity-80"
									style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
								>
									<strong class="block text-[13px] font-bold" style="color: var(--app-accent-teks);">
										QS. {surahByNo.get(item.surah)?.nama || `Surah ${item.surah}`}: Ayat {item.ayat}
									</strong>
									<p class="m-0 mt-1 text-[13px] leading-[1.5]" style="color: var(--app-ink);">
										{#each sorotLatin(cuplikanTeks(tab === 'tahlili' ? item.tahlili : item.wajiz, kueriAktif), kueriAktif) as pot}
											{#if pot.sorot}
												<mark
													class="rounded px-0.5 font-bold"
													style="background-color: var(--app-accent-soft); color: var(--app-accent-teks);"
												>{pot.teks}</mark>
											{:else}
												{pot.teks}
											{/if}
										{/each}
									</p>
								</button>
							{/each}
						{/if}
					{/if}
				{/if}
			</div>
		{/if}
	{:else}
		<!-- ===================== MODE 2: BACA TERJEMAH & TAFSIR PER AYAT ===================== -->
		<header
			class="sticky top-0 z-20"
			style="padding-top: env(safe-area-inset-top, 0px); background-color: var(--app-surface); border-bottom: 1px solid var(--app-line);"
		>
			<div class="app-pita flex h-[54px] items-center gap-1.5" style="--tepi: 0.5rem;">
			<button
				type="button"
				onclick={() => (mode = 'cari')}
				aria-label="Kembali ke pencarian tafsir"
				class="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full"
				style="color: var(--app-ink);"
			>
				<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<path d="m15 18-6-6 6-6" />
				</svg>
			</button>

			<h1 class="m-0 flex-1 text-[16.5px] font-bold" style="color: var(--app-ink);">
				Tafsir
			</h1>

			<button
				type="button"
				onclick={() => {
					surahDiPemilih = null;
					cariSurahPemilih = '';
					pemilihTerbuka = true;
				}}
				aria-label="Pilih surah dan ayat"
				class="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full"
				style="color: var(--app-ink);"
			>
				<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<circle cx="9.5" cy="9.5" r="5" />
					<path d="m13.5 13.5 2.5 2.5" />
					<path d="M16 6h5M16 11h5M12 19h9" />
				</svg>
			</button>

			<button
				type="button"
				onclick={() => appGuru.siklusUkuranTafsir()}
				aria-label="Ubah ukuran huruf tafsir"
				class="inline-flex h-[42px] min-w-[42px] items-center justify-center rounded-[10px] text-[15px] font-bold"
				style="color: var(--app-ink);"
			>
				aA
			</button>
			</div>
		</header>

		<!-- Bar navigasi ayat -->
		<div
			class="app-pita flex h-[46px] shrink-0 items-center justify-between"
			style="--tepi: 0.5rem; background-color: var(--app-surface); border-bottom: 1px solid var(--app-line);"
		>
			<button
				type="button"
				aria-label="Ayat sebelumnya"
				disabled={surahNo === 1 && ayatNo === 1}
				onclick={() => geserAyat(-1)}
				class="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full"
				style="color: var(--app-accent-teks);"
			>
				<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<path d="m15 18-6-6 6-6" />
				</svg>
			</button>

			<button
				type="button"
				onclick={() => {
					surahDiPemilih = surahAktif;
					ayatDariDaftarSurah = false;
					pemilihTerbuka = true;
				}}
				class="angka rounded-[10px] px-2.5 py-1.5 text-[13.8px] font-bold"
				style="color: var(--app-ink);"
			>
				QS. {surahAktif?.nama || `Surah ${surahNo}`}: Ayat {ayatNo} (Juz {juzAktif})
			</button>

			<button
				type="button"
				aria-label="Ayat berikutnya"
				disabled={surahNo === 114 && ayatNo >= (surahAktif?.ayat || 6)}
				onclick={() => geserAyat(1)}
				class="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full"
				style="color: var(--app-accent-teks);"
			>
				<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<path d="m9 18 6-6-6-6" />
				</svg>
			</button>
		</div>

		<!-- Kotak teks Arab resmi Ammu (LPMQ Isep Misbah) -->
		<div
			class="app-pita shrink-0 pt-4 pb-3"
			style="background-color: var(--app-surface-alt); border-bottom: 1px solid var(--app-line);"
		>
			{#if teksArabAktif}
				<p
					dir="rtl"
					class="m-0 text-right font-[family-name:var(--font-quran)] text-[26px] leading-[2.25] font-normal"
					style="color: var(--app-ink);"
				>
					{teksArabAktif}
					<span
						class="mr-2 inline-flex h-[30px] min-w-[30px] items-center justify-center rounded-full px-1 align-middle font-[family-name:var(--font-arab)] text-[15.5px] leading-none"
						style="border: 1.8px solid var(--app-accent); box-shadow: inset 0 0 0 2px var(--app-surface-alt), inset 0 0 0 3px var(--app-accent-border); color: var(--app-accent-teks);"
					>
						{angkaArab(ayatNo)}
					</span>
				</p>
			{:else if memuatAyat}
				<p class="m-0 py-3 text-center text-[13px]" style="color: var(--app-muted);">
					Memuat teks ayat Al-Qur'an...
				</p>
			{:else}
				<p class="m-0 py-3 text-center text-[13px]" style="color: var(--app-muted);">
					{galatAyat || 'Teks ayat belum tersedia. Periksa sambungan internet Anda.'}
				</p>
			{/if}

			<div class="mt-2 flex items-center justify-between">
				<a
					href="/app/quran/{halamanAktif}?ayat={surahNo}:{ayatNo}"
					class="inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 text-[12px] font-bold no-underline"
					style="background-color: var(--app-accent-soft); border: 1px solid var(--app-accent-border); color: var(--app-accent-teks);"
				>
					<span>Buka di Mushaf (Hal. {halamanAktif})</span>
				</a>
				<span class="angka text-[11.5px]" style="color: var(--app-muted-2);">
					{surahNo}:{ayatNo}
				</span>
			</div>
		</div>

		<!-- 3 Tab isi tafsir -->
		<div
			role="tablist"
			aria-label="Pilihan terjemah dan tafsir"
			class="app-pita grid shrink-0 grid-cols-3"
			style="--tepi: 0px; background-color: var(--app-surface); border-bottom: 1px solid var(--app-line);"
		>
			{#each [
				{ id: 'terjemah', label: 'Terjemah' },
				{ id: 'tahlili', label: 'Tafsir Tahlili' },
				{ id: 'wajiz', label: 'Tafsir Wajiz' }
			] as t (t.id)}
				<button
					type="button"
					role="tab"
					aria-selected={tab === t.id}
					onclick={() => (tab = t.id as TabIsiTafsir)}
					class="relative h-[44px] text-[13px] transition-colors {tab === t.id ? 'font-bold' : 'font-semibold'}"
					style="color: {tab === t.id ? 'var(--app-ink)' : 'var(--app-muted)'};"
				>
					{t.label}
					{#if tab === t.id}
						<span
							aria-hidden="true"
							class="absolute inset-x-4 bottom-0 h-[3px] rounded-t-[3px]"
							style="background-color: var(--app-accent);"
						></span>
					{/if}
				</button>
			{/each}
		</div>

		<!-- Isi Terjemah / Tahlili / Wajiz -->
		<article class="app-pita flex-1 pt-4.5 pb-[calc(var(--app-dok)+3rem)]" style="--tepi: 1.125rem; background-color: var(--app-bg);">
			<p class="m-0 mb-3 text-[12px]" style="color: var(--app-muted-2);">
				Sumber: Kemenag RI
			</p>

			{#if tab === 'terjemah'}
				{#if teksTerjemahAktif}
					<p
						class="m-0 leading-[1.75]"
						style="font-size: {ukuranFontCss}; color: var(--app-ink);"
					>
						{teksTerjemahAktif}
					</p>
				{:else if memuatAyat}
					<p class="m-0 text-[13.5px]" style="color: var(--app-muted);">Memuat terjemahan...</p>
				{:else}
					<p class="m-0 text-[13.5px]" style="color: var(--app-muted);">
						Terjemahan ayat ini belum termuat.
					</p>
				{/if}
			{:else if memuatTafsir}
				<p class="m-0 py-6 text-center text-[13.5px]" style="color: var(--app-muted);">
					Memuat {tab === 'tahlili' ? 'Tafsir Tahlili' : 'Tafsir Wajiz'} Kemenag RI...
				</p>
			{:else if galatTafsir}
				<div
					class="rounded-[14px] p-4 text-center text-[13px]"
					style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-muted);"
				>
					<p class="m-0">{galatTafsir}</p>
					<button
						type="button"
						onclick={() => muatTafsirAktif(surahNo)}
						class="mt-3 min-h-[38px] rounded-full px-4 text-[12.5px] font-bold"
						style="background-color: var(--app-accent); color: var(--app-accent-btn-ink);"
					>
						Coba Lagi
					</button>
				</div>
			{:else if tab === 'tahlili'}
				{#if paragrafTahlili.length > 0}
					{#each paragrafTahlili as p}
						<p
							class="m-0 mb-3.5 leading-[1.75]"
							style="font-size: {ukuranFontCss}; color: var(--app-ink);"
						>
							{p}
						</p>
					{/each}
				{:else}
					<p class="m-0 text-[13.5px]" style="color: var(--app-muted);">
						Tafsir Tahlili untuk ayat ini belum tersedia.
					</p>
				{/if}
			{:else}
				{#if paragrafWajiz.length > 0}
					{#each paragrafWajiz as p}
						<p
							class="m-0 mb-3.5 leading-[1.75]"
							style="font-size: {ukuranFontCss}; color: var(--app-ink);"
						>
							{p}
						</p>
					{/each}
				{:else}
					<p class="m-0 text-[13.5px]" style="color: var(--app-muted);">
						Tafsir Wajiz untuk ayat ini sementara belum tersedia. Anda dapat membaca Tafsir Tahlili pada tab sebelah.
					</p>
				{/if}
			{/if}
		</article>
	{/if}

	<!-- Bottom Sheet Pemilih 114 Surah & Nomor Ayat -->
	{#if pemilihTerbuka}
		<div
			role="dialog"
			aria-modal="true"
			aria-label="Pilih surah dan ayat"
			class="app-lapis z-50 flex items-end justify-center"
		>
			<button
				type="button"
				aria-label="Tutup pemilih surah"
				onclick={() => (pemilihTerbuka = false)}
				class="absolute inset-0 border-0 p-0"
				style="background-color: var(--app-sheet-backdrop);"
			></button>

			<div
				class="relative z-10 flex max-h-[82dvh] w-full max-w-[540px] flex-col rounded-t-[24px] px-4 pt-2.5"
				style="background-color: var(--app-sheet-bg); border-top: 1px solid var(--app-accent-border); padding-bottom: calc(1.5rem + var(--aman-lembar));"
			>
				<div class="mx-auto mb-2.5 h-1 w-10 rounded-full" style="background-color: var(--app-line-strong);"></div>

				<div class="mb-3 flex items-center justify-between gap-2">
					<h2 class="font-serif-judul m-0 text-[18px] font-bold" style="color: var(--app-ink);">
						{#if surahDiPemilih}
							Pilih Ayat · {surahDiPemilih.nama}
						{:else}
							Pilih Surah (114 Surah)
						{/if}
					</h2>
					<button
						type="button"
						onclick={() => {
							if (surahDiPemilih) surahDiPemilih = null;
							else pemilihTerbuka = false;
						}}
						class="min-h-[38px] rounded-full px-3 text-[12.5px] font-bold"
						style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-ink);"
					>
						{surahDiPemilih ? 'Daftar Surah' : 'Tutup'}
					</button>
				</div>

				{#if !surahDiPemilih}
					<input
						type="search"
						bind:value={cariSurahPemilih}
						placeholder="Cari nama atau nomor surah..."
						class="mb-3 h-[40px] w-full shrink-0 rounded-[10px] px-3.5 text-[13.5px] outline-none"
						style="background-color: var(--app-search-bg); border: 1px solid var(--app-search-border); color: var(--app-search-ink);"
					/>
					<div class="flex-1 overflow-y-auto rounded-[14px]" style="border: 1px solid var(--app-line);">
						{#each daftarSurahPemilih as s (s.no)}
							<button
								type="button"
								onclick={() => {
									surahDiPemilih = s;
									ayatDariDaftarSurah = true;
								}}
								class="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left"
								style="background-color: {s.no === surahNo ? 'var(--app-accent-soft)' : 'var(--app-surface)'}; border-bottom: 1px solid var(--app-line);"
							>
								<div class="flex min-w-0 items-center gap-2.5">
									<span
										class="angka inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[12px] font-bold"
										style="background-color: var(--app-surface-alt); color: var(--app-accent-teks);"
									>
										{s.no}
									</span>
									<div class="min-w-0">
										<strong class="block truncate text-[13.5px]" style="color: var(--app-ink);">{s.nama}</strong>
										<span class="angka block text-[11.5px]" style="color: var(--app-muted);">{s.ayat} ayat · Juz {s.juz}</span>
									</div>
								</div>
								<span class="arab shrink-0 text-[18px]" style="color: var(--app-accent-teks);">{s.arab}</span>
							</button>
						{/each}
					</div>
				{:else}
					<div class="grid flex-1 grid-cols-5 gap-2 overflow-y-auto py-1">
						{#each Array.from({ length: surahDiPemilih.ayat }, (_, i) => i + 1) as no (no)}
							<button
								type="button"
								onclick={() => bukaPerAyat(surahDiPemilih!.no, no)}
								class="angka flex min-h-[44px] items-center justify-center rounded-[11px] text-[14px] font-bold"
								style="background-color: {surahDiPemilih.no === surahNo && no === ayatNo
									? 'var(--app-accent)'
									: 'var(--app-surface)'}; color: {surahDiPemilih.no === surahNo && no === ayatNo
									? 'var(--app-accent-btn-ink)'
									: 'var(--app-ink)'}; border: 1px solid var(--app-line);"
							>
								{no}
							</button>
						{/each}
					</div>
				{/if}
			</div>
		</div>
	{/if}
</div>
