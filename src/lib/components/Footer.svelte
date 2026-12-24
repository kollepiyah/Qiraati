<script lang="ts">
	import { situs } from '#lib/stores/situs.svelte';
	import { buatLinkWa, urlAman } from '#lib/utils/keamanan';
	import { formatAngkaId } from '#lib/utils/kunjungan';

	const idt = $derived(situs.pengaturan.identitas);
	const profil = $derived(situs.pengaturan.profil);
	const teks = $derived(situs.pengaturan.teks_bagian);
	const aktif = $derived(situs.pengaturan.bagian_aktif);
	const navAktif = $derived(situs.pengaturan.navigasi.filter((m) => m.aktif));
	const tahunKini = new Date().getFullYear();

	const urlMaps = $derived(urlAman(idt.maps_link));
	const emailHref = $derived(urlAman(idt.email ? `mailto:${idt.email}` : '', { izinkanKontak: true }));
	const linkWa = $derived(
		buatLinkWa(idt.whatsapp, `Assalamu'alaikum, saya ingin bertanya informasi mengenai ${idt.nama_situs}.`)
	);
	const urlIg = $derived(
		idt.instagram
			? idt.instagram.startsWith('http')
				? urlAman(idt.instagram)
				: `https://instagram.com/${idt.instagram.replace(/^@/, '')}`
			: ''
	);
	const urlYt = $derived(
		idt.youtube
			? idt.youtube.startsWith('http')
				? urlAman(idt.youtube)
				: `https://youtube.com/${idt.youtube.startsWith('@') ? idt.youtube : '@' + idt.youtube}`
			: ''
	);
	const urlTt = $derived(
		idt.tiktok
			? idt.tiktok.startsWith('http')
				? urlAman(idt.tiktok)
				: `https://tiktok.com/@${idt.tiktok.replace(/^@/, '')}`
			: ''
	);
</script>

<!-- Footer menyamai struktur almanshur.id dalam palet Qahwa Midnight + Tembaga -->
<footer class="relative mt-auto overflow-hidden border-t border-[#e5bc91]/18 bg-[#0e141f] text-[#cdd4df]">
	<div aria-hidden="true" class="pola-bintang-gelap pointer-events-none absolute inset-0 opacity-35"></div>

	<div class="relative mx-auto grid max-w-[1180px] grid-cols-2 gap-x-6 gap-y-9 px-4 py-12 text-xs sm:px-6 sm:py-14 lg:grid-cols-12 lg:px-8">
		<!-- Kolom 1: Logo + Profil Singkat + Kanal Resmi + Google Maps -->
		<div class="col-span-2 space-y-4 lg:col-span-4">
			<div class="flex items-center gap-3">
				<img
					src={idt.logo_url || '/img/logo-sm.png'}
					alt="Logo {idt.nama_situs}"
					width="44"
					height="44"
					loading="lazy"
					class="h-11 w-11 shrink-0 object-contain"
				/>
				<div>
					{#if idt.nama_navbar || idt.cabang}
						<div class="font-serif-judul text-base font-bold text-white">{idt.nama_navbar} {idt.cabang}</div>
					{/if}
					{#if idt.domain}
						<div class="text-[11px] font-bold text-[#e5bc91]">{idt.domain}</div>
					{/if}
				</div>
			</div>

			{#if idt.tagline}
				<p class="max-w-sm text-[13px] leading-relaxed text-[#cdd4df]/85">
					{idt.tagline}
				</p>
			{/if}

			{#if urlIg || urlYt || urlTt}
				<div class="flex flex-wrap items-center gap-2 pt-0.5">
					{#if urlIg}
						<a
							href={urlIg}
							target="_blank"
							rel="noopener noreferrer"
							class="inline-flex min-h-[38px] items-center rounded-xl border border-[#e5bc91]/25 bg-white/[0.06] px-3 text-xs font-semibold text-white no-underline transition hover:border-[#e5bc91] hover:text-[#e5bc91]"
						>
							Instagram
						</a>
					{/if}
					{#if urlYt}
						<a
							href={urlYt}
							target="_blank"
							rel="noopener noreferrer"
							class="inline-flex min-h-[38px] items-center rounded-xl border border-[#e5bc91]/25 bg-white/[0.06] px-3 text-xs font-semibold text-white no-underline transition hover:border-[#e5bc91] hover:text-[#e5bc91]"
						>
							YouTube
						</a>
					{/if}
					{#if urlTt}
						<a
							href={urlTt}
							target="_blank"
							rel="noopener noreferrer"
							class="inline-flex min-h-[38px] items-center rounded-xl border border-[#e5bc91]/25 bg-white/[0.06] px-3 text-xs font-semibold text-white no-underline transition hover:border-[#e5bc91] hover:text-[#e5bc91]"
						>
							TikTok
						</a>
					{/if}
				</div>
			{/if}

			<div class="flex flex-wrap items-center gap-2.5 pt-1">
				<button
					type="button"
					onclick={() => situs.bukaModalAplikasi()}
					class="btn btn-sm btn-tembaga btn-kotak"
				>
					{idt.label_buka_aplikasi || 'Buka Aplikasi'}
				</button>

				{#if urlMaps}
					<a
						href={urlMaps}
						target="_blank"
						rel="noopener noreferrer"
						class="btn btn-sm btn-kaca btn-kotak"
					>
						<svg class="h-4 w-4 text-[#e5bc91]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
							<path stroke-linecap="round" stroke-linejoin="round" d="M12 21s-6-5.686-6-10a6 6 0 1 1 12 0c0 4.314-6 10-6 10Z" />
							<circle cx="12" cy="11" r="2.5" />
						</svg>
						{teks.footer_tombol_maps}
					</a>
				{/if}
			</div>
		</div>

		<!-- Kolom 2: Layanan & Kegiatan Cabang -->
		{#if profil.layanan.length > 0 || teks.footer_tautan_jadwal}
			<div class="col-span-1 space-y-3 lg:col-span-3">
				{#if teks.footer_kolom_layanan}
					<div class="w-fit border-b border-[#e5bc91]/28 pb-1.5 text-[11px] font-bold tracking-wider text-[#e5bc91] uppercase">
						{teks.footer_kolom_layanan}
					</div>
				{/if}
				<ul class="m-0 list-none space-y-2 p-0 text-[13px]">
					{#each profil.layanan as lay (lay.nomor)}
						<li>
							<a href="/profil" class="inline-flex items-center gap-1.5 text-[#cdd4df] no-underline transition hover:text-white">
								<span class="text-[#e5bc91]" aria-hidden="true">›</span>
								<span>{lay.judul}</span>
							</a>
						</li>
					{/each}
					{#if teks.footer_tautan_jadwal}
						<li>
							<a href="/kalender" class="inline-flex items-center gap-1.5 font-semibold text-[#e5bc91] no-underline transition hover:text-white">
								<span>{teks.footer_tautan_jadwal}</span>
							</a>
						</li>
					{/if}
				</ul>
			</div>
		{/if}

		<!-- Kolom 3: Tautan Cepat -->
		<div class="col-span-1 space-y-3 lg:col-span-2">
			{#if teks.footer_kolom_tautan}
				<div class="w-fit border-b border-[#e5bc91]/28 pb-1.5 text-[11px] font-bold tracking-wider text-[#e5bc91] uppercase">
					{teks.footer_kolom_tautan}
				</div>
			{/if}
			<ul class="m-0 list-none space-y-2 p-0 text-[13px]">
				{#each navAktif as item (item.id)}
					<li>
						<a href={item.href} class="inline-flex items-center gap-1.5 text-[#cdd4df] no-underline transition hover:text-white">
							<span class="text-[#e5bc91]" aria-hidden="true">›</span> {item.label}
						</a>
					</li>
				{/each}
				<li>
					<a href="/kebijakan-privasi" class="inline-flex items-center gap-1.5 text-[#cdd4df] no-underline transition hover:text-white">
						<span class="text-[#e5bc91]" aria-hidden="true">›</span> Kebijakan Privasi
					</a>
				</li>
				<li>
					<a href="/admin" class="inline-flex items-center gap-1.5 text-[#cdd4df] no-underline transition hover:text-white">
						<span class="text-[#e5bc91]" aria-hidden="true">›</span> Masuk Amanah
					</a>
				</li>
			</ul>
		</div>

		<!-- Kolom 4: Kontak Resmi -->
		<div class="col-span-2 space-y-3 lg:col-span-3">
			{#if teks.footer_kolom_kontak}
				<div class="w-fit border-b border-[#e5bc91]/28 pb-1.5 text-[11px] font-bold tracking-wider text-[#e5bc91] uppercase">
					{teks.footer_kolom_kontak}
				</div>
			{/if}
			<div class="space-y-2.5 text-[13px] text-[#cdd4df]/90">
				{#if idt.alamat}
					<div class="flex items-start gap-2.5">
						<svg class="mt-0.5 h-4 w-4 shrink-0 text-[#e5bc91]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
							<path stroke-linecap="round" stroke-linejoin="round" d="M12 21s-6-5.686-6-10a6 6 0 1 1 12 0c0 4.314-6 10-6 10Z" />
							<circle cx="12" cy="11" r="2.5" />
						</svg>
						<span class="leading-relaxed">{idt.alamat}</span>
					</div>
				{/if}

				{#if idt.telepon}
					<div class="flex items-center gap-2.5">
						<svg class="h-4 w-4 shrink-0 text-[#e5bc91]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
							<path stroke-linecap="round" stroke-linejoin="round" d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92Z" />
						</svg>
						<span class="angka font-semibold text-white">{idt.telepon}</span>
					</div>
				{/if}

				{#if idt.email}
					<div class="flex items-center gap-2.5">
						<svg class="h-4 w-4 shrink-0 text-[#e5bc91]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
							<rect width="20" height="16" x="2" y="4" rx="2" />
							<path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
						</svg>
						{#if emailHref}
							<a href={emailHref} class="break-all font-semibold text-white no-underline hover:text-[#e5bc91]">
								{idt.email}
							</a>
						{:else}
							<span class="break-all font-semibold text-white">{idt.email}</span>
						{/if}
					</div>
				{/if}

				{#if linkWa}
					<div class="flex items-center gap-2.5">
						<svg class="h-4 w-4 shrink-0 text-[#e5bc91]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
							<path d="M12.04 2a9.95 9.95 0 0 0-8.48 15.17L2 22l4.97-1.52A9.96 9.96 0 1 0 12.04 2Zm5.8 14.07c-.24.68-1.42 1.3-1.97 1.38-.5.08-1.15.11-1.85-.11-.43-.14-.98-.32-1.69-.63-2.98-1.28-4.92-4.3-5.07-4.5-.15-.2-1.21-1.61-1.21-3.07 0-1.46.76-2.18 1.03-2.48.27-.3.59-.37.79-.37h.57c.18 0 .43-.07.67.51.25.6.84 2.06.92 2.21.07.15.12.33.02.53-.1.2-.15.32-.3.5-.15.17-.31.39-.45.52-.15.15-.3.31-.13.61.18.3.78 1.29 1.67 2.08 1.15 1.02 2.11 1.34 2.41 1.49.3.15.47.12.65-.08.18-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.27.1 1.72.81 2.02.96.3.15.5.22.57.34.08.12.08.7-.16 1.38Z" />
						</svg>
						<a href={linkWa} target="_blank" rel="noopener noreferrer" class="angka font-bold text-[#e5bc91] no-underline hover:underline">
							+{idt.whatsapp.replace(/\D/g, '')}
						</a>
					</div>
				{/if}

				{#if idt.jam_layanan}
					<div class="pt-1 text-xs text-[#cdd4df]/75">
						Layanan: {idt.jam_layanan}
					</div>
				{/if}
			</div>
		</div>
	</div>

	<!-- Baris bawah: Hak cipta, Kebijakan Privasi, Lencana Pengunjung, dan Logo Transparan Bakafrawi Project -->
	<div class="relative border-t border-white/10">
		<div class="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-[#cdd4df]/75 sm:px-6 lg:px-8">
			<div class="flex flex-wrap items-center gap-3">
				<span>© {tahunKini} {idt.nama_situs}.</span>
				<a href="/kebijakan-privasi" class="text-[#cdd4df]/85 underline underline-offset-2 transition hover:text-white">
					Kebijakan Privasi
				</a>
				{#if aktif.lencana_pengunjung && situs.statPengunjung.total > 0}
					<span
						id="lencanaPengunjungFooter"
						class="inline-flex items-center gap-1.5 rounded-full border border-[#e5bc91]/28 bg-white/[0.06] px-3 py-1 text-[11px] font-semibold angka text-[#f7f2ea]"
						title="Hari ini: {formatAngkaId(situs.statPengunjung.hariIni)} · Total: {formatAngkaId(situs.statPengunjung.total)}"
					>
						<svg class="h-3.5 w-3.5 text-[#e5bc91]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<line x1="18" y1="20" x2="18" y2="10" />
							<line x1="12" y1="20" x2="12" y2="4" />
							<line x1="6" y1="20" x2="6" y2="14" />
						</svg>
						<span>{formatAngkaId(situs.statPengunjung.total)} pengunjung</span>
					</span>
				{/if}
			</div>

			<a
				href="https://bakafrawi.com"
				target="_blank"
				rel="noopener noreferrer"
				aria-label="{teks.footer_kredit_label ? `${teks.footer_kredit_label} ` : ''}Bakafrawi Project"
				class="inline-flex items-center gap-2 text-[#cdd4df]/80 no-underline opacity-90 transition hover:opacity-100"
			>
				{#if teks.footer_kredit_label}
					<span>{teks.footer_kredit_label}</span>
				{/if}
				<img
					src="/img/bakafrawi-logo-sm.png"
					alt="Bakafrawi Project"
					width="96"
					height="36"
					loading="lazy"
					class="h-6 sm:h-7 w-auto object-contain brightness-125"
				/>
			</a>
		</div>
	</div>
</footer>
