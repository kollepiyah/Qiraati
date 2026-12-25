<script lang="ts">
	import { situs } from '#lib/stores/situs.svelte';
	import type { JenisAgenda } from '#lib/data/konten';
	import { labelJumlahFoto, sampulAlbum } from '#lib/utils/album';
	import { gerakCepat, pasangInteraksiDesktop, pasangRevealHalaman } from '#lib/utils/animasi';
	import { tanggalWibIso } from '#lib/utils/kunjungan';
	import {
		formatHariSingkat,
		formatRentangTanggal,
		formatTanggalPanjang,
		formatTanggalSingkat,
		hitungHijriah,
		hitungJumlahHari,
		hitungPasaran,
		labelJenisAgenda,
		pecahKotakTanggal,
		urutkanAgenda
	} from '#lib/utils/tanggal';
	import { urlAman } from '#lib/utils/keamanan';
	import LatarBintang from '#lib/components/LatarBintang.svelte';

	let akarEl = $state<HTMLElement | null>(null);
	let panggungKabarEl = $state<HTMLElement | null>(null);
	let panelPasangEl = $state<HTMLElement | null>(null);

	let tabKabar = $state<'agenda' | 'dokumentasi'>('agenda');
	let saringAgendaBeranda = $state<'semua' | JenisAgenda>('semua');
	let tabPonsel = $state<'android' | 'iphone'>('android');

	const p = $derived(situs.pengaturan);
	const aktif = $derived(p.bagian_aktif);
	const hero = $derived(p.hero);
	const profil = $derived(p.profil);
	const teks = $derived(p.teks_bagian);
	const appInfo = $derived(p.aplikasi);
	const idt = $derived(p.identitas);

	const bgHero = $derived(urlAman(hero.bg_hero_url, { izinkanRelatif: true }));
	const fotoHero = $derived(urlAman(hero.foto_hero_url, { izinkanRelatif: true }));
	const fotoSambutan = $derived(urlAman(profil.sambutan_foto_url, { izinkanRelatif: true }));
	const urlPlayStore = $derived(urlAman(idt.url_playstore));

	const hariIniIso = tanggalWibIso();
	const hijriHariIni = $derived(hitungHijriah(hariIniIso, p.koreksi_hijriah));
	const pasaranHariIni = $derived(hitungPasaran(hariIniIso));

	const semuaAgendaUrut = $derived(urutkanAgenda(situs.agenda));
	const agendaMendatang = $derived(
		semuaAgendaUrut.filter((a) => (a.akhir || a.mulai) >= hariIniIso)
	);
	const kegiatanTerdekat = $derived(
		agendaMendatang
			.filter((a) => saringAgendaBeranda === 'semua' || a.jenis === saringAgendaBeranda)
			.slice(0, 4)
	);
	const agendaBerikutnya = $derived(agendaMendatang[0] ?? null);
	const artikelTerbit = $derived(situs.artikel.filter((a) => a.status === 'terbit').slice(0, 3));
	const albumTerbaru = $derived(situs.album.slice(0, 3));

	const warnaContohMap: Record<string, string> = {
		tembaga: 'bg-[#e8d4bc] text-[#1a2332]',
		cokelat: 'bg-[#6b4423] text-[#fbf6ee]',
		midnight: 'bg-[#223045] text-[#f7f2ea]',
		slate: 'bg-[#334155] text-[#f7f2ea]',
		krem: 'bg-[#efe6d8] text-[#1a2332]',
		pasir: 'bg-[#ddd3c2] text-[#1a2332]'
	};

	$effect(() => {
		if (!akarEl) return;
		const bersihDesk = pasangInteraksiDesktop(akarEl);
		const bersihRev = pasangRevealHalaman(akarEl);
		return () => {
			bersihDesk();
			bersihRev();
		};
	});

	function gantiTabKabar(tab: 'agenda' | 'dokumentasi') {
		if (tab === tabKabar) return;
		tabKabar = tab;
		requestAnimationFrame(() => {
			if (panggungKabarEl) {
				gerakCepat(panggungKabarEl, { opacity: [0.35, 1], y: [10, 0] }, 0.22);
			}
		});
	}

	function gantiTabPonsel(plat: 'android' | 'iphone') {
		if (plat === tabPonsel) return;
		tabPonsel = plat;
		requestAnimationFrame(() => {
			if (panelPasangEl) {
				gerakCepat(panelPasangEl, { opacity: [0.35, 1], x: [plat === 'android' ? -12 : 12, 0] }, 0.2);
			}
		});
	}
</script>

<svelte:head>
	<title>{idt.nama_situs}</title>
</svelte:head>

<div bind:this={akarEl}>
	<!-- ======================================================================
	     1. HERO MIDNIGHT QAHWA + EFEK BINTANG QIRAATI + SLOT FOTO KIAI
	     ====================================================================== -->
	<section
		aria-labelledby="judul-beranda"
		class="relative overflow-hidden bg-gradient-to-b from-[#243145] via-[#1a2332] to-[#111824] pt-22 pb-10 text-[#f7f2ea] sm:pt-25 sm:pb-12 lg:pt-27 lg:pb-12"
	>
		<!-- Slot Foto Latar Hero (diunggah Boss lewat /admin) -->
		{#if bgHero}
			<div aria-hidden="true" class="pointer-events-none absolute inset-0 overflow-hidden">
				<img
					src={bgHero}
					alt=""
					width="1350"
					height="1080"
					fetchpriority="high"
					class="hero-bg-masuk h-full w-full object-cover object-[center_18%]"
				/>
				<div class="absolute inset-0 bg-gradient-to-b from-[#111824]/56 via-[#1a2332]/44 to-[#111824]/92"></div>
				<div class="absolute inset-0 bg-gradient-to-r from-[#111824]/82 via-[#1a2332]/46 to-[#111824]/18"></div>
			</div>
		{/if}

		<!-- Efek bintang delapan sudut Qiraati + cahaya tembaga halus -->
		<LatarBintang varian="hero" tampilWatermark={!fotoHero} />

		<div class="relative z-10 mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8">
			<!-- Desktop: baris 1fr di atas & bawah menengahkan judul + kartu terhadap kolom kanan yang lebih tinggi -->
			<div class="grid grid-cols-1 items-start gap-y-4 lg:grid-cols-12 lg:grid-rows-[1fr_auto_auto_1fr] lg:gap-x-10 lg:gap-y-0">
				<!-- Blok 1: Eyebrow + Judul Utama (paling atas di semua layar) -->
				<div class="order-1 space-y-2.5 sm:space-y-3 lg:col-start-1 lg:col-span-7 lg:row-start-2">
					{#if hero.eyebrow}
						<div class="hero-masuk hero-d1 inline-flex items-center gap-2.5 text-xs sm:text-sm font-bold text-[#e5bc91]">
							<span id="hero-garis-wilayah" class="h-[2px] w-8 rounded-full bg-[#c58f5c]" aria-hidden="true"></span>
							<span>{hero.eyebrow}</span>
						</div>
					{/if}

					{#if hero.judul || hero.judul_sorotan}
						<h1
							id="judul-beranda"
							class="hero-masuk hero-d2 font-serif-judul max-w-none text-[1.35rem] leading-[1.28] font-semibold text-white sm:max-w-[24ch] sm:text-[2.1rem] sm:leading-[1.18] lg:text-[2.55rem] lg:leading-[1.14]"
						>
							{#if hero.judul}<span class="isi-klip block">{hero.judul}</span>{/if}
							{#if hero.judul_sorotan}<span class="isi-klip mt-1 block pb-0.5 italic font-medium text-[#e5bc91]">{hero.judul_sorotan}</span>{/if}
						</h1>
					{/if}
				</div>

				<!-- Blok 2: Foto Kiai + subjudul. HP: pembungkusnya "contents", jadi urutannya judul, foto, subjudul, kartu.
				     Desktop: satu kolom kanan, subjudul mengisi ruang kosong di bawah foto. -->
				<div
					id="hero-kolom-kanan"
					class="contents lg:col-start-8 lg:col-span-5 lg:row-start-1 lg:row-span-4 lg:flex lg:flex-col lg:items-center lg:gap-y-5 lg:pt-1"
				>
					{#if fotoHero}
						<div class="relative order-2 flex w-full flex-col items-center justify-end">
							<div
								aria-hidden="true"
								class="pointer-events-none absolute inset-x-4 top-4 bottom-6 rounded-full"
								style="background: radial-gradient(circle at 50% 54%, rgba(229,188,145,0.28) 0%, transparent 72%);"
							></div>
							<img
								src={fotoHero}
								alt={hero.foto_hero_alt || hero.foto_hero_nama || idt.nama_situs}
								width="903"
								height="673"
								fetchpriority="high"
								class="animasi-cutout-hero select-none relative z-10 mx-auto h-auto w-full max-w-[320px] object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.45)] sm:max-w-[410px] lg:max-w-[500px] {hero.foto_hero_blender
									? 'blender-bawah'
									: ''}"
							/>
							{#if hero.foto_hero_nama || hero.foto_hero_keterangan}
								<div
									id="kartu-nama-kiai"
									class="hero-masuk hero-d3 kaca-blur relative z-20 w-full max-w-[440px] rounded-2xl border border-[#e5bc91]/30 bg-[#111824]/88 px-4 py-2.5 text-center shadow-[0_14px_30px_-14px_rgba(0,0,0,0.75)] sm:w-auto sm:max-w-[480px] sm:px-5 {hero.foto_hero_blender
										? '-mt-11 sm:-mt-14 lg:-mt-16'
										: 'mt-2'}"
								>
									{#if hero.foto_hero_nama}
										<div class="font-serif-judul text-balance text-xs font-semibold leading-snug text-white sm:text-[13.5px]">
											{hero.foto_hero_nama}
										</div>
									{/if}
									{#if hero.foto_hero_keterangan}
										<div class="mt-0.5 text-[11px] font-semibold text-[#e5bc91]">{hero.foto_hero_keterangan}</div>
									{/if}
								</div>
							{/if}
						</div>
					{:else}
						<div
							class="relative order-2 mx-auto flex aspect-[4/5] w-full max-w-[240px] flex-col items-center justify-center overflow-hidden rounded-[26px] border border-[#e5bc91]/32 bg-gradient-to-b from-white/[0.08] via-[#1a2332]/75 to-[#0f1622]/90 p-6 text-center shadow-[0_24px_48px_-24px_rgba(0,0,0,0.55)] sm:max-w-[300px] lg:max-w-[330px]"
						>
							<div aria-hidden="true" class="pola-bintang-gelap pointer-events-none absolute inset-0 opacity-45"></div>
							<div class="relative z-10 flex flex-col items-center gap-3.5">
								<div class="grid h-20 w-20 place-items-center rounded-full border border-[#e5bc91]/35 bg-[#c58f5c]/14 sm:h-24 sm:w-24">
									<img
										src={idt.logo_url || '/img/logo-sm.png'}
										alt="Lambang Qiraati"
										width="56"
										height="56"
										fetchpriority="high"
										class="h-12 w-12 object-contain sm:h-14 sm:w-14"
									/>
								</div>
								<div class="space-y-1">
									<div class="font-serif-judul text-base font-semibold text-white sm:text-lg">
										Slot Foto Kiai
									</div>
									<p class="max-w-[20ch] text-xs leading-relaxed text-[#cdd4df]">
										Siap dipasang setelah foto dikirim
									</p>
								</div>
								{#if hero.foto_hero_nama}
									<div class="mt-1 border-t border-[#e5bc91]/20 pt-3">
										<div class="font-serif-judul text-xs font-semibold text-[#e5bc91] sm:text-sm">
											{hero.foto_hero_nama}
										</div>
										{#if hero.foto_hero_keterangan}
											<div class="mt-0.5 text-[11px] text-[#cdd4df]/90">{hero.foto_hero_keterangan}</div>
										{/if}
									</div>
								{/if}
							</div>
						</div>
					{/if}

					{#if hero.subjudul}
						<p class="hero-masuk hero-d3 order-3 max-w-xl text-sm leading-relaxed text-[#cdd4df] sm:text-[15px] lg:max-w-[440px] lg:text-center lg:text-pretty">
							{hero.subjudul}
						</p>
					{/if}
				</div>

				<!-- Blok 3: Kartu Kalender Hari Ini (paling bawah pada HP; di bawah judul pada Desktop) -->
				<div class="order-4 lg:col-start-1 lg:col-span-7 lg:row-start-3 lg:mt-6">
					{#if aktif.kartu_hari_ini}
						<div
							data-spotlight
							class="hero-masuk hero-d4 kaca-qahwa relative max-w-xl rounded-[22px] p-4 sm:p-5"
						>
							<div class="border-beam">
								<span class="beam-atas"></span>
							</div>

							<div class="flex flex-wrap items-start justify-between gap-3 {agendaBerikutnya ? 'border-b border-[#e5bc91]/18 pb-3.5' : ''}">
								<div class="min-w-0">
									{#if teks.hero_kalender_label}
										<div class="text-xs font-bold text-[#e5bc91]">{teks.hero_kalender_label}</div>
									{/if}
									<div class="font-serif-judul angka mt-0.5 text-lg font-semibold text-white sm:text-xl">
										{formatTanggalPanjang(hariIniIso)}
									</div>
									<div class="angka mt-0.5 text-xs text-[#cdd4df]">
										{hijriHariIni.teks}, {pasaranHariIni}
									</div>
								</div>
								<div class="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#e5bc91]/28 bg-white/[0.06]">
									<img
										src={idt.logo_url || '/img/logo-sm.png'}
										alt="Logo Qiraati"
										width="28"
										height="28"
										fetchpriority="high"
										class="h-7 w-7 object-contain"
									/>
								</div>
							</div>

							{#if agendaBerikutnya}
								<div class="mt-3.5 flex flex-wrap items-center justify-between gap-3">
									<div class="min-w-0 flex-1">
										<div class="flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#e5bc91]">
											{#if teks.hero_kegiatan_label}<span>{teks.hero_kegiatan_label}</span>{/if}
											<span class="rounded-full border border-[#e5bc91]/30 bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold text-[#f7f2ea]">
												{labelJenisAgenda(agendaBerikutnya.jenis, agendaBerikutnya.korcam)}
											</span>
										</div>
										<div class="mt-0.5 text-sm font-bold text-white">{agendaBerikutnya.judul}</div>
										<div class="angka mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-[#cdd4df]">
											<span>{formatRentangTanggal(agendaBerikutnya.mulai, agendaBerikutnya.akhir)}</span>
											{#if agendaBerikutnya.jam}<span>Jam {agendaBerikutnya.jam}</span>{/if}
											{#if agendaBerikutnya.tempat}<span>{agendaBerikutnya.tempat}</span>{/if}
										</div>
										{#if agendaBerikutnya.akhir && agendaBerikutnya.akhir !== agendaBerikutnya.mulai}
											<div class="angka mt-2 grid max-w-[240px] grid-cols-[auto_1fr_auto] items-center gap-2 text-[11px] text-[#e5bc91]">
												<span>{formatHariSingkat(agendaBerikutnya.mulai)}</span>
												<span class="rentang" data-anim-rentang="1" aria-hidden="true"></span>
												<span>{formatHariSingkat(agendaBerikutnya.akhir)}</span>
											</div>
										{/if}
									</div>
									<button
										type="button"
										onclick={() => situs.bukaRincianAgenda(agendaBerikutnya)}
										class="btn btn-sm btn-kaca shrink-0"
									>
										{teks.label_rincian || 'Rincian'}
									</button>
								</div>
							{/if}
						</div>
					{/if}
				</div>
			</div>
		</div>
	</section>

	<!-- PITA BERJALAN -->
	{#if aktif.pita_berjalan && p.pita_berjalan.length > 0}
		<div
			aria-label="Ruang lingkup kegiatan Qiraati Cabang Sidoarjo"
			class="relative overflow-hidden border-y border-[#e5bc91]/20 bg-[#111824] py-3.5 select-none"
			style="-webkit-mask-image: linear-gradient(to right, transparent, #000 7%, #000 93%, transparent); mask-image: linear-gradient(to right, transparent, #000 7%, #000 93%, transparent);"
		>
			<div class="animasi-pita flex w-max items-center gap-8">
				{#each [0, 1] as _}
					<div class="flex shrink-0 items-center gap-8">
						{#each p.pita_berjalan as item}
							<span class="font-serif-judul inline-flex items-center gap-8 text-sm font-medium text-[#f7f2ea] sm:text-[15px]">
								<span>{item}</span>
								<img
									src="/img/bintang-qiraati-terang.png"
									alt=""
									width="14"
									height="14"
									class="h-3.5 w-3.5 opacity-75"
								/>
							</span>
						{/each}
					</div>
				{/each}
			</div>
		</div>
	{/if}

	<!-- ======================================================================
	     2. TENTANG QIRAATI: LIMA PILAR PROGRAM + LPD + SAMBUTAN KOORDINATOR CABANG
	     ====================================================================== -->
	{#if aktif.profil}
		<section aria-labelledby="judul-profil-beranda" class="relative overflow-hidden bg-[#f7f2ea] py-14 sm:py-20">
			<div aria-hidden="true" class="pola-bintang-terang pointer-events-none absolute inset-0 opacity-70"></div>

			<div class="relative z-10 mx-auto max-w-[1180px] space-y-10 px-4 sm:px-6 lg:px-8">
				<!-- Tentang Qiraati: Langsung Lima Pilar Program Qiraati + Penopang LPD -->
				{#if profil.pilar.length > 0}
					<div data-reveal="up" class="space-y-5">
						<div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
							<div>
								{#if teks.pilar_beranda_label}
									<div class="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#7d4e21]">
										<span class="h-[2px] w-6 rounded-full bg-[#c58f5c]" aria-hidden="true"></span>
										<span>{teks.pilar_beranda_label}</span>
									</div>
								{/if}
								{#if teks.pilar_beranda_judul || teks.pilar_beranda_sorotan}
									<h2 id="judul-profil-beranda" class="font-serif-judul mt-1.5 text-2xl font-semibold text-[#1a2332] sm:text-3xl lg:text-[2.2rem]">
										{teks.pilar_beranda_judul}
										{#if teks.pilar_beranda_sorotan}
											<em class="font-medium italic text-[#7d4e21]">{teks.pilar_beranda_sorotan}</em>
										{/if}
									</h2>
								{/if}
							</div>
							{#if teks.pilar_beranda_tautan}
								<a
									href="/profil#lima-pilar"
									class="inline-flex min-h-[40px] items-center text-xs sm:text-sm font-bold text-[#7d4e21] underline underline-offset-4 transition hover:text-[#1a2332]"
								>
									{teks.pilar_beranda_tautan}
								</a>
							{/if}
						</div>

						<div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
							{#each profil.pilar as pil}
								<a
									href="/profil#lima-pilar"
									class="kartu-terang group flex flex-col rounded-[20px] p-4 text-[#1a2332] no-underline hover:-translate-y-0.5"
								>
									<div class="flex items-center justify-between gap-2">
										<span class="font-serif-judul angka text-sm font-bold text-[#7d4e21]">{pil.nomor}</span>
										{#if pil.singkatan}
											<span class="rounded-md bg-[#efe6d8] px-2 py-0.5 text-[11px] font-bold text-[#7d4e21]">{pil.singkatan}</span>
										{/if}
									</div>
									<h3 class="mt-2 text-sm font-bold leading-snug text-[#1a2332] group-hover:text-[#7d4e21] transition-colors">
										{pil.nama}
									</h3>
									{#if pil.ringkasan}
										<p class="mt-1.5 flex-1 text-xs leading-relaxed text-[#4f5b6d]">{pil.ringkasan}</p>
									{/if}
								</a>
							{/each}
						</div>

						{#if profil.lpd.judul || profil.lpd.ringkasan}
							<div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e4dbc9] bg-white px-4 py-3.5 text-xs sm:text-sm">
								<p class="max-w-3xl text-[#334155]">
									{#if profil.lpd.judul}
										<strong class="text-[#1a2332]">{teks.pilar_lpd_awalan ? `${teks.pilar_lpd_awalan} ` : ''}{profil.lpd.judul}:</strong>
									{/if}
									{profil.lpd.ringkasan}
								</p>
								{#if teks.pilar_lpd_tautan}
									<a
										href="/profil#lpd"
										class="shrink-0 font-bold text-[#7d4e21] underline underline-offset-4 hover:text-[#1a2332]"
									>
										{teks.pilar_lpd_tautan}
									</a>
								{/if}
							</div>
						{/if}
					</div>
				{/if}

				<!-- Banner Sambutan Koordinator Cabang Qiraati Sidoarjo -->
				{#if aktif.sambutan}
					<div
						data-reveal="up"
						data-spotlight
						class="relative overflow-hidden rounded-[26px] border border-[#e5bc91]/25 bg-gradient-to-br from-[#243145] via-[#1a2332] to-[#111824] p-6 text-[#f7f2ea] shadow-[0_24px_52px_-20px_rgba(10,15,24,0.45)] sm:p-9"
					>
						<div aria-hidden="true" class="pola-bintang-gelap pointer-events-none absolute inset-0 opacity-55"></div>
						<div class="border-beam">
							<span class="beam-atas"></span>
							<span class="beam-bawah"></span>
						</div>

						<div class="relative z-10 grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
							<div class="flex flex-col items-center lg:col-span-3">
								{#if fotoSambutan}
									<img
										src={fotoSambutan}
										alt={profil.sambutan_nama}
										loading="lazy"
										class="h-36 w-36 rounded-3xl border border-[#e5bc91]/30 object-cover sm:h-44 sm:w-44"
									/>
								{:else}
									<div class="grid h-28 w-28 place-items-center rounded-3xl border border-[#e5bc91]/28 bg-white/[0.06]">
										<img
											src={idt.logo_url || '/img/logo-sm.png'}
											alt="Lambang Qiraati"
											width="78"
											height="78"
											loading="lazy"
											class="h-20 w-20 object-contain"
										/>
									</div>
								{/if}
								{#if profil.sambutan_nama || profil.sambutan_jabatan}
									<div class="mt-3 text-center">
										{#if profil.sambutan_nama}
											<div class="font-serif-judul text-sm font-bold text-[#e5bc91]">{profil.sambutan_nama}</div>
										{/if}
										{#if profil.sambutan_jabatan}
											<div class="text-xs text-[#cdd4df]">{profil.sambutan_jabatan}</div>
										{/if}
									</div>
								{/if}
							</div>

							<div class="space-y-4 lg:col-span-9">
								{#if profil.sambutan_label || profil.sambutan_judul || profil.sambutan_sorotan}
									<div>
										{#if profil.sambutan_label}
											<div class="text-xs font-bold text-[#e5bc91]">{profil.sambutan_label}</div>
										{/if}
										{#if profil.sambutan_judul || profil.sambutan_sorotan}
											<h3 class="font-serif-judul mt-1 text-xl font-semibold text-white sm:text-2xl">
												{profil.sambutan_judul}
												{#if profil.sambutan_sorotan}
													<em class="font-medium italic text-[#e5bc91]">{profil.sambutan_sorotan}</em>
												{/if}
											</h3>
										{/if}
									</div>
								{/if}

								{#if profil.sambutan_isi}
									<blockquote class="m-0 rounded-2xl border border-[#e5bc91]/18 border-l-4 border-l-[#c58f5c] bg-white/[0.06] px-4 py-3.5 text-sm leading-relaxed text-[#edf1f7] sm:px-5">
										{profil.sambutan_isi}
									</blockquote>
								{/if}
							</div>
						</div>
					</div>
				{/if}
			</div>
		</section>
	{/if}

	<!-- ======================================================================
	     3. AGENDA & DOKUMENTASI CABANG BERTAB (GELAP MIDNIGHT QAHWA)
	     ====================================================================== -->
	{#if aktif.agenda_dokumentasi}
		<section
			aria-labelledby="judul-kabar-beranda"
			class="relative overflow-hidden border-y border-[#e5bc91]/18 bg-gradient-to-b from-[#1a2332] to-[#111824] py-14 text-[#f7f2ea] sm:py-20"
		>
			<LatarBintang varian="seksi" tampilWatermark={false} />

			<div class="relative z-10 mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8">
				<div data-reveal="up" class="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
					<div>
						{#if teks.kabar_label}
							<div class="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#e5bc91]">
								<span class="h-[2px] w-6 rounded-full bg-[#c58f5c]" aria-hidden="true"></span>
								<span>{teks.kabar_label}</span>
							</div>
						{/if}
						{#if teks.kabar_judul || teks.kabar_sorotan}
							<h2 id="judul-kabar-beranda" class="font-serif-judul mt-1.5 text-2xl font-semibold text-white sm:text-3xl lg:text-[2.2rem]">
								{teks.kabar_judul}
								{#if teks.kabar_sorotan}
									<em class="font-medium italic text-[#e5bc91]">{teks.kabar_sorotan}</em>
								{/if}
							</h2>
						{/if}
						{#if teks.kabar_subjudul}
							<p class="mt-1.5 max-w-xl text-sm text-[#cdd4df]">{teks.kabar_subjudul}</p>
						{/if}
					</div>

					<div class="flex flex-wrap items-center gap-3">
						<div
							role="tablist"
							aria-label="Pilih tab agenda atau dokumentasi"
							class="inline-flex gap-1 rounded-full border border-[#e5bc91]/24 bg-white/[0.06] p-1"
						>
							<button
								type="button"
								role="tab"
								aria-selected={tabKabar === 'agenda'}
								onclick={() => gantiTabKabar('agenda')}
								class="min-h-[40px] rounded-full px-4 text-xs sm:text-sm font-bold transition {tabKabar === 'agenda'
									? 'bg-[#c58f5c] text-[#161008]'
									: 'text-[#cdd4df] hover:text-white'}"
							>
								{teks.tab_agenda_label || 'Agenda'}
							</button>
							<button
								type="button"
								role="tab"
								aria-selected={tabKabar === 'dokumentasi'}
								onclick={() => gantiTabKabar('dokumentasi')}
								class="min-h-[40px] rounded-full px-4 text-xs sm:text-sm font-bold transition {tabKabar === 'dokumentasi'
									? 'bg-[#c58f5c] text-[#161008]'
									: 'text-[#cdd4df] hover:text-white'}"
							>
								{teks.tab_dokumentasi_label || 'Dokumentasi'}
							</button>
						</div>

						{#if tabKabar === 'agenda' ? teks.tautan_kalender_lengkap : teks.tautan_semua_album}
							<a
								href={tabKabar === 'agenda' ? '/kalender' : '/dokumentasi'}
								class="inline-flex min-h-[40px] items-center text-xs sm:text-sm font-bold text-[#e5bc91] underline underline-offset-4 transition hover:text-white"
							>
								{tabKabar === 'agenda' ? teks.tautan_kalender_lengkap : teks.tautan_semua_album}
							</a>
						{/if}
					</div>
				</div>

				<div bind:this={panggungKabarEl} aria-live="polite">
					{#if tabKabar === 'agenda'}
						<div role="group" aria-label="Filter kategori agenda" class="mb-4 flex flex-wrap items-center gap-2">
							{#each [['semua', 'Semua'], ['umum', 'Agenda Umum'], ['korcam', 'Agenda Korcam']] as [kode, label]}
								<button
									type="button"
									aria-pressed={saringAgendaBeranda === kode}
									onclick={() => (saringAgendaBeranda = kode as 'semua' | JenisAgenda)}
									class="min-h-[38px] rounded-full border px-3.5 text-xs font-bold transition {saringAgendaBeranda === kode
										? 'border-[#e5bc91] bg-[#e5bc91]/18 text-[#e5bc91]'
										: 'border-[#e5bc91]/20 bg-white/[0.04] text-[#cdd4df] hover:border-[#e5bc91]/45 hover:text-white'}"
								>
									{label}
								</button>
							{/each}
						</div>

						<div data-spotlight class="kaca-qahwa overflow-hidden rounded-3xl">
							{#if kegiatanTerdekat.length === 0}
								<div class="p-8 text-center text-sm text-[#cdd4df]">
									{situs.teksKosong('agenda', 'Belum ada agenda terdekat untuk pilihan filter ini.')}
								</div>
							{:else}
								{#each kegiatanTerdekat as item (item.id)}
									<div class="grid grid-cols-1 items-center gap-3.5 border-b border-[#e5bc91]/12 p-4 transition last:border-b-0 hover:bg-white/[0.04] sm:grid-cols-[64px_1fr_auto] sm:gap-5 sm:p-5">
										<div class="w-16 shrink-0 overflow-hidden rounded-2xl border border-[#e5bc91]/30 bg-[#0d131d]/75 text-center" aria-hidden="true">
											<div class="py-0.5 text-[11px] font-bold tracking-wider {item.jenis === 'korcam' ? 'bg-[#e5bc91] text-[#161008]' : 'bg-[#c58f5c] text-[#161008]'}">
												{pecahKotakTanggal(item.mulai).bulan}
											</div>
											<div class="font-serif-judul angka py-1.5 text-xl font-bold leading-none text-white">
												{pecahKotakTanggal(item.mulai).hari}
											</div>
										</div>

										<div class="min-w-0">
											<div class="mb-1 flex flex-wrap items-center gap-2">
												<span
													class="rounded-full border px-2.5 py-0.5 text-[11px] font-bold {item.jenis === 'korcam'
														? 'border-white/25 bg-white/10 text-[#f7f2ea]'
														: 'border-[#e5bc91]/35 bg-[#c58f5c]/18 text-[#e5bc91]'}"
												>
													{labelJenisAgenda(item.jenis, item.korcam)}
												</span>
											</div>
											<div class="text-base font-bold text-white">{item.judul}</div>
											<div class="angka mt-1 flex flex-wrap gap-x-3.5 gap-y-0.5 text-xs sm:text-sm text-[#cdd4df]">
												<span>{formatRentangTanggal(item.mulai, item.akhir)}</span>
												{#if item.jam}<span>Jam {item.jam}</span>{/if}
												{#if item.tempat}<span>{item.tempat}</span>{/if}
											</div>
											{#if item.akhir && item.akhir !== item.mulai}
												<div
													class="angka mt-2 grid max-w-[270px] grid-cols-[auto_1fr_auto] items-center gap-2 text-xs text-[#e5bc91]"
													aria-label="Berlangsung {hitungJumlahHari(item.mulai, item.akhir)} hari"
												>
													<span>{formatHariSingkat(item.mulai)}</span>
													<span class="rentang" data-anim-rentang="1" aria-hidden="true"></span>
													<span>{formatHariSingkat(item.akhir)}</span>
												</div>
											{/if}
										</div>

										<div>
											<button
												type="button"
												onclick={() => situs.bukaRincianAgenda(item)}
												class="btn btn-sm btn-kaca"
											>
												{teks.label_rincian || 'Rincian'}
											</button>
										</div>
									</div>
								{/each}
							{/if}
						</div>
					{:else if albumTerbaru.length === 0}
						<div class="kaca-qahwa rounded-3xl p-8 text-center">
							{#if situs.statusMuat.album === 'siap'}
								<h3 class="font-serif-judul text-lg text-white">Belum ada dokumentasi kegiatan</h3>
							{/if}
							<p class="mt-1 text-sm text-[#cdd4df]">
								{situs.teksKosong('album', 'Album foto kegiatan akan tampil di sini setelah diterbitkan Amanah Cabang.')}
							</p>
						</div>
					{:else}
						<div class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
							{#each albumTerbaru as alb (alb.slug)}
								<a
									href="/dokumentasi/{alb.slug}"
									data-spotlight
									class="kaca-qahwa group flex flex-col overflow-hidden rounded-[22px] text-[#f7f2ea] no-underline hover:-translate-y-1"
								>
									{#if sampulAlbum(alb)}
										<div class="aspect-[16/10] overflow-hidden bg-[#111824]">
											<img
												src={sampulAlbum(alb)}
												alt={alb.judul}
												loading="lazy"
												class="h-full w-full object-cover transition duration-300 group-hover:scale-105"
											/>
										</div>
									{:else}
										<div class="flex aspect-[16/10] flex-col items-center justify-center p-4 text-center {warnaContohMap[alb.warnaSampul] ?? warnaContohMap.tembaga}">
											<strong class="text-sm font-bold">{labelJumlahFoto(alb)}</strong>
										</div>
									{/if}
									<div class="flex flex-1 flex-col p-5">
										<div class="flex flex-wrap items-center gap-2 text-xs text-[#cdd4df]">
											<span class="font-bold text-[#e5bc91]">{alb.kategori}</span>
											<span class="angka">{formatRentangTanggal(alb.tanggalMulai, alb.tanggalAkhir)}</span>
										</div>
										<h3 class="font-serif-judul mt-2 text-lg font-semibold leading-snug text-white group-hover:text-[#e5bc91] transition-colors">
											{alb.judul}
										</h3>
										<p class="mt-1.5 line-clamp-2 text-sm text-[#cdd4df]">{alb.ringkasan}</p>
									</div>
								</a>
							{/each}
						</div>
					{/if}
				</div>
			</div>
		</section>
	{/if}

	<!-- ======================================================================
	     4. ARTIKEL & PANDUAN + FAQ KHUSUS GURU (PUTIH BERSIH)
	     ====================================================================== -->
	{#if aktif.artikel || aktif.faq}
		<section class="bg-white py-14 sm:py-20">
			<div class="mx-auto max-w-[1180px] space-y-16 px-4 sm:px-6 lg:px-8">
				{#if aktif.artikel}
					<div>
						<div data-reveal="up" class="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
							<div>
								{#if teks.artikel_label}
									<div class="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#7d4e21]">
										<span class="h-[2px] w-6 rounded-full bg-[#c58f5c]" aria-hidden="true"></span>
										<span>{teks.artikel_label}</span>
									</div>
								{/if}
								{#if teks.artikel_judul || teks.artikel_sorotan}
									<h2 class="font-serif-judul mt-1.5 text-2xl font-semibold text-[#1a2332] sm:text-3xl lg:text-[2.2rem]">
										{teks.artikel_judul}
										{#if teks.artikel_sorotan}
											<em class="font-medium italic text-[#7d4e21]">{teks.artikel_sorotan}</em>
										{/if}
									</h2>
								{/if}
								{#if teks.artikel_subjudul}
									<p class="mt-1.5 max-w-xl text-sm text-[#4f5b6d]">{teks.artikel_subjudul}</p>
								{/if}
							</div>
							{#if teks.tautan_semua_artikel}
								<a
									href="/artikel"
									class="inline-flex min-h-[40px] items-center text-xs sm:text-sm font-bold text-[#7d4e21] underline underline-offset-4 transition hover:text-[#1a2332]"
								>
									{teks.tautan_semua_artikel}
								</a>
							{/if}
						</div>

						{#if artikelTerbit.length === 0}
							<div class="rounded-2xl border border-dashed border-[#b9ae9c] bg-[#f7f2ea] p-8 text-center">
								{#if situs.statusMuat.artikel === 'siap'}
									<h3 class="font-serif-judul text-lg font-semibold text-[#1a2332]">Belum ada artikel yang diterbitkan</h3>
								{/if}
								<p class="mt-1 text-sm text-[#4f5b6d]">
									{situs.teksKosong('artikel', 'Panduan praktis akan tampil di sini setelah Amanah Cabang menerbitkannya.')}
								</p>
							</div>
						{:else}
							<div class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
								{#each artikelTerbit as art (art.slug)}
									<a
										href="/artikel/{art.slug}"
										data-reveal="up"
										data-spotlight="terang"
										class="kartu-terang group flex flex-col overflow-hidden rounded-[22px] text-[#1a2332] no-underline hover:-translate-y-1"
									>
										{#if art.gambarUrl}
											<div class="aspect-[16/10] overflow-hidden bg-[#efe6d8]">
												<img
													src={art.gambarUrl}
													alt={art.judul}
													loading="lazy"
													class="h-full w-full object-cover transition duration-300 group-hover:scale-105"
												/>
											</div>
										{/if}
										<div class="flex flex-1 flex-col p-5">
											<div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4f5b6d]">
												<span class="font-bold text-[#7d4e21]">{art.kategori}</span>
												{#if art.unggulan}
													<span class="font-bold text-[#7d4e21]">★ Unggulan</span>
												{/if}
												<span class="angka">{formatTanggalSingkat(art.tanggal)}</span>
												<span>{art.waktuBaca}</span>
											</div>
											<h3 class="font-serif-judul mt-2.5 text-lg font-semibold leading-snug text-[#1a2332] transition-colors group-hover:text-[#7d4e21]">
												{art.judul}
											</h3>
											<p class="mt-2 flex-1 text-sm leading-relaxed text-[#4f5b6d]">
												{art.ringkasan}
											</p>
											{#if teks.label_kartu_artikel || teks.label_baca_artikel}
												<div class="mt-4 flex items-center justify-between border-t border-[#e4dbc9] pt-3 text-xs">
													<span class="text-[#4f5b6d]">{teks.label_kartu_artikel}</span>
													<span class="font-bold text-[#7d4e21]">{teks.label_baca_artikel}</span>
												</div>
											{/if}
										</div>
									</a>
								{/each}
							</div>
						{/if}
					</div>
				{/if}

				{#if aktif.faq && p.faq.length > 0}
					<div data-reveal="up" class="mx-auto max-w-3xl">
						<div class="mb-6 text-center">
							{#if teks.faq_label}
								<div class="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#7d4e21]">
									<span class="h-[2px] w-6 rounded-full bg-[#c58f5c]" aria-hidden="true"></span>
									<span>{teks.faq_label}</span>
								</div>
							{/if}
							{#if teks.faq_judul || teks.faq_sorotan}
								<h2 class="font-serif-judul mt-1.5 text-2xl font-semibold text-[#1a2332] sm:text-3xl">
									{teks.faq_judul}
									{#if teks.faq_sorotan}
										<em class="font-medium italic text-[#7d4e21]">{teks.faq_sorotan}</em>
									{/if}
								</h2>
							{/if}
						</div>

						<div class="space-y-3">
							{#each p.faq as item}
								<details class="kartu-terang group rounded-2xl p-4 sm:p-5">
									<summary class="flex min-h-[40px] list-none items-center justify-between gap-4 text-sm sm:text-[15px] font-bold text-[#1a2332] [&::-webkit-details-marker]:hidden">
										<span>{item.tanya}</span>
										<span
											aria-hidden="true"
											class="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#1a2332] text-sm font-bold text-[#f7f2ea] transition group-open:rotate-45 group-open:bg-[#c58f5c] group-open:text-[#161008]"
										>
											+
										</span>
									</summary>
									<p class="mt-3.5 border-t border-[#e4dbc9] pt-3.5 text-sm leading-relaxed text-[#4f5b6d]">
										{item.jawab}
									</p>
								</details>
							{/each}
						</div>
					</div>
				{/if}
			</div>
		</section>
	{/if}

	<!-- ======================================================================
	     5. AJAKAN BUKA & PASANG APLIKASI GURU (BEBAS BAHASA DEV)
	     ====================================================================== -->
	{#if aktif.ajakan_aplikasi}
		<section aria-label="Pasang aplikasi guru Qiraati Sidoarjo" class="relative overflow-hidden bg-[#f7f2ea] py-14 sm:py-20">
			<div aria-hidden="true" class="pola-bintang-terang pointer-events-none absolute inset-0 opacity-65"></div>

			<div class="relative z-10 mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8">
				<div
					data-reveal="up"
					data-spotlight
					class="relative overflow-hidden rounded-[26px] border border-[#e5bc91]/26 bg-gradient-to-br from-[#243145] via-[#1a2332] to-[#111824] p-6 text-[#f7f2ea] shadow-[0_24px_52px_-20px_rgba(10,15,24,0.48)] sm:p-10"
				>
					<LatarBintang varian="seksi" tampilWatermark={true} />
					<div class="border-beam">
						<span class="beam-atas"></span>
						<span class="beam-bawah"></span>
					</div>

					<div class="relative z-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
						<div class="lg:col-span-7">
							{#if appInfo.label}
								<div class="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#e5bc91]">
									<span class="h-[2px] w-6 rounded-full bg-[#c58f5c]" aria-hidden="true"></span>
									<span>{appInfo.label}</span>
								</div>
							{/if}
							{#if appInfo.judul || appInfo.judul_sorotan}
								<h2 class="font-serif-judul mt-2 text-2xl leading-tight font-semibold text-white sm:text-3xl lg:text-[2.25rem]">
									{appInfo.judul}
									{#if appInfo.judul_sorotan}
										<em class="font-medium italic text-[#e5bc91]">{appInfo.judul_sorotan}</em>
									{/if}
								</h2>
							{/if}
							{#if appInfo.deskripsi}
								<p class="mt-3 max-w-xl text-sm leading-relaxed text-[#cdd4df] sm:text-[15px]">
									{appInfo.deskripsi}
								</p>
							{/if}

							{#if appInfo.manfaat.some((m) => m.trim())}
								<ul class="m-0 my-5 list-none space-y-2.5 p-0 text-sm text-[#edf1f7]">
									{#each appInfo.manfaat.filter((m) => m.trim()) as m}
										<li class="grid grid-cols-[20px_1fr] items-start gap-2.5">
											<svg class="mt-1 h-4 w-4 text-[#e5bc91]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
												<polyline points="20 6 9 17 4 12" />
											</svg>
											<span>{m}</span>
										</li>
									{/each}
								</ul>
							{/if}

							<div class="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
								<button type="button" onclick={() => situs.bukaModalAplikasi()} class="btn btn-lg btn-tembaga w-full justify-center sm:w-auto">
									<svg class="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
										<path d="M12 3v12" />
										<polyline points="7 10 12 15 17 10" />
										<path d="M5 20h14" />
									</svg>
									<span>{idt.label_buka_aplikasi || 'Buka Aplikasi'}</span>
								</button>

								{#if urlPlayStore}
									<a href={urlPlayStore} target="_blank" rel="noopener noreferrer" class="btn btn-lg btn-kaca w-full justify-center sm:w-auto">
										Unduh di Play Store
									</a>
								{:else if appInfo.status_playstore}
									<span class="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-[#e5bc91]/28 bg-white/[0.04] px-4 text-xs sm:w-auto sm:text-sm font-semibold text-[#cdd4df]">
										<svg class="h-4 w-4 text-[#e5bc91]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true">
											<polygon points="5 3 19 12 5 21 5 3" />
										</svg>
										<span>{appInfo.status_playstore}</span>
									</span>
								{/if}
							</div>
						</div>

						<!-- Panduan Pasang Android & iPhone -->
						{#if appInfo.langkah_android.some((l) => l.trim()) || appInfo.langkah_iphone.some((l) => l.trim()) || appInfo.catatan_bawah}
							<div class="rounded-2xl border border-[#e5bc91]/18 bg-white/[0.06] p-4 sm:p-5 lg:col-span-5">
								{#if appInfo.langkah_android.some((l) => l.trim()) || appInfo.langkah_iphone.some((l) => l.trim())}
									<div role="tablist" aria-label="Pilih jenis ponsel" class="mb-4 grid grid-cols-2 gap-1 rounded-full bg-[#0d131d]/65 p-1">
										<button
											type="button"
											role="tab"
											aria-selected={tabPonsel === 'android'}
											onclick={() => gantiTabPonsel('android')}
											class="min-h-[40px] rounded-full text-xs sm:text-sm font-bold transition {tabPonsel === 'android'
												? 'bg-[#c58f5c] text-[#161008]'
												: 'text-[#cdd4df] hover:text-white'}"
										>
											Android (Chrome)
										</button>
										<button
											type="button"
											role="tab"
											aria-selected={tabPonsel === 'iphone'}
											onclick={() => gantiTabPonsel('iphone')}
											class="min-h-[40px] rounded-full text-xs sm:text-sm font-bold transition {tabPonsel === 'iphone'
												? 'bg-[#c58f5c] text-[#161008]'
												: 'text-[#cdd4df] hover:text-white'}"
										>
											iPhone (Safari)
										</button>
									</div>

									<div bind:this={panelPasangEl}>
										<ol class="m-0 list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-[#edf1f7]">
											{#each (tabPonsel === 'android' ? appInfo.langkah_android : appInfo.langkah_iphone).filter((l) => l.trim()) as l}
												<li>{l}</li>
											{/each}
										</ol>
									</div>
								{/if}

								{#if appInfo.catatan_bawah}
									<p class="mt-4 border-t border-[#e5bc91]/16 pt-3 text-xs leading-relaxed text-[#cdd4df]">
										{appInfo.catatan_bawah}
									</p>
								{/if}
							</div>
						{/if}
					</div>
				</div>
			</div>
		</section>
	{/if}
</div>
