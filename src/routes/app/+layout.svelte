<script lang="ts">
	// Shell khusus Aplikasi Guru (tema Qahwa) dengan 3 tab utama: Beranda, Al-Qur'an, dan Kalender.
	// Navigasi disembunyikan otomatis saat berada di layar baca mushaf (/app/quran/[halaman]).
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import { situs } from '#lib/stores/situs.svelte';

	let { children } = $props();

	let sedangTerhubung = $state(true);

	const pathKini = $derived(page.url.pathname);
	const modeBacaPenuh = $derived(/^\/app\/quran\/\d+\/?$/.test(pathKini));
	const idt = $derived(situs.pengaturan.identitas);

	const menuGuru = [
		{ id: 'beranda', label: 'Beranda', href: '/app' },
		{ id: 'quran', label: "Al-Qur'an", href: '/app/quran' },
		{ id: 'kalender', label: 'Kalender', href: '/app/kalender' }
	] as const;

	function tabAktif(href: string): boolean {
		if (href === '/app') return pathKini === '/app' || pathKini === '/app/';
		return pathKini === href || pathKini.startsWith(`${href}/`);
	}

	$effect(() => {
		if (!browser) return;
		sedangTerhubung = navigator.onLine;
		const saatOnline = () => (sedangTerhubung = true);
		const saatOffline = () => (sedangTerhubung = false);
		window.addEventListener('online', saatOnline);
		window.addEventListener('offline', saatOffline);
		return () => {
			window.removeEventListener('online', saatOnline);
			window.removeEventListener('offline', saatOffline);
		};
	});
</script>

<div
	data-app-guru-shell="true"
	class="min-h-dvh bg-[#f7f2ea] text-[#1a2332] {modeBacaPenuh ? '' : 'lg:flex'}"
>
	{#if !modeBacaPenuh}
		<!-- Bilah samping desktop (rapi, tema Qahwa Midnight) -->
		<aside
			aria-label="Menu Aplikasi Guru"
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
					<p class="font-serif-judul truncate text-base font-bold text-white">Aplikasi Guru</p>
					<p class="truncate text-xs font-medium text-[#e5bc91]">
						{idt.nama_navbar} {idt.cabang}
					</p>
				</div>
			</div>

			<nav aria-label="Navigasi Aplikasi Guru" class="flex-1 space-y-1.5 px-3 py-4">
				{#each menuGuru as item (item.id)}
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
							<svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<path d="M3 10.5L12 3l9 7.5" />
								<path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
							</svg>
						{:else if item.id === 'quran'}
							<svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H10a2 2 0 0 1 2 2v16a1.5 1.5 0 0 0-1.5-1.5H4.5A2.5 2.5 0 0 1 2 17V5.5Z" />
								<path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H14a2 2 0 0 0-2 2v16a1.5 1.5 0 0 1 1.5-1.5h6A2.5 2.5 0 0 0 22 17V5.5Z" />
							</svg>
						{:else}
							<svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<rect x="3" y="4" width="18" height="18" rx="2" />
								<line x1="16" y1="2" x2="16" y2="6" />
								<line x1="8" y1="2" x2="8" y2="6" />
								<line x1="3" y1="10" x2="21" y2="10" />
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

	<!-- Area isi utama Aplikasi Guru -->
	<div class="flex min-h-dvh min-w-0 flex-1 flex-col">
		{#if !modeBacaPenuh}
			<!-- Bilah atas ringkas khusus ponsel & tablet -->
			<header class="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[#e5bc91]/20 bg-[#1a2332] px-4 py-2.5 text-[#f7f2ea] lg:hidden">
				<a href="/app" class="flex min-w-0 items-center gap-2.5 text-white no-underline">
					<img
						src={idt.logo_url || '/img/logo-sm.png'}
						alt="Logo Qiraati Cabang Sidoarjo"
						width="32"
						height="32"
						class="h-8 w-8 shrink-0 object-contain"
					/>
					<div class="min-w-0 leading-tight">
						<span class="font-serif-judul block truncate text-sm font-bold text-white">
							Aplikasi Guru
						</span>
						<span class="block truncate text-[11px] text-[#e5bc91]">
							{idt.nama_navbar} {idt.cabang}
						</span>
					</div>
				</a>

				<a
					href="/"
					class="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border border-[#e5bc91]/28 bg-white/8 px-3 text-xs font-semibold text-[#f7f2ea] no-underline transition hover:border-[#e5bc91]/55 hover:bg-white/14"
				>
					<span>Web Publik</span>
				</a>
			</header>

			<!-- Pita pemberitahuan ramah saat ponsel sedang tanpa internet -->
			{#if !sedangTerhubung}
				<div
					role="status"
					class="border-b border-[#c58f5c]/40 bg-[#f2e5d3] px-4 py-2 text-center text-xs font-semibold text-[#7d4e21]"
				>
					Sedang tanpa internet. Mushaf dan jadwal yang tersimpan di ponsel tetap bisa dibuka.
				</div>
			{/if}
		{/if}

		<div class="flex-1 {modeBacaPenuh ? '' : 'pb-24 lg:pb-10'}">
			{@render children()}
		</div>
	</div>

	{#if !modeBacaPenuh}
		<!-- Navigasi bawah khusus ponsel & tablet (3 tab utama) -->
		<nav
			aria-label="Navigasi bawah Aplikasi Guru"
			class="fixed inset-x-0 bottom-0 z-40 border-t border-[#e4dbc9] bg-[#fcf9f2]/96 backdrop-blur-md lg:hidden"
			style="padding-bottom: env(safe-area-inset-bottom, 0px);"
		>
			<div class="mx-auto grid max-w-lg grid-cols-3">
				{#each menuGuru as item (item.id)}
					<a
						href={item.href}
						aria-current={tabAktif(item.href) ? 'page' : undefined}
						class="relative flex min-h-[60px] flex-col items-center justify-center gap-1 px-2 text-xs font-semibold no-underline transition {tabAktif(
							item.href
						)
							? 'font-bold text-[#7d4e21]'
							: 'text-[#4f5b6d] hover:text-[#1a2332]'}"
					>
						{#if tabAktif(item.href)}
							<span
								aria-hidden="true"
								class="absolute top-0 h-[3px] w-10 rounded-b-full bg-[#c58f5c]"
							></span>
						{/if}

						{#if item.id === 'beranda'}
							<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<path d="M3 10.5L12 3l9 7.5" />
								<path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
							</svg>
						{:else if item.id === 'quran'}
							<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H10a2 2 0 0 1 2 2v16a1.5 1.5 0 0 0-1.5-1.5H4.5A2.5 2.5 0 0 1 2 17V5.5Z" />
								<path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H14a2 2 0 0 0-2 2v16a1.5 1.5 0 0 1 1.5-1.5h6A2.5 2.5 0 0 0 22 17V5.5Z" />
							</svg>
						{:else}
							<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<rect x="3" y="4" width="18" height="18" rx="2" />
								<line x1="16" y1="2" x2="16" y2="6" />
								<line x1="8" y1="2" x2="8" y2="6" />
								<line x1="3" y1="10" x2="21" y2="10" />
							</svg>
						{/if}
						<span>{item.label}</span>
					</a>
				{/each}
			</div>
		</nav>
	{/if}
</div>

<style>
	/* Sembunyikan Navbar & Footer situs publik dari +layout root selama guru berada di /app */
	:global(body:has([data-app-guru-shell]) > div > a[href='#konten-utama']),
	:global(body:has([data-app-guru-shell]) > div > header),
	:global(body:has([data-app-guru-shell]) > div > footer),
	:global(body:has([data-app-guru-shell]) > div > div[aria-hidden='true'].fixed.top-0) {
		display: none !important;
	}
</style>
