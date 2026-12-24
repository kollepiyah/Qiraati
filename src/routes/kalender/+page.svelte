<script lang="ts">
	import { situs } from '#lib/stores/situs.svelte';
	import { HARI_REFERENSI, type JenisAgenda } from '#lib/data/konten';
	import { gerakCepat } from '#lib/utils/animasi';
	import {
		formatBulanTahun,
		formatHariSingkat,
		formatRentangTanggal,
		formatTanggalSingkat,
		hitungHijriah,
		hitungJumlahHari,
		hitungPasaran,
		labelJenisAgenda,
		saringAgendaBulan
	} from '#lib/utils/tanggal';
	import LatarBintang from '#lib/components/LatarBintang.svelte';

	const BULAN_TERSEDIA = ['2026-11', '2026-12', '2027-01', '2027-02', '2027-03'];
	const BULAN_AWAL = '2026-12';

	let bulanAktif = $state(BULAN_AWAL);
	let saringJenis = $state<'semua' | JenisAgenda>('semua');
	let panggungEl = $state<HTMLElement | null>(null);

	const idt = $derived(situs.pengaturan.identitas);
	const teks = $derived(situs.pengaturan.teks_bagian);
	const hal = $derived(situs.pengaturan.halaman_lain.kalender);
	const idxBulan = $derived(BULAN_TERSEDIA.indexOf(bulanAktif));
	const daftarBulan = $derived(saringAgendaBulan(situs.agenda, bulanAktif, saringJenis));
	const hijriIni = $derived(hitungHijriah(HARI_REFERENSI, situs.pengaturan.koreksi_hijriah));
	const pasaranIni = $derived(hitungPasaran(HARI_REFERENSI));

	function pindahBulan(ymBaru: string) {
		if (!BULAN_TERSEDIA.includes(ymBaru) || ymBaru === bulanAktif) return;
		const arah = BULAN_TERSEDIA.indexOf(ymBaru) > idxBulan ? 1 : -1;
		bulanAktif = ymBaru;
		requestAnimationFrame(() => {
			if (panggungEl) gerakCepat(panggungEl, { x: [arah * 24, 0], opacity: [0.35, 1] }, 0.22);
		});
	}
</script>

<svelte:head>
	<title>Kalender Kegiatan - {idt.nama_situs}</title>
</svelte:head>

<section class="relative overflow-hidden border-b border-[#e5bc91]/18 bg-gradient-to-b from-[#243145] via-[#1a2332] to-[#111824] pt-28 pb-10 text-[#f7f2ea] sm:pt-32 sm:pb-12">
	<LatarBintang varian="seksi" tampilWatermark={false} />
	<div class="relative z-10 mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8">
		{#if hal.label}
			<div class="text-xs font-bold text-[#e5bc91]">{hal.label}</div>
		{/if}
		<h1 class="font-serif-judul mt-1.5 text-3xl font-semibold text-white sm:text-4xl">
			{hal.judul}
		</h1>
		{#if hal.subjudul}
			<p class="mt-2 max-w-2xl text-sm text-[#cdd4df] sm:text-base">
				{hal.subjudul}
			</p>
		{/if}
	</div>
</section>

<section class="bg-[#f7f2ea] py-12 sm:py-16">
	<div class="mx-auto grid max-w-[1180px] grid-cols-1 items-start gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
		<div class="lg:col-span-8">
			<!-- Navigasi bulan -->
			<div class="mb-4 flex flex-wrap items-center justify-between gap-3">
				<h2 class="font-serif-judul text-2xl font-semibold text-[#1a2332]">
					{formatBulanTahun(bulanAktif)}
				</h2>
				<div class="flex items-center gap-2">
					<button
						type="button"
						aria-label="Bulan sebelumnya"
						disabled={idxBulan <= 0}
						onclick={() => pindahBulan(BULAN_TERSEDIA[idxBulan - 1]!)}
						class="btn btn-ikon btn-garis"
					>
						<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<polyline points="15 18 9 12 15 6" />
						</svg>
					</button>
					<button
						type="button"
						disabled={bulanAktif === BULAN_AWAL}
						onclick={() => pindahBulan(BULAN_AWAL)}
						class="btn btn-sm btn-garis"
					>
						Bulan ini
					</button>
					<button
						type="button"
						aria-label="Bulan berikutnya"
						disabled={idxBulan >= BULAN_TERSEDIA.length - 1}
						onclick={() => pindahBulan(BULAN_TERSEDIA[idxBulan + 1]!)}
						class="btn btn-ikon btn-garis"
					>
						<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<polyline points="9 18 15 12 9 6" />
						</svg>
					</button>
				</div>
			</div>

			<!-- Saring jenis agenda -->
			<div role="group" aria-label="Saring jenis agenda" class="mb-6 flex flex-wrap gap-2">
				{#each [['semua', 'Semua'], ['umum', 'Agenda Umum'], ['korcam', 'Agenda Korcam']] as [kode, label]}
					<button
						type="button"
						aria-pressed={saringJenis === kode}
						onclick={() => (saringJenis = kode as 'semua' | JenisAgenda)}
						class="btn btn-sm {saringJenis === kode ? 'btn-gelap' : 'btn-garis'}"
					>
						{label}
					</button>
				{/each}
			</div>

			<div bind:this={panggungEl} aria-live="polite">
				{#if daftarBulan.length === 0}
					<div class="rounded-[20px] border border-dashed border-[#b9ae9c] bg-white p-7">
						<h3 class="font-serif-judul text-lg font-semibold text-[#1a2332]">
							Tidak ada agenda pada {formatBulanTahun(bulanAktif)}
						</h3>
						<p class="mt-1 text-sm text-[#4f5b6d]">
							Belum ada jadwal yang tercatat untuk pilihan saring ini.
						</p>
						{#if bulanAktif !== BULAN_AWAL}
							<div class="mt-4">
								<button type="button" onclick={() => pindahBulan(BULAN_AWAL)} class="btn btn-sm btn-garis">
									Kembali ke {formatBulanTahun(BULAN_AWAL)}
								</button>
							</div>
						{/if}
					</div>
				{:else}
					<ul class="m-0 list-none border-t border-[#e4dbc9] p-0">
						{#each daftarBulan as item (item.id)}
							<li class="grid grid-cols-1 items-center gap-3 border-b border-[#e4dbc9] py-4 md:grid-cols-[235px_1fr_auto] md:gap-6">
								<div class="space-y-1">
									<div class="angka text-sm font-bold text-[#1a2332]">
										{formatRentangTanggal(item.mulai, item.akhir)}
									</div>
									{#if item.akhir && item.akhir !== item.mulai}
										<div class="angka grid grid-cols-[auto_1fr_auto] items-center gap-2 text-xs text-[#4f5b6d]" aria-label="Berlangsung {hitungJumlahHari(item.mulai, item.akhir)} hari">
											<span>{formatHariSingkat(item.mulai)}</span>
											<span class="rentang {item.jenis === 'korcam' ? 'bg-[#1a2332]' : 'rentang-terang'}" aria-hidden="true"></span>
											<span>{formatHariSingkat(item.akhir)}</span>
										</div>
									{/if}
									<div class="inline-flex items-center gap-1.5 text-xs font-bold {item.jenis === 'korcam' ? 'text-[#1a2332]' : 'text-[#7d4e21]'}">
										<span>
											{labelJenisAgenda(item.jenis, item.korcam)}{item.akhir && item.akhir !== item.mulai
												? `, ${hitungJumlahHari(item.mulai, item.akhir)} hari`
												: ''}
										</span>
									</div>
								</div>

								<div>
									<div class="text-base font-bold text-[#1a2332]">{item.judul}</div>
									<div class="angka mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs sm:text-sm text-[#4f5b6d]">
										{#if item.jam}<span>Jam {item.jam}</span>{/if}
										{#if item.tempat}<span>{item.tempat}</span>{/if}
										{#if item.peserta}<span>Peserta: {item.peserta}</span>{/if}
									</div>
									{#if item.catatan}
										<p class="mt-1 text-xs sm:text-sm text-[#4f5b6d]">{item.catatan}</p>
									{/if}
								</div>

								<div>
									<button
										type="button"
										onclick={() => situs.bukaRincianAgenda(item)}
										class="btn btn-sm btn-garis"
									>
										{teks.label_rincian}
									</button>
								</div>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
		</div>

		<!-- Kartu samping info kalender lengkap di Aplikasi Guru -->
		<aside class="space-y-4 rounded-[22px] border border-[#e4dbc9] bg-white p-5 lg:col-span-4">
			{#if hal.kartu_aplikasi_judul}
				<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">
					{hal.kartu_aplikasi_judul}
				</h2>
			{/if}
			{#if hal.kartu_aplikasi_isi}
				<p class="text-sm leading-relaxed text-[#4f5b6d]">
					{hal.kartu_aplikasi_isi}
				</p>
			{/if}
			<div class="rounded-2xl border border-[#e4dbc9] bg-[#f7f2ea] p-3.5 text-xs sm:text-sm">
				<div class="font-bold text-[#7d4e21]">Hari ini ({formatTanggalSingkat(HARI_REFERENSI)})</div>
				<div class="angka mt-0.5 text-[#1a2332]">{hijriIni.teks}, {pasaranIni}</div>
			</div>
			<button type="button" onclick={() => situs.bukaModalAplikasi()} class="btn btn-md btn-tembaga w-full">
				{idt.label_buka_aplikasi || 'Buka Aplikasi'}
			</button>
		</aside>
	</div>
</section>
