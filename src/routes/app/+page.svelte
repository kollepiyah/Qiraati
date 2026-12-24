<script lang="ts">
	// Beranda Aplikasi Guru: tanggal hari ini (Masehi, Hijriah, Pasaran), Lanjutkan Membaca,
	// pintasan dua fitur utama (Al-Qur'an & Kalender), agenda terdekat, dan status simpanan ponsel.
	import { browser } from '$app/env';
	import { situs } from '#lib/stores/situs.svelte';
	import {
		formatRentangTanggal,
		formatTanggalPanjang,
		hitungHijriah,
		hitungJumlahHari,
		hitungPasaran,
		keIsoLokal,
		labelJenisAgenda,
		pecahKotakTanggal,
		urutkanAgenda
	} from '#lib/utils/tanggal';
	import {
		bacaRecentPages,
		cekStatusOfflineQuran,
		type RiwayatHalaman,
		type StatusSimpananQuran
	} from '#lib/quran/layanan';
	import type { AgendaItem } from '#lib/data/konten';

	const idt = $derived(situs.pengaturan.identitas);
	const hariIso = $derived(keIsoLokal(new Date()));
	const tanggalMasehi = $derived(formatTanggalPanjang(hariIso));
	const tanggalHijri = $derived(hitungHijriah(hariIso, situs.pengaturan.koreksi_hijriah));
	const pasaran = $derived(hitungPasaran(hariIso));

	let terakhir = $state<RiwayatHalaman | null>(null);
	let statusSimpanan = $state<StatusSimpananQuran>({
		siap: false,
		jumlahJuz: 0,
		jumlahGambar: 0,
		total: 604,
		juzTersimpan: []
	});
	let cekSimpananSelesai = $state(false);

	// Persentase posisi baca dari 604 halaman untuk garis bertitik .rentang
	const persenPosisi = $derived(
		terakhir ? Math.max(5, Math.min(100, Math.round((terakhir.halaman / 604) * 100))) : 5
	);

	// Ambil agenda kegiatan terdekat mulai hari ini; bila belum ada yang sesuai tanggal berjalan, tampilkan urutan awal
	const agendaTerdekat = $derived.by<AgendaItem[]>(() => {
		const semua = urutkanAgenda(situs.agenda);
		const mendatang = semua.filter((a) => (a.akhir || a.mulai) >= hariIso);
		return (mendatang.length > 0 ? mendatang : semua).slice(0, 4);
	});

	$effect(() => {
		if (!browser) return;
		terakhir = bacaRecentPages()[0] ?? null;
		cekStatusOfflineQuran()
			.then((st) => {
				statusSimpanan = st;
			})
			.catch(() => {})
			.finally(() => {
				cekSimpananSelesai = true;
			});
	});
</script>

<svelte:head>
	<title>{idt.nama_navbar || 'i-Qiraati'} - {idt.cabang}</title>
</svelte:head>

<div class="mx-auto w-full max-w-3xl space-y-5 px-4 py-5 sm:px-6 sm:py-7">
	<!-- Blok Tanggal Hari Ini (Masehi, Hijriah, Pasaran Jawa) -->
	<section class="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#243145] via-[#1a2332] to-[#111824] p-5 text-[#f7f2ea] shadow-[0_18px_38px_-22px_rgba(12,18,28,0.68)] sm:p-6">
		<div aria-hidden="true" class="pola-bintang-gelap pointer-events-none absolute inset-0 opacity-35"></div>
		<div class="relative z-10 flex flex-wrap items-start justify-between gap-4">
			<div class="space-y-1">
				<p class="text-xs font-semibold text-[#e5bc91]">Hari ini</p>
				<h1 class="font-serif-judul text-2xl font-semibold text-white sm:text-3xl">
					{tanggalMasehi}
				</h1>
				<p class="angka text-sm text-[#cdd4df] sm:text-base">
					{tanggalHijri.teks} <span class="mx-1.5 text-[#c58f5c]">/</span> {pasaran}
				</p>
			</div>

			<a
				href="/app/kalender"
				class="btn btn-sm btn-kaca shrink-0"
			>
				Buka Kalender
			</a>
		</div>
	</section>

	<!-- Fokus Utama: Lanjutkan Membaca Mushaf -->
	<section class="rounded-3xl border border-[#e4dbc9] bg-[#fcf9f2] p-5 shadow-[0_10px_26px_-18px_rgba(26,35,50,0.22)] sm:p-6">
		<div class="flex flex-wrap items-baseline justify-between gap-2">
			<p class="text-xs font-bold text-[#7d4e21]">
				{terakhir ? 'Lanjutkan membaca' : 'Mushaf Al-Qur\'an 15 Baris'}
			</p>
			{#if terakhir}
				<p class="angka text-xs font-semibold text-[#4f5b6d]">
					Halaman {terakhir.halaman} dari 604
				</p>
			{/if}
		</div>

		<div class="mt-2 flex flex-wrap items-baseline justify-between gap-3">
			<div class="min-w-0">
				<h2 class="font-serif-judul text-2xl font-semibold text-[#1a2332]">
					{#if terakhir}
						{terakhir.surahNama || `Halaman ${terakhir.halaman}`}
					{:else}
						Al-Fatihah
					{/if}
				</h2>
				<p class="angka mt-0.5 text-sm text-[#4f5b6d]">
					{#if terakhir}
						Juz {terakhir.juz}, halaman {terakhir.halaman}
					{:else}
						Juz 1, halaman 1 dari 604 halaman mushaf standar Indonesia
					{/if}
				</p>
			</div>

			{#if terakhir?.surahArab}
				<span class="font-[family-name:var(--font-arab)] text-2xl text-[#1a2332]">
					{terakhir.surahArab}
				</span>
			{/if}
		</div>

		<!-- Ciri khas garis bertitik .rentang untuk menunjukkan posisi halaman di mushaf -->
		<div class="relative mt-4 flex h-3 items-center" aria-hidden="true">
			<div class="h-[2px] w-full rounded-full bg-[#e4dbc9]"></div>
			<span
				class="rentang rentang-terang absolute left-0"
				style:width="{persenPosisi}%"
			></span>
		</div>

		<div class="mt-5 flex flex-wrap gap-2.5">
			<a
				href="/app/quran/{terakhir ? terakhir.halaman : 1}"
				class="btn btn-lg btn-tembaga flex-1 sm:flex-none"
			>
				{terakhir ? 'Lanjutkan Membaca' : 'Mulai Membaca Mushaf'}
			</a>
			<a
				href="/app/quran"
				class="btn btn-lg btn-garis flex-1 sm:flex-none"
			>
				Daftar Juz &amp; Surah
			</a>
		</div>
	</section>

	<!-- Pintasan Cepat Dua Fitur Utama -->
	<section aria-label="Fitur utama aplikasi guru" class="grid gap-3 sm:grid-cols-2">
		<a
			href="/app/quran"
			class="kartu-terang group flex items-start gap-3.5 rounded-2xl p-4 text-left no-underline"
		>
			<span class="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#f2e5d3] text-[#7d4e21] transition group-hover:bg-[#1a2332] group-hover:text-[#e5bc91]">
				<svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H10a2 2 0 0 1 2 2v16a1.5 1.5 0 0 0-1.5-1.5H4.5A2.5 2.5 0 0 1 2 17V5.5Z" />
					<path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H14a2 2 0 0 0-2 2v16a1.5 1.5 0 0 1 1.5-1.5h6A2.5 2.5 0 0 0 22 17V5.5Z" />
				</svg>
			</span>
			<div class="min-w-0">
				<h2 class="text-base font-bold text-[#1a2332]">Al-Qur'an 15 Baris</h2>
				<p class="mt-0.5 text-sm leading-snug text-[#4f5b6d]">
					Indeks Juz, Surah, 7 Manzil, murottal, tafsir, dan Al-Qur'an Waqaf Ibtida'.
				</p>
			</div>
		</a>

		<a
			href="/app/kalender"
			class="kartu-terang group flex items-start gap-3.5 rounded-2xl p-4 text-left no-underline"
		>
			<span class="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#f2e5d3] text-[#7d4e21] transition group-hover:bg-[#1a2332] group-hover:text-[#e5bc91]">
				<svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<rect x="3" y="4" width="18" height="18" rx="2" />
					<line x1="16" y1="2" x2="16" y2="6" />
					<line x1="8" y1="2" x2="8" y2="6" />
					<line x1="3" y1="10" x2="21" y2="10" />
				</svg>
			</span>
			<div class="min-w-0">
				<h2 class="text-base font-bold text-[#1a2332]">Kalender Cabang</h2>
				<p class="mt-0.5 text-sm leading-snug text-[#4f5b6d]">
					Jadwal agenda umum cabang, agenda Korcam, tanggal Hijriah, dan pasaran Jawa.
				</p>
			</div>
		</a>
	</section>

	<!-- Agenda Terdekat Cabang -->
	<section class="overflow-hidden rounded-3xl border border-[#e4dbc9] bg-white">
		<div class="flex items-center justify-between gap-3 border-b border-[#e4dbc9] px-5 py-3.5">
			<h2 class="font-serif-judul text-lg font-semibold text-[#1a2332]">Agenda Terdekat Cabang</h2>
			<a
				href="/app/kalender"
				class="inline-flex min-h-[44px] items-center text-sm font-bold text-[#7d4e21] no-underline hover:underline"
			>
				Lihat semua
			</a>
		</div>

		{#if agendaTerdekat.length === 0}
			<p class="px-5 py-6 text-sm text-[#4f5b6d]">Belum ada jadwal kegiatan yang tercatat.</p>
		{:else}
			<ul class="divide-y divide-[#e4dbc9]">
				{#each agendaTerdekat as item (item.id)}
					<li>
						<button
							type="button"
							onclick={() => situs.bukaRincianAgenda(item)}
							class="flex w-full items-start gap-3.5 px-5 py-3.5 text-left transition hover:bg-[#fcf9f2]"
						>
							<div class="w-12 shrink-0 rounded-xl border border-[#e4dbc9] bg-[#f7f2ea] py-1.5 text-center">
								<span class="block text-[11px] font-bold {item.jenis === 'korcam' ? 'text-[#1a2332]' : 'text-[#7d4e21]'}">
									{pecahKotakTanggal(item.mulai).bulan}
								</span>
								<span class="angka block text-base font-bold leading-tight text-[#1a2332]">
									{pecahKotakTanggal(item.mulai).hari}
								</span>
							</div>

							<div class="min-w-0 flex-1 space-y-1">
								<p class="text-sm font-bold text-[#1a2332]">{item.judul}</p>
								<p class="angka text-xs text-[#4f5b6d]">
									{formatRentangTanggal(item.mulai, item.akhir)}
									{#if item.jam}
										<span>, {item.jam}</span>
									{/if}
								</p>
								{#if hitungJumlahHari(item.mulai, item.akhir) > 1}
									<div class="flex items-center gap-2 pt-0.5">
										<span
											class="rentang w-12 {item.jenis === 'korcam' ? 'bg-[#1a2332]' : 'rentang-terang'}"
											aria-hidden="true"
										></span>
										<span class="angka text-xs font-semibold text-[#7d4e21]">
											{hitungJumlahHari(item.mulai, item.akhir)} hari
										</span>
									</div>
								{/if}
								{#if item.tempat}
									<p class="text-xs text-[#4f5b6d]">{item.tempat}</p>
								{/if}
							</div>

							<span
								class="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold {item.jenis === 'korcam'
									? 'bg-[#1a2332]/10 text-[#1a2332]'
									: 'bg-[#f2e5d3] text-[#7d4e21]'}"
							>
								{labelJenisAgenda(item.jenis, item.korcam)}
							</span>
						</button>
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	<!-- Status Kesiapan Baca Tanpa Internet -->
	<section class="rounded-3xl border border-[#e4dbc9] bg-[#fcf9f2] p-5">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<div class="min-w-0 space-y-1">
				<h2 class="text-base font-bold text-[#1a2332]">Kesiapan Baca Tanpa Internet</h2>
				<p class="text-sm text-[#4f5b6d]">
					{#if !cekSimpananSelesai}
						Memeriksa simpanan Al-Qur'an di ponsel...
					{:else if statusSimpanan.siap}
						Seluruh 604 halaman Al-Qur'an sudah tersimpan di ponsel dan siap dibuka kapan saja.
					{:else if statusSimpanan.jumlahGambar > 0}
						<span class="angka font-semibold text-[#1a2332]">{statusSimpanan.jumlahGambar}</span> dari 604 halaman tersimpan di ponsel ({statusSimpanan.juzTersimpan.length} juz lengkap).
					{:else}
						Simpan Al-Qur'an agar tetap terbuka saat tanpa internet.
					{/if}
				</p>
			</div>

			<a
				href="/app/quran#simpan-tanpa-internet"
				class="btn btn-md {statusSimpanan.siap ? 'btn-garis' : 'btn-tembaga'} shrink-0"
			>
				{statusSimpanan.siap ? 'Kelola Simpanan' : 'Simpan di Ponsel'}
			</a>
		</div>
	</section>
</div>
