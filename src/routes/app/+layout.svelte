<script lang="ts">
	// Shell khusus aplikasi /app i-Qiraati (tema Qahwa Gelap/Terang) dengan 5 tab utama:
	// Beranda, Al-Qur'an, Artikel, Kalender, dan Pengaturan.
	// Navigasi disembunyikan otomatis saat berada di layar penuh (mushaf, tafsir, sholat, baca artikel).
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import { situs } from '#lib/stores/situs.svelte';
	import { appGuru } from '#lib/stores/appGuru.svelte';

	let { children } = $props();

	let sedangTerhubung = $state(true);

	const pathKini = $derived(page.url.pathname);
	const idt = $derived(situs.pengaturan.identitas);
	const modePenuh = $derived(
		/^\/app\/quran\/\d+\/?$/.test(pathKini) ||
			pathKini === '/app/tafsir' ||
			pathKini.startsWith('/app/tafsir/') ||
			pathKini === '/app/sholat' ||
			pathKini.startsWith('/app/sholat/') ||
			/^\/app\/artikel\/[^/]+\/?$/.test(pathKini)
	);

	const warnaStatusBar = $derived.by(() => {
		if (appGuru.temaAktual === 'gelap') {
			return pathKini === '/app' || pathKini === '/app/' ? '#6e4420' : '#131a26';
		}
		return pathKini === '/app' || pathKini === '/app/' ? '#1a2332' : '#f7f2ea';
	});

	const menuApp = [
		{ id: 'beranda', label: 'Beranda', href: '/app' },
		{ id: 'quran', label: "Al-Qur'an", href: '/app/quran' },
		{ id: 'artikel', label: 'Artikel', href: '/app/artikel' },
		{ id: 'kalender', label: 'Kalender', href: '/app/kalender' },
		{ id: 'pengaturan', label: 'Pengaturan', href: '/app/pengaturan' }
	] as const;

	function tabAktif(href: string): boolean {
		if (href === '/app') return pathKini === '/app' || pathKini === '/app/';
		return pathKini === href || pathKini.startsWith(`${href}/`);
	}

	$effect(() => {
		if (!browser) return;
		const lepasApp = appGuru.pasang();
		sedangTerhubung = navigator.onLine;
		const saatOnline = () => (sedangTerhubung = true);
		const saatOffline = () => (sedangTerhubung = false);
		window.addEventListener('online', saatOnline);
		window.addEventListener('offline', saatOffline);
		return () => {
			lepasApp();
			window.removeEventListener('online', saatOnline);
			window.removeEventListener('offline', saatOffline);
		};
	});

	$effect(() => {
		if (!browser) return;
		const meta = document.querySelector('meta[name="theme-color"]');
		if (meta) meta.setAttribute('content', warnaStatusBar);
	});
</script>

<div
	data-app-guru-shell="true"
	data-app-tema={appGuru.temaAktual}
	class="min-h-dvh {modePenuh ? '' : 'lg:flex'}"
	style="background-color: var(--app-bg); color: var(--app-ink);"
>
	{#if !modePenuh}
		<!-- Bilah samping desktop Qahwa Midnight -->
		<aside
			aria-label="Menu aplikasi i-Qiraati"
			class="hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-[#e5bc91]/20 lg:bg-[#1a2332] lg:text-[#f7f2ea]"
		>
			<div class="flex items-center gap-3 border-b border-[#e5bc91]/18 px-5 py-5">
				<img
					src={idt.logo_url || '/img/logo-sm.png'}
					alt="Logo Qiraati Cabang Sidoarjo"
					width="40"
					height="40"
					class="h-10 w-10 shrink-0 object-contain"
				/>
				<div class="min-w-0">
					<p class="font-serif-judul truncate text-base font-bold text-white">
						{idt.nama_navbar || 'i-Qiraati'}
					</p>
					<p class="truncate text-xs font-medium text-[#e5bc91]">
						{idt.cabang}
					</p>
				</div>
			</div>

			<nav aria-label="Navigasi utama i-Qiraati" class="flex-1 space-y-1.5 px-3 py-4">
				{#each menuApp as item (item.id)}
					<a
						href={item.href}
						aria-current={tabAktif(item.href) ? 'page' : undefined}
						class="flex min-h-[46px] items-center gap-3 rounded-xl px-3.5 text-sm font-semibold no-underline transition {tabAktif(
							item.href
						)
							? 'bg-[#c58f5c] font-bold text-[#171008] shadow-sm'
							: 'text-[#cdd4df] hover:bg-white/8 hover:text-white'}"
					>
						{#if item.id === 'beranda'}
							<svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<path d="M3 10.5L12 3l9 7.5" />
								<path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
							</svg>
						{:else if item.id === 'quran'}
							<svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H10a2 2 0 0 1 2 2v16a1.5 1.5 0 0 0-1.5-1.5H4.5A2.5 2.5 0 0 1 2 17V5.5Z" />
								<path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H14a2 2 0 0 0-2 2v16a1.5 1.5 0 0 1 1.5-1.5h6A2.5 2.5 0 0 0 22 17V5.5Z" />
							</svg>
						{:else if item.id === 'artikel'}
							<svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<path d="M4 5a2 2 0 0 1 2-2h10l4 4v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5Z" />
								<path d="M8 10h8M8 14h8M8 18h5" />
							</svg>
						{:else if item.id === 'kalender'}
							<svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<rect x="3" y="4" width="18" height="18" rx="2" />
								<line x1="16" y1="2" x2="16" y2="6" />
								<line x1="8" y1="2" x2="8" y2="6" />
								<line x1="3" y1="10" x2="21" y2="10" />
							</svg>
						{:else}
							<svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<circle cx="12" cy="12" r="3" />
								<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
							</svg>
						{/if}
						<span>{item.label}</span>
					</a>
				{/each}
			</nav>

			<div class="space-y-2 border-t border-[#e5bc91]/18 px-4 py-4">
				{#if !sedangTerhubung}
					<p class="rounded-xl border border-[#e5bc91]/30 bg-white/8 px-3 py-2 text-xs text-[#e5bc91]">
						Sedang tanpa internet
					</p>
				{/if}
				<a
					href="/"
					class="flex min-h-[44px] items-center justify-between rounded-xl border border-[#e5bc91]/20 px-3.5 text-xs font-semibold text-[#cdd4df] no-underline transition hover:border-[#e5bc91]/45 hover:bg-white/6 hover:text-white"
				>
					<span>Situs Informasi Cabang</span>
					<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M7 17L17 7" />
						<path d="M7 7h10v10" />
					</svg>
				</a>
			</div>
		</aside>
	{/if}

	<!-- Area isi utama -->
	<div class="flex min-h-dvh min-w-0 flex-1 flex-col">
		{#if !modePenuh && !sedangTerhubung}
			<div
				role="status"
				class="px-4 py-2 text-center text-xs font-semibold"
				style="background-color: var(--app-accent-soft); color: var(--app-accent-teks); border-bottom: 1px solid var(--app-accent-border);"
			>
				Sedang tanpa internet. Mushaf dan jadwal yang tersimpan di ponsel tetap bisa dibuka.
			</div>
		{/if}

		<div class="flex-1 {modePenuh ? '' : 'pb-[78px] lg:pb-10'}">
			{@render children()}
		</div>
	</div>

	{#if !modePenuh}
		<!-- Navigasi bawah 5 tab khusus ponsel & tablet -->
		<nav
			aria-label="Navigasi bawah i-Qiraati"
			class="fixed inset-x-0 bottom-0 z-40 backdrop-blur-md lg:hidden"
			style="background-color: var(--app-nav-bg); border-top: 1px solid var(--app-nav-border); padding-bottom: env(safe-area-inset-bottom, 0px);"
		>
			<div class="mx-auto grid h-[64px] max-w-lg grid-cols-5">
				{#each menuApp as item (item.id)}
					<a
						href={item.href}
						aria-current={tabAktif(item.href) ? 'page' : undefined}
						class="relative flex min-h-[44px] flex-col items-center justify-center gap-1 px-1 text-[11px] no-underline transition-colors {tabAktif(
							item.href
						)
							? 'font-bold'
							: 'font-semibold'}"
						style="color: {tabAktif(item.href) ? 'var(--app-nav-aktif)' : 'var(--app-nav-diam)'};"
					>
						{#if tabAktif(item.href)}
							<span
								aria-hidden="true"
								class="absolute top-0 h-[2.5px] w-7 rounded-b-full"
								style="background-color: var(--app-accent);"
							></span>
						{/if}

						{#if item.id === 'beranda'}
							<svg class="h-[21px] w-[21px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<path d="M3 10.5L12 3l9 7.5" />
								<path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
							</svg>
						{:else if item.id === 'quran'}
							<svg class="h-[21px] w-[21px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H10a2 2 0 0 1 2 2v16a1.5 1.5 0 0 0-1.5-1.5H4.5A2.5 2.5 0 0 1 2 17V5.5Z" />
								<path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H14a2 2 0 0 0-2 2v16a1.5 1.5 0 0 1 1.5-1.5h6A2.5 2.5 0 0 0 22 17V5.5Z" />
							</svg>
						{:else if item.id === 'artikel'}
							<svg class="h-[21px] w-[21px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<path d="M4 5a2 2 0 0 1 2-2h10l4 4v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5Z" />
								<path d="M8 10h8M8 14h8M8 18h5" />
							</svg>
						{:else if item.id === 'kalender'}
							<svg class="h-[21px] w-[21px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<rect x="3" y="4" width="18" height="18" rx="2" />
								<line x1="16" y1="2" x2="16" y2="6" />
								<line x1="8" y1="2" x2="8" y2="6" />
								<line x1="3" y1="10" x2="21" y2="10" />
							</svg>
						{:else}
							<svg class="h-[21px] w-[21px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<circle cx="12" cy="12" r="3" />
								<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
							</svg>
						{/if}
						<span class="truncate">{item.label}</span>
					</a>
				{/each}
			</div>
		</nav>
	{/if}
</div>
