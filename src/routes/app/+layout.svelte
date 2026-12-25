<script lang="ts">
	// Shell khusus aplikasi /app iQiraati (tema Qahwa Gelap/Terang) dengan Floating Capsule Dock 5 tab:
	// Beranda, Al-Qur'an, Artikel, Kalender, dan Pengaturan.
	// Navigasi disembunyikan otomatis saat berada di layar penuh (seluruh /app/quran, tafsir, sholat, baca artikel).
	import { onMount, untrack } from 'svelte';
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import { situs } from '#lib/stores/situs.svelte';
	import { appGuru } from '#lib/stores/appGuru.svelte';
	import { amanahApp } from '#lib/stores/amanahApp.svelte';

	let { children } = $props();

	let sedangTerhubung = $state(true);

	const pathKini = $derived(page.url.pathname);
	const idt = $derived(situs.pengaturan.identitas);
	const modePenuh = $derived(
		pathKini === '/app/quran' ||
			pathKini.startsWith('/app/quran/') ||
			pathKini === '/app/tafsir' ||
			pathKini.startsWith('/app/tafsir/') ||
			pathKini === '/app/sholat' ||
			pathKini.startsWith('/app/sholat/') ||
			/^\/app\/artikel\/[^/]+\/?$/.test(pathKini)
	);

	const pakaiHeaderKanvas = $derived(
		pathKini === '/app' ||
			pathKini === '/app/' ||
			pathKini === '/app/kalender' ||
			pathKini === '/app/kalender/' ||
			pathKini === '/app/artikel' ||
			pathKini === '/app/artikel/' ||
			pathKini === '/app/dokumentasi' ||
			pathKini.startsWith('/app/dokumentasi/') ||
			pathKini === '/app/pengaturan' ||
			pathKini === '/app/pengaturan/'
	);

	const warnaStatusBar = $derived.by(() => {
		if (appGuru.temaAktual === 'gelap') {
			return pakaiHeaderKanvas ? '#6e4420' : '#1b2433';
		}
		return pakaiHeaderKanvas ? '#1a2332' : '#ffffff';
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

	// Sinkronkan atribut root agar latar html/body, overscroll, dan status bar iOS 26 selalu seragam
	$effect(() => {
		if (!browser) return;
		const html = document.documentElement;
		html.dataset.appShell = '1';
		html.dataset.appTema = appGuru.temaAktual;
		return () => {
			delete html.dataset.appShell;
			delete html.dataset.appTema;
		};
	});

	onMount(() => {
		const lepasApp = untrack(() => appGuru.pasang());
		const lepasAmanah = untrack(() => amanahApp.pasang());
		sedangTerhubung = navigator.onLine;
		const saatOnline = () => (sedangTerhubung = true);
		const saatOffline = () => (sedangTerhubung = false);
		window.addEventListener('online', saatOnline);
		window.addEventListener('offline', saatOffline);

		// Tutup splash screen setelah durasi minimal ~1.35s + 0.4s fade-out (setara Ammu & Lek Kopi App)
		const splash = document.getElementById('app-splash-screen');
		const html = document.documentElement;
		let tMulai: ReturnType<typeof setTimeout> | null = null;
		let tSelesai: ReturnType<typeof setTimeout> | null = null;
		if (splash && html.classList.contains('app-splash-aktif') && !html.classList.contains('app-splash-selesai')) {
			const mulai = (window as unknown as { __iqSplashStart?: number }).__iqSplashStart ?? Date.now();
			const sisa = Math.max(0, 1350 - (Date.now() - mulai));
			tMulai = setTimeout(() => {
				splash.classList.add('fade-out');
				tSelesai = setTimeout(() => {
					html.classList.remove('app-splash-aktif');
					html.classList.add('app-splash-selesai');
				}, 400);
			}, sisa);
		}

		return () => {
			lepasApp();
			lepasAmanah();
			window.removeEventListener('online', saatOnline);
			window.removeEventListener('offline', saatOffline);
			if (tMulai) clearTimeout(tMulai);
			if (tSelesai) clearTimeout(tSelesai);
		};
	});

	$effect(() => {
		if (!browser) return;
		if (document.documentElement.classList.contains('app-splash-aktif')) return;
		// Biarkan layar baca mushaf (/app/quran/<halaman>) mengatur warna status bar sesuai latar kertas/gelap
		if (/^\/app\/quran\/\d+\/?$/.test(pathKini)) return;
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
			aria-label="Menu aplikasi iQiraati"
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
						{idt.nama_navbar || 'iQiraati'}
					</p>
					<p class="truncate text-xs font-medium text-[#e5bc91]">
						{idt.cabang}
					</p>
				</div>
			</div>

			<nav aria-label="Navigasi utama iQiraati" class="flex-1 space-y-1.5 px-3 py-4">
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
					href="/app/dokumentasi"
					aria-current={tabAktif('/app/dokumentasi') ? 'page' : undefined}
					class="flex min-h-[44px] items-center justify-between rounded-xl border border-[#e5bc91]/20 px-3.5 text-xs font-semibold text-[#cdd4df] no-underline transition hover:border-[#e5bc91]/45 hover:bg-white/6 hover:text-white"
				>
					<span>Dokumentasi Kegiatan</span>
					<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="m9 6 6 6-6 6" />
					</svg>
				</a>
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

		<div class="flex-1 {modePenuh ? '' : 'pb-[100px] lg:pb-10'}">
			{@render children()}
		</div>
	</div>

	{#if !modePenuh}
		<!-- Floating Qahwa Capsule Dock khusus ponsel & tablet -->
		<div
			class="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pt-4 lg:hidden"
			style="padding-bottom: max(10px, env(safe-area-inset-bottom, 10px)); background: linear-gradient(to top, var(--app-bg) 32%, transparent 100%);"
		>
			<nav
				aria-label="Navigasi bawah iQiraati"
				class="pointer-events-auto mx-auto grid max-w-[440px] grid-cols-5 items-center rounded-[24px] px-1.5 py-1.5 backdrop-blur-xl"
				style="background-color: var(--app-nav-bg); border: 1px solid var(--app-accent-border); box-shadow: {appGuru.temaAktual === 'gelap'
					? '0 14px 32px -10px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.08)'
					: '0 12px 28px -10px rgba(26, 35, 50, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.85)'};"
			>
				{#each menuApp as item (item.id)}
					<a
						href={item.href}
						aria-current={tabAktif(item.href) ? 'page' : undefined}
						class="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-[18px] px-0.5 py-1 text-[10.5px] leading-none no-underline transition-transform active:scale-95 {tabAktif(
							item.href
						)
							? 'font-bold'
							: 'font-medium'}"
						style="color: {tabAktif(item.href) ? 'var(--app-nav-aktif)' : 'var(--app-nav-diam)'};"
					>
						<span
							class="inline-flex h-[30px] w-[46px] items-center justify-center rounded-full transition-all duration-200"
							style="background-color: {tabAktif(item.href)
								? 'var(--app-accent-soft)'
								: 'transparent'}; border: 1px solid {tabAktif(item.href)
								? 'var(--app-accent-border)'
								: 'transparent'};"
						>
							{#if item.id === 'beranda'}
								{#if tabAktif(item.href)}
									<svg class="h-[19px] w-[19px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
										<path d="M12.64 2.34a1 1 0 0 0-1.28 0l-8.5 7.2A1 1 0 0 0 3.5 11.3H5v8.2A2 2 0 0 0 7 21.5h3a1 1 0 0 0 1-1v-4.5a1 1 0 0 1 1-1h0a1 1 0 0 1 1 1v4.5a1 1 0 0 0 1 1h3a2 2 0 0 0 2-2v-8.2h1.5a1 1 0 0 0 .64-1.76l-8.5-7.2Z" />
									</svg>
								{:else}
									<svg class="h-[19px] w-[19px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
										<path d="M3 10.5L12 3l9 7.5" />
										<path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
									</svg>
								{/if}
							{:else if item.id === 'quran'}
								<svg class="h-[19px] w-[19px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
									<path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H10a2 2 0 0 1 2 2v16a1.5 1.5 0 0 0-1.5-1.5H4.5A2.5 2.5 0 0 1 2 17V5.5Z" />
									<path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H14a2 2 0 0 0-2 2v16a1.5 1.5 0 0 1 1.5-1.5h6A2.5 2.5 0 0 0 22 17V5.5Z" />
								</svg>
							{:else if item.id === 'artikel'}
								{#if tabAktif(item.href)}
									<svg class="h-[19px] w-[19px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
										<path d="M6 2a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8.4a1 1 0 0 0-.29-.7l-4.4-4.4A1 1 0 0 0 14.6 3H6Zm2 8.25a.75.75 0 0 1 .75-.75h6.5a.75.75 0 0 1 0 1.5h-6.5A.75.75 0 0 1 8 10.25Zm0 3.75a.75.75 0 0 1 .75-.75h6.5a.75.75 0 0 1 0 1.5h-6.5A.75.75 0 0 1 8 14Zm0 3.75a.75.75 0 0 1 .75-.75h4a.75.75 0 0 1 0 1.5h-4a.75.75 0 0 1-.75-.75Z" />
									</svg>
								{:else}
									<svg class="h-[19px] w-[19px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
										<path d="M4 5a2 2 0 0 1 2-2h10l4 4v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5Z" />
										<path d="M8 10h8M8 14h8M8 18h5" />
									</svg>
								{/if}
							{:else if item.id === 'kalender'}
								{#if tabAktif(item.href)}
									<svg class="h-[19px] w-[19px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
										<path d="M8 2a1 1 0 0 1 1 1v1h6V3a1 1 0 1 1 2 0v1h1.5A2.5 2.5 0 0 1 21 6.5V9H3V6.5A2.5 2.5 0 0 1 5.5 4H7V3a1 1 0 0 1 1-1Zm13 9v8.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 19.5V11h18Zm-13 4a1 1 0 1 0 0 2h2a1 1 0 1 0 0-2H8Z" />
									</svg>
								{:else}
									<svg class="h-[19px] w-[19px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
										<rect x="3" y="4" width="18" height="18" rx="2" />
										<line x1="16" y1="2" x2="16" y2="6" />
										<line x1="8" y1="2" x2="8" y2="6" />
										<line x1="3" y1="10" x2="21" y2="10" />
									</svg>
								{/if}
							{:else}
								{#if tabAktif(item.href)}
									<svg class="h-[19px] w-[19px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
										<path d="M10.32 2.27a1.75 1.75 0 0 1 3.36 0l.35 1.2a7.5 7.5 0 0 1 1.75.73l1.09-.61a1.75 1.75 0 0 1 2.38.64l.88 1.52a1.75 1.75 0 0 1-.64 2.39l-1.08.62c.06.41.09.82.09 1.24s-.03.83-.09 1.24l1.08.62a1.75 1.75 0 0 1 .64 2.39l-.88 1.52a1.75 1.75 0 0 1-2.38.64l-1.09-.61a7.5 7.5 0 0 1-1.75.73l-.35 1.2a1.75 1.75 0 0 1-3.36 0l-.35-1.2a7.5 7.5 0 0 1-1.75-.73l-1.09.61a1.75 1.75 0 0 1-2.38-.64l-.88-1.52a1.75 1.75 0 0 1 .64-2.39l1.08-.62A7.7 7.7 0 0 1 5.5 12c0-.42.03-.83.09-1.24l-1.08-.62a1.75 1.75 0 0 1-.64-2.39l.88-1.52a1.75 1.75 0 0 1 2.38-.64l1.09.61a7.5 7.5 0 0 1 1.75-.73l.35-1.2ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" />
									</svg>
								{:else}
									<svg class="h-[19px] w-[19px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
										<circle cx="12" cy="12" r="3" />
										<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
									</svg>
								{/if}
							{/if}
						</span>
						<span class="truncate">{item.label}</span>
					</a>
				{/each}
			</nav>
		</div>
	{/if}
</div>
