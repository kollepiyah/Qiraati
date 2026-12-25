<script lang="ts">
	// Layar penuh Jadwal Sholat iQiraati (tanpa notifikasi adzan).
	// Menghitung 8 waktu sholat di perangkat dari lokasi & metode hisab aktif (default Falakiyah NU).
	import { situs } from '#lib/stores/situs.svelte';
	import { appGuru } from '#lib/stores/appGuru.svelte';
	import {
		formatTanggalPanjang,
		hitungHijriah,
		hitungPasaran,
		keIsoLokal,
		parseIsoLokal
	} from '#lib/utils/tanggal';
	import { METODE, NAMA_WAKTU, URUTAN_WAKTU } from '#lib/utils/waktuSholat';

	const idt = $derived(situs.pengaturan.identitas);
	let geserHari = $state(0);

	const tanggalIso = $derived.by(() => {
		const dt = parseIsoLokal(appGuru.hariIni);
		dt.setDate(dt.getDate() + geserHari);
		return keIsoLokal(dt);
	});

	const adalahHariIni = $derived(geserHari === 0);
	const jadwal = $derived(appGuru.jadwalTanggal(tanggalIso));
	const hijri = $derived(hitungHijriah(tanggalIso, situs.pengaturan.koreksi_hijriah));
	const pasaran = $derived(hitungPasaran(tanggalIso));
	const infoMetode = $derived(METODE[appGuru.metode]);
	const labelBerikutnya = $derived(NAMA_WAKTU[appGuru.berikutnya.kunci] ?? 'Subuh');
	const jamBerikutnya = $derived.by(() => {
		const j = appGuru.berikutnya.besok ? appGuru.jadwalBesok : appGuru.jadwalHariIni;
		return j.jam[appGuru.berikutnya.kunci] ?? '04:00';
	});
</script>

<svelte:head>
	<title>Jadwal Sholat - {idt.nama_navbar || 'iQiraati'}</title>
</svelte:head>

<div class="flex min-h-dvh w-full flex-col">
	<!-- Bilah atas -->
	<header
		class="sticky top-0 z-20"
		style="padding-top: env(safe-area-inset-top, 0px); background-color: var(--app-surface); border-bottom: 1px solid var(--app-line);"
	>
		<div class="app-pita flex h-[54px] items-center justify-between gap-2" style="--tepi: 0.625rem;">
		<a
			href="/app"
			aria-label="Kembali ke Beranda"
			class="inline-flex h-[44px] w-[44px] items-center justify-center rounded-full no-underline"
			style="color: var(--app-ink);"
		>
			<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
				<path d="m15 18-6-6 6-6" />
			</svg>
		</a>

		<h1 class="font-serif-judul m-0 flex-1 text-[17px] font-bold" style="color: var(--app-ink);">
			Jadwal Sholat
		</h1>

		<a
			href="/app/pengaturan#lokasi-sholat"
			aria-label="Pengaturan lokasi dan metode hisab"
			class="inline-flex h-[44px] w-[44px] items-center justify-center rounded-full no-underline"
			style="color: var(--app-muted);"
		>
			<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
				<circle cx="12" cy="12" r="3" />
				<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
			</svg>
		</a>
		</div>
	</header>

	<div class="app-pita flex-1 space-y-3.5 pt-4 pb-[calc(var(--app-dok)+2rem)]" style="--tepi: 0.875rem;">
		<!-- Kartu hero hitung mundur -->
		<section
			class="relative overflow-hidden rounded-[20px] p-5 text-[#f7f2ea]"
			style="background: linear-gradient(150deg, var(--app-kanvas-1) 0%, var(--app-kanvas-2) 100%); border: 1px solid var(--app-accent-border);"
		>
			<div class="flex items-center gap-1.5 text-[12.5px] text-[#f0cfa9]">
				<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
					<path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z" />
				</svg>
				<span class="font-semibold text-white">{appGuru.labelLokasi}</span>
				{#if appGuru.korcamAktif}
					<span class="opacity-85">· Korcam {appGuru.korcamAktif}</span>
				{/if}
			</div>

			<div class="mt-3 flex flex-wrap items-baseline justify-between gap-2">
				<div>
					<p class="m-0 text-[12px] text-[#f0cfa9]">Waktu wajib berikutnya</p>
					<p class="angka m-0 mt-0.5 text-[28px] leading-tight font-bold text-white">
						{labelBerikutnya} {jamBerikutnya}
						<span class="text-[15px] font-semibold text-[#f0cfa9]">{appGuru.zonaWaktu}</span>
					</p>
				</div>
				<p class="angka m-0 rounded-full bg-black/25 px-3 py-1 text-[13px] font-semibold text-white">
					{appGuru.teksHitungMundur}
				</p>
			</div>

			<p class="m-0 mt-3 text-[11.5px] text-[#f7f2ea]/80">
				Metode: <strong class="text-white">{infoMetode.label}</strong> ({infoMetode.keterangan})
			</p>
		</section>

		<!-- Penggeser tanggal simetris -->
		<section
			class="rounded-[16px] px-3 py-2.5"
			style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
		>
			<div class="flex items-center justify-between gap-2">
				<button
					type="button"
					aria-label="Hari sebelumnya"
					onclick={() => (geserHari -= 1)}
					class="inline-flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full"
					style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line); color: var(--app-ink);"
				>
					<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="m15 18-6-6 6-6" />
					</svg>
				</button>

				<div class="min-w-0 text-center">
					<p class="m-0 text-[13.5px] font-bold" style="color: var(--app-ink);">
						{formatTanggalPanjang(tanggalIso)}
					</p>
					<p class="angka m-0 mt-0.5 text-[11.8px]" style="color: var(--app-muted);">
						{hijri.teks} · {pasaran}
					</p>
				</div>

				<button
					type="button"
					aria-label="Hari berikutnya"
					onclick={() => (geserHari += 1)}
					class="inline-flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full"
					style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line); color: var(--app-ink);"
				>
					<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="m9 18 6-6-6-6" />
					</svg>
				</button>
			</div>

			{#if !adalahHariIni}
				<div class="mt-2 text-center">
					<button
						type="button"
						onclick={() => (geserHari = 0)}
						class="min-h-[34px] rounded-full px-4 text-[12px] font-bold"
						style="background-color: var(--app-accent-soft); border: 1px solid var(--app-accent-border); color: var(--app-accent-teks);"
					>
						Kembali ke Hari Ini
					</button>
				</div>
			{/if}
		</section>

		<!-- Daftar 8 waktu sholat -->
		<section
			aria-label="Daftar waktu sholat"
			class="overflow-hidden rounded-[16px]"
			style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
		>
			{#each URUTAN_WAKTU as kunci, idx (kunci)}
				<div
					class="flex items-center justify-between px-4 py-3 text-[14.5px]"
					style="{idx > 0 ? 'border-top: 1px solid var(--app-line);' : ''}{adalahHariIni && !appGuru.berikutnya.besok && appGuru.berikutnya.kunci === kunci
						? 'background-color: var(--app-accent-soft); color: var(--app-accent-teks); font-weight: 700;'
						: 'color: var(--app-ink);'}"
				>
					<span class="flex items-center gap-2">
						<span>{NAMA_WAKTU[kunci]}</span>
						{#if adalahHariIni && !appGuru.berikutnya.besok && appGuru.berikutnya.kunci === kunci}
							<span
								class="rounded-full px-2 py-0.5 text-[10.5px] font-bold"
								style="background-color: var(--app-accent); color: var(--app-accent-btn-ink);"
							>
								Berikutnya
							</span>
						{/if}
					</span>
					<span class="angka font-bold">
						{jadwal.jam[kunci]} {appGuru.zonaWaktu}
					</span>
				</div>
			{/each}
		</section>

		<!-- Catatan jujur tanpa notifikasi adzan + pintasan pengaturan -->
		<div
			class="rounded-[14px] p-3.5 text-[12.5px] leading-relaxed"
			style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-muted);"
		>
			<p class="m-0">
				Jadwal sholat saja, tanpa notifikasi adzan. Waktu dihitung langsung di perangkat dari lokasi Anda sehingga tetap dapat dibuka tanpa internet.
			</p>
			<a
				href="/app/pengaturan#lokasi-sholat"
				class="mt-2.5 inline-flex min-h-[38px] items-center rounded-full px-3.5 text-[12.5px] font-bold no-underline"
				style="background-color: var(--app-accent-soft); border: 1px solid var(--app-accent-border); color: var(--app-accent-teks);"
			>
				Atur Lokasi &amp; Metode Hisab
			</a>
		</div>
	</div>
</div>
