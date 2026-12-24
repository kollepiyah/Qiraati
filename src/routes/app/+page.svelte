<script lang="ts">
	// Beranda PWA i-Qiraati (tema Qahwa Gelap/Terang, tanpa login):
	// Bingkai setengah bintang 8 sudut Qiraati (hanya logo tunggal di tengah atas),
	// blok lokasi otomatis & jadwal sholat hidup (tanpa notif adzan), 4 menu 3D ala Ammu,
	// pencarian cepat, Lanjutkan Membaca, Agenda Terdekat sesuai Korcam, dan Artikel & Kajian.
	import { browser } from '$app/env';
	import { goto } from '$app/navigation';
	import { situs } from '#lib/stores/situs.svelte';
	import { appGuru } from '#lib/stores/appGuru.svelte';
	import IkonMenu3D from '#lib/components/app/IkonMenu3D.svelte';
	import {
		formatRentangTanggal,
		formatTanggalSingkat,
		hitungHijriah,
		hitungJumlahHari,
		hitungPasaran,
		labelJenisAgenda,
		parseIsoLokal,
		pecahKotakTanggal,
		urutkanAgenda
	} from '#lib/utils/tanggal';
	import { NAMA_WAKTU, saringAgendaWilayah } from '#lib/utils/waktuSholat';
	import {
		bacaRecentPages,
		muatMetaQuran,
		type RiwayatHalaman
	} from '#lib/quran/layanan';
	import { cariSurah } from '#lib/quran/cari';
	import type { SurahMeta } from '#lib/quran/waqaf';
	import type { AgendaItem } from '#lib/data/konten';

	const NAMA_BULAN_PANJANG = [
		'Januari',
		'Februari',
		'Maret',
		'April',
		'Mei',
		'Juni',
		'Juli',
		'Agustus',
		'September',
		'Oktober',
		'November',
		'Desember'
	] as const;

	const idt = $derived(situs.pengaturan.identitas);
	const hariIso = $derived(appGuru.hariIni);
	const hijri = $derived(hitungHijriah(hariIso, situs.pengaturan.koreksi_hijriah));
	const pasaran = $derived(hitungPasaran(hariIso));

	const tanggalLengkapBaris = $derived.by(() => {
		const dt = parseIsoLokal(hariIso);
		const masehi = `${dt.getDate()} ${NAMA_BULAN_PANJANG[dt.getMonth()] ?? 'Januari'} ${dt.getFullYear()}`;
		return `${masehi} / ${hijri.tanggal} ${hijri.bulan} ${hijri.tahun} · ${pasaran}`;
	});

	const sholatBerikutnyaLabel = $derived(NAMA_WAKTU[appGuru.berikutnya.kunci] ?? 'Subuh');
	const sholatBerikutnyaJam = $derived.by(() => {
		const jadwalAktif = appGuru.berikutnya.besok ? appGuru.jadwalBesok : appGuru.jadwalHariIni;
		return jadwalAktif.jam[appGuru.berikutnya.kunci] ?? '04:00';
	});

	let terakhir = $state<RiwayatHalaman | null>(null);
	let daftarSurah = $state<SurahMeta[]>([]);
	let cariTeks = $state('');

	const persenPosisi = $derived(
		terakhir ? Math.max(5, Math.min(100, Math.round((terakhir.halaman / 604) * 100))) : 5
	);

	// Agenda terdekat tersaring otomatis mengikuti Korcam dari lokasi pengguna
	const agendaTerdekat = $derived.by<AgendaItem[]>(() => {
		const tersaring = saringAgendaWilayah(situs.agenda, appGuru.korcamAktif, 'wilayah');
		const urut = urutkanAgenda(tersaring);
		const mendatang = urut.filter((a) => (a.akhir || a.mulai) >= hariIso);
		return (mendatang.length > 0 ? mendatang : urut).slice(0, 3);
	});

	const subFilterAgenda = $derived(
		appGuru.korcamAktif
			? `Menampilkan Agenda Umum & Korcam ${appGuru.korcamAktif} sesuai lokasi`
			: 'Menampilkan Agenda Umum Cabang Sidoarjo'
	);

	const artikelTerbaru = $derived(
		situs.artikel.filter((a) => a.status === 'terbit').slice(0, 3)
	);

	// Hasil pencarian cepat terpadu (Surah, Agenda, Artikel, dan pintasan Terjemah & Tafsir)
	interface HasilCariCepat {
		id: string;
		judul: string;
		sub: string;
		href: string;
	}

	const kueriBersih = $derived(cariTeks.trim());

	const hasilCari = $derived.by<HasilCariCepat[]>(() => {
		const q = kueriBersih;
		if (q.length < 2) return [];
		const qKecil = q.toLowerCase();
		const out: HasilCariCepat[] = [];

		for (const s of cariSurah(daftarSurah, q).slice(0, 3)) {
			out.push({
				id: `surah-${s.no}`,
				judul: `QS. ${s.nama} (${s.arab})`,
				sub: `Mushaf · Juz ${s.juz}, halaman ${s.hal}`,
				href: `/app/quran/${s.hal}`
			});
		}

		for (const ag of urutkanAgenda(situs.agenda)) {
			if (
				ag.judul.toLowerCase().includes(qKecil) ||
				(ag.korcam || '').toLowerCase().includes(qKecil) ||
				ag.tempat.toLowerCase().includes(qKecil)
			) {
				out.push({
					id: `agenda-${ag.id}`,
					judul: ag.judul,
					sub: `${labelJenisAgenda(ag.jenis, ag.korcam)} · ${formatRentangTanggal(ag.mulai, ag.akhir)}`,
					href: `/app/kalender?tanggal=${ag.mulai}`
				});
				if (out.length >= 6) break;
			}
		}

		for (const art of situs.artikel) {
			if (art.status !== 'terbit') continue;
			if (
				art.judul.toLowerCase().includes(qKecil) ||
				art.ringkasan.toLowerCase().includes(qKecil) ||
				art.kategori.toLowerCase().includes(qKecil)
			) {
				out.push({
					id: `artikel-${art.slug}`,
					judul: art.judul,
					sub: `Artikel · ${art.kategori}`,
					href: `/app/artikel/${art.slug}`
				});
				if (out.length >= 8) break;
			}
		}

		out.push({
			id: 'cari-tafsir',
			judul: `Cari "${q}" di Terjemah & Tafsir`,
			sub: 'Terjemah, Tafsir Tahlili & Tafsir Wajiz Kemenag RI',
			href: `/app/tafsir?q=${encodeURIComponent(q)}`
		});

		return out;
	});

	$effect(() => {
		if (!browser) return;
		terakhir = bacaRecentPages()[0] ?? null;
		muatMetaQuran()
			.then((m) => {
				daftarSurah = m.surah || [];
			})
			.catch(() => {});
	});

	function bukaHasil(href: string) {
		cariTeks = '';
		void goto(href);
	}
</script>

<svelte:head>
	<title>{idt.nama_navbar || 'i-Qiraati'} - {idt.cabang}</title>
</svelte:head>

<div class="mx-auto w-full max-w-[540px]">
	<!-- ================= KEPALA SETENGAH BINTANG 8 SUDUT QIRAATI ================= -->
	<header
		class="relative w-full overflow-hidden"
		style="padding-top: env(safe-area-inset-top, 0px); background: linear-gradient(180deg, var(--app-kanvas-1) 0%, var(--app-kanvas-2) 100%);"
	>
		<!-- Kanvas pola bintang 8 sudut Qiraati meluas sampai tepi status bar iOS -->
		<svg
			class="pointer-events-none absolute inset-0 block h-full w-full"
			viewBox="0 0 390 290"
			preserveAspectRatio="xMidYMid slice"
			aria-hidden="true"
		>
			<defs>
				<pattern id="polaBintangBerandaApp" width="68" height="68" patternUnits="userSpaceOnUse">
					<g fill="none" stroke="var(--app-pola-warna)" stroke-width="1.15" opacity="var(--app-pola-op)">
						<rect x="20" y="20" width="28" height="28" />
						<rect x="20" y="20" width="28" height="28" transform="rotate(45 34 34)" />
						<circle cx="34" cy="34" r="6.5" stroke-width="0.9" />
						<rect x="-4" y="-4" width="8" height="8" transform="rotate(45 0 0)" />
						<rect x="64" y="-4" width="8" height="8" transform="rotate(45 68 0)" />
						<rect x="-4" y="64" width="8" height="8" transform="rotate(45 0 68)" />
						<rect x="64" y="64" width="8" height="8" transform="rotate(45 68 68)" />
					</g>
				</pattern>
				<radialGradient id="kilauPuncakBerandaApp" cx="50%" cy="22%" r="60%">
					<stop offset="0%" stop-color="#e5bc91" stop-opacity="0.22" />
					<stop offset="100%" stop-color="#e5bc91" stop-opacity="0" />
				</radialGradient>
			</defs>
			<rect width="390" height="290" fill="url(#polaBintangBerandaApp)" />
			<rect width="390" height="290" fill="url(#kilauPuncakBerandaApp)" />
		</svg>

		<div class="relative w-full" style="height: 232px;">
			<!-- Siluet setengah bintang 8 sudut Qiraati + bingkai ganda emas-tembaga -->
			<svg
				class="pointer-events-none absolute inset-x-0 bottom-[-2px] z-[2] block h-[246px] w-full"
				viewBox="0 0 390 246"
				preserveAspectRatio="none"
				aria-hidden="true"
			>
				<path
					d="M0 232 L3 232 L59.24 175.76 L59.24 96.24 L138.76 96.24 L195 40 L251.24 96.24 L330.76 96.24 L330.76 175.76 L387 232 L390 232 L390 246 L0 246 Z"
					fill="var(--app-bg)"
				/>
				<path
					d="M0 232 L3 232 L59.24 175.76 L59.24 96.24 L138.76 96.24 L195 40 L251.24 96.24 L330.76 96.24 L330.76 175.76 L387 232 L390 232"
					fill="none"
					stroke="var(--app-bintang-luar)"
					stroke-width="2"
					stroke-linejoin="miter"
				/>
				<path
					d="M0 238 L8 238 L65.24 178.25 L65.24 102.24 L141.25 102.24 L195 48.49 L248.75 102.24 L324.76 102.24 L324.76 178.25 L382 238 L390 238"
					fill="none"
					stroke="var(--app-bintang-dalam)"
					stroke-width="1"
					stroke-linejoin="miter"
				/>
			</svg>

			<!-- Logo Qiraati tunggal di tengah atas + blok lokasi & jadwal sholat -->
			<div class="pointer-events-none absolute inset-0 z-[3]">
				<img
					src={idt.logo_url || '/img/logo-192.png'}
					alt="Logo Qiraati"
					width="58"
					height="58"
					fetchpriority="high"
					class="pointer-events-auto absolute top-[58px] left-1/2 block h-[58px] w-[58px] -translate-x-1/2 object-contain"
					style="filter: drop-shadow(0 6px 14px rgba(0, 0, 0, 0.34));"
				/>

				<a
					href="/app/sholat"
					aria-label="Buka rincian jadwal sholat hari ini"
					class="pointer-events-auto absolute top-[122px] left-1/2 flex w-[312px] max-w-[92%] -translate-x-1/2 flex-col items-center rounded-[14px] px-1.5 py-0.5 text-center no-underline transition-opacity active:opacity-75"
				>
					<span
						class="inline-flex max-w-[260px] items-center justify-center gap-1 truncate text-[12px]"
						style="color: var(--app-muted);"
					>
						<svg width="13" height="13" viewBox="0 0 24 24" fill="var(--app-accent-teks)" class="shrink-0" aria-hidden="true">
							<path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z" />
						</svg>
						<strong class="truncate font-semibold" style="color: var(--app-ink);">
							{appGuru.labelLokasi}
						</strong>
					</span>

					<span class="mt-1 block w-full text-center">
						<span
							class="angka block text-[22.5px] leading-[1.15] font-bold tracking-[-0.02em]"
							style="color: var(--app-ink);"
						>
							{sholatBerikutnyaLabel} {sholatBerikutnyaJam}<span
								class="ml-1 text-[14px] font-semibold"
								style="color: var(--app-muted);"
							>{appGuru.zonaWaktu}</span>
						</span>
						<span
							class="angka mt-0.5 block text-[13px] font-semibold tracking-[0.04em]"
							style="color: var(--app-muted);"
						>
							{appGuru.teksHitungMundur}
						</span>
						<span
							class="angka mt-1 block truncate text-[11.7px] font-medium opacity-90"
							style="color: var(--app-ink);"
						>
							{tanggalLengkapBaris}
						</span>
					</span>
				</a>
			</div>
		</div>
	</header>

	<!-- ================= 4 MENU CEPAT 3D + PENCARIAN ================= -->
	<section aria-label="Menu cepat aplikasi i-Qiraati" class="px-3.5 pt-3.5 pb-4">
		<div class="grid grid-cols-4 gap-x-1.5 gap-y-2">
			<a
				href="/app/quran"
				class="group flex min-h-[44px] flex-col items-center gap-[7px] rounded-[14px] px-0.5 py-0.5 text-center no-underline transition-transform active:scale-95"
			>
				<IkonMenu3D jenis="quran" ukuran={54} class="transition-transform group-hover:-translate-y-0.5" />
				<span class="max-w-[84px] text-[12px] leading-[1.24] font-semibold" style="color: var(--app-ink);">
					Al-Qur'an
				</span>
			</a>

			<a
				href="/app/sholat"
				class="group flex min-h-[44px] flex-col items-center gap-[7px] rounded-[14px] px-0.5 py-0.5 text-center no-underline transition-transform active:scale-95"
			>
				<IkonMenu3D jenis="sholat" ukuran={54} class="transition-transform group-hover:-translate-y-0.5" />
				<span class="max-w-[84px] text-[12px] leading-[1.24] font-semibold" style="color: var(--app-ink);">
					Jadwal Sholat
				</span>
			</a>

			<a
				href="/app/kalender"
				class="group flex min-h-[44px] flex-col items-center gap-[7px] rounded-[14px] px-0.5 py-0.5 text-center no-underline transition-transform active:scale-95"
			>
				<IkonMenu3D jenis="kalender" ukuran={54} class="transition-transform group-hover:-translate-y-0.5" />
				<span class="max-w-[84px] text-[12px] leading-[1.24] font-semibold" style="color: var(--app-ink);">
					Kalender
				</span>
			</a>

			<a
				href="/app/tafsir"
				class="group flex min-h-[44px] flex-col items-center gap-[7px] rounded-[14px] px-0.5 py-0.5 text-center no-underline transition-transform active:scale-95"
			>
				<IkonMenu3D jenis="tafsir" ukuran={54} class="transition-transform group-hover:-translate-y-0.5" />
				<span class="max-w-[84px] text-[12px] leading-[1.24] font-semibold" style="color: var(--app-ink);">
					Terjemah &amp; Tafsir
				</span>
			</a>
		</div>

		<!-- Kolom pencarian cepat -->
		<div class="relative mt-4 flex items-center">
			<svg
				class="pointer-events-none absolute left-3.5 h-[17px] w-[17px]"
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
				bind:value={cariTeks}
				placeholder="Cari surah, agenda, artikel, tafsir..."
				aria-label="Cari surah, agenda, artikel, atau tafsir"
				autocomplete="off"
				onkeydown={(e) => {
					if (e.key === 'Enter' && hasilCari.length > 0) {
						bukaHasil(hasilCari[0]!.href);
					}
				}}
				class="h-[42px] w-full rounded-[12px] pr-10 pl-10 text-[13.6px] outline-none"
				style="background-color: var(--app-search-bg); border: 1px solid var(--app-search-border); color: var(--app-search-ink);"
			/>
			{#if cariTeks}
				<button
					type="button"
					onclick={() => (cariTeks = '')}
					aria-label="Hapus kata pencarian"
					class="absolute right-1.5 inline-flex h-[34px] w-[34px] items-center justify-center rounded-full text-base"
					style="color: var(--app-muted);"
				>
					&times;
				</button>
			{/if}
		</div>

		{#if hasilCari.length > 0}
			<div
				role="region"
				aria-label="Hasil pencarian cepat"
				class="mt-2.5 overflow-hidden rounded-[14px]"
				style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
			>
				{#each hasilCari as item (item.id)}
					<button
						type="button"
						onclick={() => bukaHasil(item.href)}
						class="flex w-full items-center justify-between gap-2.5 px-3.5 py-2.5 text-left text-[13.2px] transition-opacity active:opacity-75"
						style="border-bottom: 1px solid var(--app-line);"
					>
						<div class="min-w-0">
							<strong class="block truncate font-semibold" style="color: var(--app-ink);">
								{item.judul}
							</strong>
							<span class="mt-0.5 block truncate text-[11.5px]" style="color: var(--app-muted);">
								{item.sub}
							</span>
						</div>
						<svg class="h-4 w-4 shrink-0" style="color: var(--app-muted);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d="m9 6 6 6-6 6" />
						</svg>
					</button>
				{/each}
			</div>
		{/if}
	</section>

	<!-- Pita pemisah -->
	<div
		aria-hidden="true"
		class="h-2"
		style="background-color: var(--app-divider); border-top: 1px solid var(--app-line); border-bottom: 1px solid var(--app-line);"
	></div>

	<!-- ================= LANJUTKAN MEMBACA ================= -->
	<section aria-label="Lanjutkan membaca mushaf" class="px-3.5 py-2.5">
		<div
			class="flex flex-col gap-1.5 rounded-[16px] px-[13px] py-[10px]"
			style="background: linear-gradient(145deg, var(--app-sorot-1) 0%, var(--app-sorot-2) 100%); border: 1px solid var(--app-sorot-border);"
		>
			<p class="m-0 text-[11.4px] font-bold tracking-[0.01em]" style="color: var(--app-accent-teks);">
				Lanjutkan Membaca · Al-Qur'an Waqaf Ibtida'
			</p>
			<div class="flex items-center justify-between gap-3">
				<div class="min-w-0">
					<h2 class="font-serif-judul m-0 truncate text-[18.4px] leading-[1.2] font-bold" style="color: var(--app-ink);">
						{terakhir ? terakhir.surahNama || `Halaman ${terakhir.halaman}` : 'Al-Fatihah'}
					</h2>
					<p class="angka m-0 mt-0.5 text-[12.2px]" style="color: var(--app-muted);">
						{#if terakhir}
							Juz {terakhir.juz} · Halaman {terakhir.halaman} dari 604
						{:else}
							Juz 1 · Halaman 1 dari 604
						{/if}
					</p>
				</div>
				<span
					class="arab shrink-0 text-[22px] leading-[1.2]"
					style="color: var(--app-accent-teks);"
					aria-hidden="true"
				>
					{terakhir?.surahArab || 'الفاتحة'}
				</span>
			</div>
			<div class="flex items-center gap-3">
				<div class="relative flex h-2.5 flex-1 items-center" aria-hidden="true">
					<div class="h-[2px] w-full rounded-full opacity-55" style="background-color: var(--app-line-strong);"></div>
					<span
						class="rentang absolute left-0"
						style="width: {persenPosisi}%; background-color: var(--app-accent-teks);"
					></span>
				</div>
				<a
					href="/app/quran/{terakhir ? terakhir.halaman : 1}"
					class="inline-flex min-h-[36px] shrink-0 items-center justify-center rounded-full px-3.5 text-[12.5px] font-bold no-underline transition-transform active:scale-95"
					style="background-color: var(--app-accent); color: var(--app-accent-btn-ink);"
				>
					{terakhir ? 'Lanjut' : 'Mulai'}
				</a>
			</div>
		</div>
	</section>

	<!-- Pita pemisah -->
	<div
		aria-hidden="true"
		class="h-2"
		style="background-color: var(--app-divider); border-top: 1px solid var(--app-line); border-bottom: 1px solid var(--app-line);"
	></div>

	<!-- ================= AGENDA TERDEKAT (DI ATAS ARTIKEL) ================= -->
	<section aria-label="Agenda terdekat cabang Sidoarjo" class="px-3.5 pt-3 pb-2.5">
		<div class="mb-2 flex items-center justify-between gap-2">
			<h2 class="font-serif-judul m-0 inline-flex items-center gap-2 text-[17px] font-bold" style="color: var(--app-ink);">
				<span class="block h-[18px] w-[3.5px] rounded-full" style="background-color: var(--app-accent);" aria-hidden="true"></span>
				<span>Agenda Terdekat</span>
			</h2>
			<a
				href="/app/kalender"
				aria-label="Lihat semua agenda kalender"
				class="-mr-2.5 inline-flex h-[44px] w-[44px] items-center justify-center no-underline"
				style="color: var(--app-muted);"
			>
				<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<path d="m9 6 6 6-6 6" />
				</svg>
			</a>
		</div>

		<p class="m-0 mb-2.5 text-[11.8px]" style="color: var(--app-muted);">
			{subFilterAgenda}
		</p>

		{#if agendaTerdekat.length === 0}
			<p
				class="m-0 rounded-[14px] px-3.5 py-4 text-[13px]"
				style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-muted);"
			>
				Belum ada jadwal kegiatan untuk wilayah ini.
			</p>
		{:else}
			<div class="space-y-2.5">
				{#each agendaTerdekat as item (item.id)}
					<button
						type="button"
						onclick={() => situs.bukaRincianAgenda(item)}
						class="flex w-full items-start gap-2.5 rounded-[14px] p-3 text-left transition-opacity active:opacity-80"
						style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
					>
						<div
							class="w-[46px] shrink-0 rounded-[11px] px-0.5 py-1.5 text-center"
							style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line);"
						>
							<span class="block text-[10.4px] font-bold uppercase" style="color: var(--app-accent-teks);">
								{pecahKotakTanggal(item.mulai).bulan}
							</span>
							<span class="angka block text-[16.8px] leading-[1.15] font-extrabold" style="color: var(--app-ink);">
								{pecahKotakTanggal(item.mulai).hari}
							</span>
						</div>

						<div class="min-w-0 flex-1">
							<span
								class="mb-1 inline-block rounded-[6px] px-2 py-0.5 text-[10.5px] font-bold"
								style="background-color: {item.jenis === 'korcam' ? 'var(--app-lencana-alt-bg)' : 'var(--app-lencana-bg)'}; color: {item.jenis === 'korcam' ? 'var(--app-lencana-alt-ink)' : 'var(--app-lencana-ink)'};"
							>
								{labelJenisAgenda(item.jenis, item.korcam)}
							</span>
							<strong class="block text-[13.6px] leading-[1.32] font-bold" style="color: var(--app-ink);">
								{item.judul}
							</strong>
							<p class="angka m-0 mt-1 text-[11.7px]" style="color: var(--app-muted);">
								{formatRentangTanggal(item.mulai, item.akhir)}{item.jam ? ` · ${item.jam} WIB` : ''}
							</p>
							{#if hitungJumlahHari(item.mulai, item.akhir) > 1}
								<div class="mt-1.5 flex items-center gap-2">
									<span
										class="rentang w-[52px]"
										style="background-color: var(--app-accent-teks);"
										aria-hidden="true"
									></span>
									<span class="angka text-[11.2px] font-bold" style="color: var(--app-accent-teks);">
										{hitungJumlahHari(item.mulai, item.akhir)} hari
									</span>
								</div>
							{/if}
						</div>
					</button>
				{/each}
			</div>
		{/if}
	</section>

	<!-- Pita pemisah -->
	<div
		aria-hidden="true"
		class="h-2"
		style="background-color: var(--app-divider); border-top: 1px solid var(--app-line); border-bottom: 1px solid var(--app-line);"
	></div>

	<!-- ================= ARTIKEL & KAJIAN (DI BAWAH AGENDA) ================= -->
	<section aria-label="Artikel dan kajian Qiraati" class="px-3.5 pt-3 pb-4">
		<div class="mb-2 flex items-center justify-between gap-2">
			<h2 class="font-serif-judul m-0 inline-flex items-center gap-2 text-[17px] font-bold" style="color: var(--app-ink);">
				<span class="block h-[18px] w-[3.5px] rounded-full" style="background-color: var(--app-accent);" aria-hidden="true"></span>
				<span>Artikel &amp; Kajian</span>
			</h2>
			<a
				href="/app/artikel"
				aria-label="Lihat semua artikel"
				class="-mr-2.5 inline-flex h-[44px] w-[44px] items-center justify-center no-underline"
				style="color: var(--app-muted);"
			>
				<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<path d="m9 6 6 6-6 6" />
				</svg>
			</a>
		</div>

		<div>
			{#each artikelTerbaru as art, idx (art.slug)}
				<a
					href="/app/artikel/{art.slug}"
					class="flex w-full items-start justify-between gap-3 py-3 text-left no-underline transition-opacity active:opacity-80"
					style={idx === 0 ? 'padding-top: 2px;' : 'border-top: 1px solid var(--app-line);'}
				>
					<div class="min-w-0 flex-1">
						<span
							class="mb-1.5 inline-block rounded-[6px] px-2 py-0.5 text-[10.7px] font-bold"
							style="background-color: {idx === 0 ? 'var(--app-lencana-bg)' : 'var(--app-lencana-alt-bg)'}; color: {idx === 0 ? 'var(--app-lencana-ink)' : 'var(--app-lencana-alt-ink)'};"
						>
							{art.kategori}
						</span>
						<h3
							class="m-0 line-clamp-3 text-[14.4px] leading-[1.38] font-bold"
							style="color: var(--app-ink);"
						>
							{art.judul}
						</h3>
						<p class="angka m-0 mt-1.5 text-[11.5px]" style="color: var(--app-muted);">
							{formatTanggalSingkat(art.tanggal)} · {art.waktuBaca}
						</p>
					</div>

					<div
						class="relative flex h-[68px] w-[86px] shrink-0 items-center justify-center overflow-hidden rounded-[11px]"
						style="background: linear-gradient(140deg, var(--app-thumb-1) 0%, var(--app-thumb-2) 100%); border: 1px solid var(--app-accent-border);"
						aria-hidden="true"
					>
						{#if art.gambarUrl}
							<img src={art.gambarUrl} alt="" class="h-full w-full object-cover" loading="lazy" />
						{:else if idx === 0}
							<img src={idt.logo_url || '/img/logo-192.png'} alt="" width="44" height="44" class="h-11 w-11 object-contain opacity-90" />
						{:else}
							<span class="arab text-[18px] leading-none text-[#f2d4b0]">قِرَاءَتِي</span>
						{/if}
					</div>
				</a>
			{/each}
		</div>
	</section>
</div>
