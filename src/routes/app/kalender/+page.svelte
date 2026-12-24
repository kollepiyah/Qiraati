<script lang="ts">
	import { browser } from '$app/env';
	import { HARI_REFERENSI, type AgendaItem } from '#lib/data/konten';
	import { situs } from '#lib/stores/situs.svelte';
	import { gerakCepat } from '#lib/utils/animasi';
	import { formatBulanTahun, saringAgendaBulan } from '#lib/utils/tanggal';
	import DaftarAgendaBulan from '#lib/components/kalender/DaftarAgendaBulan.svelte';
	import KisiKalenderGuru from '#lib/components/kalender/KisiKalenderGuru.svelte';
	import LembarRincianKalender from '#lib/components/kalender/LembarRincianKalender.svelte';
	import {
		agendaPadaTanggal,
		geserBulanYm,
		labelRentangHijriahBulan,
		susunKisiBulan
	} from '#lib/components/kalender/helperKalender';

	const BULAN_AWAL = HARI_REFERENSI.slice(0, 7);

	let bulanAktif = $state(BULAN_AWAL);
	let saringJenis = $state<'semua' | 'kegiatan' | 'libur'>('semua');
	let tanggalTerpilih = $state<string>(HARI_REFERENSI);
	let lembarHpTerbuka = $state(false);
	let tanpaInternet = $state(false);
	let kisiWadahEl = $state<HTMLElement | null>(null);

	const idt = $derived(situs.pengaturan.identitas);
	const koreksiHijriah = $derived(situs.pengaturan.koreksi_hijriah);
	const judulBulan = $derived(formatBulanTahun(bulanAktif));
	const rentangHijriah = $derived(labelRentangHijriahBulan(bulanAktif, koreksiHijriah));
	const mingguList = $derived(
		susunKisiBulan(bulanAktif, situs.agenda, HARI_REFERENSI, koreksiHijriah)
	);
	const daftarBulan = $derived(saringAgendaBulan(situs.agenda, bulanAktif, saringJenis));
	const agendaTanggalTerpilih = $derived(agendaPadaTanggal(situs.agenda, tanggalTerpilih));

	$effect(() => {
		if (!browser) return;
		situs.muatDariPeramban();

		const perbaruiSambungan = () => {
			tanpaInternet = typeof navigator !== 'undefined' && navigator.onLine === false;
		};
		perbaruiSambungan();
		window.addEventListener('online', perbaruiSambungan);
		window.addEventListener('offline', perbaruiSambungan);

		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape' && lembarHpTerbuka) lembarHpTerbuka = false;
		};
		window.addEventListener('keydown', onKey);

		return () => {
			window.removeEventListener('online', perbaruiSambungan);
			window.removeEventListener('offline', perbaruiSambungan);
			window.removeEventListener('keydown', onKey);
		};
	});

	function pindahBulan(ymBaru: string, arah: number) {
		if (ymBaru === bulanAktif) return;
		bulanAktif = ymBaru;
		if (ymBaru === BULAN_AWAL) {
			tanggalTerpilih = HARI_REFERENSI;
		} else {
			const daftarBaru = saringAgendaBulan(situs.agenda, ymBaru, 'semua');
			tanggalTerpilih = daftarBaru[0]?.mulai ?? `${ymBaru}-01`;
		}
		requestAnimationFrame(() => {
			if (kisiWadahEl && arah !== 0) {
				gerakCepat(kisiWadahEl, { x: [arah * 20, 0], opacity: [0.45, 1] }, 0.2);
			}
		});
	}

	function keBulanIni() {
		const arah = bulanAktif === BULAN_AWAL ? 0 : BULAN_AWAL > bulanAktif ? 1 : -1;
		pindahBulan(BULAN_AWAL, arah);
		tanggalTerpilih = HARI_REFERENSI;
	}

	function pilihTanggal(iso: string) {
		tanggalTerpilih = iso;
		if (browser && window.innerWidth < 1024) {
			lembarHpTerbuka = true;
		}
	}

	function pilihAgenda(item: AgendaItem) {
		tanggalTerpilih = item.mulai;
		if (item.mulai.slice(0, 7) !== bulanAktif) {
			bulanAktif = item.mulai.slice(0, 7);
		}
		if (browser && window.innerWidth < 1024) {
			lembarHpTerbuka = true;
		}
	}
</script>

<svelte:head>
	<title>Kalender Guru - {idt.nama_situs}</title>
</svelte:head>

<div class="min-h-dvh bg-[#f7f2ea] text-[#1a2332] pb-20 lg:pb-12">
	<!-- Spanduk status non-teknis saat perangkat tanpa sambungan internet -->
	{#if tanpaInternet}
		<div
			role="status"
			aria-live="polite"
			class="spanduk-offline-kalender border-b border-[#c58f5c]/40 bg-[#f2e5d3] px-4 py-2.5 text-xs font-semibold text-[#1a2332]"
		>
			<div class="mx-auto flex max-w-[1180px] items-center gap-2">
				<svg class="h-4 w-4 shrink-0 text-[#7d4e21]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<line x1="2" y1="2" x2="22" y2="22" />
					<path d="M8.5 16.5a5 5 0 0 1 7 0" />
					<path d="M5 12.5a10 10 0 0 1 5.17-2.39" />
					<path d="M14.7 10.1A10 10 0 0 1 19 12.5" />
					<circle cx="12" cy="20" r="1" />
				</svg>
				<span>Sedang tanpa internet, menampilkan jadwal tersimpan</span>
			</div>
		</div>
	{/if}

	<!-- Kepala halaman bertema Qahwa (tanpa garis bertitik hiasan di bawah judul) -->
	<section
		class="kepala-kalender-guru border-b border-[#e5bc91]/20 bg-gradient-to-b from-[#243145] via-[#1a2332] to-[#111824] px-4 pt-6 pb-6 text-[#f7f2ea] sm:px-6 sm:pt-8 {tanpaInternet
			? 'kepala-setelah-spanduk'
			: ''}"
	>
		<div class="mx-auto max-w-[1180px]">
			<div class="flex flex-wrap items-center justify-between gap-3">
				<div>
					<div class="text-xs font-bold text-[#e5bc91]">Aplikasi Guru Cabang Sidoarjo</div>
					<h1 class="font-serif-judul mt-1 text-2xl font-semibold text-white sm:text-3xl">
						Kalender Kegiatan &amp; Hijriah
					</h1>
				</div>

				<!-- Tautan pintas ringan antar bagian aplikasi guru -->
				<nav aria-label="Tautan aplikasi guru" class="flex flex-wrap items-center gap-2">
					<a href="/app" class="btn btn-sm btn-kaca !min-h-[38px]">Beranda Guru</a>
					<a href="/app/quran" class="btn btn-sm btn-kaca !min-h-[38px]">Al-Qur'an</a>
					<span
						aria-current="page"
						class="btn btn-sm btn-tembaga !min-h-[38px] cursor-default"
					>
						Kalender
					</span>
				</nav>
			</div>

			<!-- Navigasi bulan dan rentang Hijriah -->
			<div class="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e5bc91]/20 bg-white/[0.06] px-4 py-3">
				<div>
					<div class="font-serif-judul text-xl font-semibold text-white sm:text-2xl">
						{judulBulan}
					</div>
					<div class="angka mt-0.5 text-xs font-semibold text-[#e5bc91] sm:text-sm">
						{rentangHijriah}
					</div>
				</div>

				<div class="flex items-center gap-2">
					<button
						type="button"
						aria-label="Bulan sebelumnya"
						onclick={() => pindahBulan(geserBulanYm(bulanAktif, -1), -1)}
						class="btn btn-ikon btn-kaca"
					>
						<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<polyline points="15 18 9 12 15 6" />
						</svg>
					</button>
					<button
						type="button"
						onclick={keBulanIni}
						class="btn btn-sm btn-tembaga btn-kotak !min-h-[44px]"
					>
						Hari ini
					</button>
					<button
						type="button"
						aria-label="Bulan berikutnya"
						onclick={() => pindahBulan(geserBulanYm(bulanAktif, 1), 1)}
						class="btn btn-ikon btn-kaca"
					>
						<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<polyline points="9 18 15 12 9 6" />
						</svg>
					</button>
				</div>
			</div>
		</div>
	</section>

	<!-- Isi utama: Kisi bulanan + Panel rincian & Daftar agenda -->
	<div class="mx-auto max-w-[1180px] px-3 pt-5 sm:px-6 lg:grid lg:grid-cols-12 lg:items-start lg:gap-7">
		<!-- Kisi Kalender Bulanan -->
		<div class="space-y-6 lg:col-span-7" bind:this={kisiWadahEl}>
			<KisiKalenderGuru
				{mingguList}
				{tanggalTerpilih}
				onpilihTanggal={pilihTanggal}
			/>

			<!-- Di HP & tablet, daftar agenda tampil tepat di bawah kisi -->
			<div class="lg:hidden">
				<DaftarAgendaBulan
					{bulanAktif}
					bulanHariIni={BULAN_AWAL}
					daftar={daftarBulan}
					saring={saringJenis}
					{tanggalTerpilih}
					onsaring={(j) => (saringJenis = j)}
					onpilihAgenda={pilihAgenda}
					onkeBulanIni={keBulanIni}
				/>
			</div>
		</div>

		<!-- Kolom Samping Desktop: Rincian tanggal terpilih + Daftar agenda bulan berjalan -->
		<aside class="hidden space-y-6 lg:col-span-5 lg:block">
			<LembarRincianKalender
				tanggalIso={tanggalTerpilih}
				hariIniIso={HARI_REFERENSI}
				daftarAgenda={agendaTanggalTerpilih}
				{koreksiHijriah}
			/>

			<DaftarAgendaBulan
				{bulanAktif}
				bulanHariIni={BULAN_AWAL}
				daftar={daftarBulan}
				saring={saringJenis}
				{tanggalTerpilih}
				onsaring={(j) => (saringJenis = j)}
				onpilihAgenda={pilihAgenda}
				onkeBulanIni={keBulanIni}
			/>
		</aside>
	</div>

	<!-- Lembar bawah rincian agenda untuk layar HP & tablet -->
	{#if lembarHpTerbuka}
		<div
			role="dialog"
			aria-modal="true"
			aria-label="Rincian tanggal dan agenda"
			class="fixed inset-0 z-[90] flex items-end justify-center lg:hidden"
		>
			<button
				type="button"
				aria-label="Tutup rincian"
				onclick={() => (lembarHpTerbuka = false)}
				class="fixed inset-0 border-0 bg-[#0b1019]/60 p-0"
			></button>
			<div class="relative z-10 max-h-[85dvh] w-full overflow-y-auto rounded-t-[24px] border-t border-[#e4dbc9] bg-white p-5 pb-8 shadow-2xl">
				<LembarRincianKalender
					tanggalIso={tanggalTerpilih}
					hariIniIso={HARI_REFERENSI}
					daftarAgenda={agendaTanggalTerpilih}
					{koreksiHijriah}
					modeSheet={true}
					ontutup={() => (lembarHpTerbuka = false)}
				/>
			</div>
		</div>
	{/if}
</div>

<style>
	/* Beri ruang otomatis sejak render awal bila layout publik masih menampilkan bilah atas tetap.
	   Begitu layout aplikasi guru terpisah tanpa header fixed, ruang otomatis kembali rapat. */
	:global(body:has(header.fixed)) .kepala-kalender-guru:not(.kepala-setelah-spanduk),
	:global(body:has(header.fixed)) .spanduk-offline-kalender {
		padding-top: 5.75rem;
	}

	@media (min-width: 640px) {
		:global(body:has(header.fixed)) .kepala-kalender-guru:not(.kepala-setelah-spanduk),
		:global(body:has(header.fixed)) .spanduk-offline-kalender {
			padding-top: 6.5rem;
		}
	}
</style>
