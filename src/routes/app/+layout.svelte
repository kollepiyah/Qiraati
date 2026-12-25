<script lang="ts">
	// Shell aplikasi /app iQiraati (tema Qahwa Gelap/Terang). Tidak ada menu samping di layar mana pun:
	// semua menu ada di halaman Beranda dan navbar bawah berlekuk (NavBawah), sama untuk HP, tablet, dan desktop.
	// Navbar disembunyikan di layar penuh (seluruh /app/quran, tafsir, sholat, baca artikel).
	import { onMount, untrack } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import { appGuru } from '#lib/stores/appGuru.svelte';
	import { amanahApp } from '#lib/stores/amanahApp.svelte';
	import NavBawah from '#lib/components/app/NavBawah.svelte';
	import { JARAK_BAWAH_NAV, NAV_PENUH, NAV_RINGKAS } from '#lib/utils/navLekuk';
	import { samakanWarnaStatusBar } from '#lib/utils/statusBar';

	let { children } = $props();

	let sedangTerhubung = $state(true);
	let digulir = $state(false);

	const pathKini = $derived(page.url.pathname);
	const modePenuh = $derived(
		pathKini === '/app/quran' ||
			pathKini.startsWith('/app/quran/') ||
			pathKini === '/app/tafsir' ||
			pathKini.startsWith('/app/tafsir/') ||
			pathKini === '/app/sholat' ||
			pathKini.startsWith('/app/sholat/') ||
			/^\/app\/artikel\/[^/]+\/?$/.test(pathKini)
	);
	/** Layar baca mushaf memakai satu warna kertas sampai bilah status, jadi tanpa alas berwarna */
	const diMushaf = $derived(/^\/app\/quran\/\d+\/?$/.test(pathKini));

	const layarPendek = new MediaQuery('(orientation: landscape) and (max-height: 540px)', false);
	const ukuranNav = $derived(layarPendek.current ? NAV_RINGKAS : NAV_PENUH);
	/** Tinggi ruang yang ditempati navbar dari dasar layar; dipakai jarak isi dan pesan singkat */
	const tinggiDok = $derived(
		modePenuh
			? 'env(safe-area-inset-bottom, 0px)'
			: `calc(${JARAK_BAWAH_NAV} + ${ukuranNav.tinggi + ukuranNav.naik}px)`
	);

	// Sinkronkan atribut root agar latar html/body, overscroll, dan bilah status selalu ikut tema
	$effect(() => {
		if (!browser) return;
		const html = document.documentElement;
		html.dataset.appShell = '1';
		html.dataset.appTema = appGuru.temaAktual;
		samakanWarnaStatusBar();
		return () => {
			delete html.dataset.appShell;
			delete html.dataset.appTema;
			samakanWarnaStatusBar();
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
					samakanWarnaStatusBar();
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
</script>

<svelte:window onscroll={() => (digulir = window.scrollY > 4)} />

<div
	data-app-guru-shell="true"
	data-app-tema={appGuru.temaAktual}
	class="flex min-h-dvh flex-col"
	style:--app-dok={tinggiDok}
>
	{#if !diMushaf}
		<!-- Alas bilah status iOS: di layar berkepala kanvas baru muncul setelah digulir, supaya gradiennya utuh -->
		<div
			aria-hidden="true"
			class="app-kanvas app-bilah-status transition-opacity duration-150"
			style:opacity={modePenuh || digulir ? 1 : 0}
		></div>
	{/if}

	{#if !modePenuh && !sedangTerhubung}
		<div
			role="status"
			class="app-kanvas px-4 pb-1 text-center text-xs font-semibold text-[#f0cfa9]"
			style="padding-top: calc(env(safe-area-inset-top, 0px) + 8px);"
		>
			Sedang tanpa internet. Mushaf dan jadwal yang tersimpan di ponsel tetap bisa dibuka.
		</div>
	{/if}

	<div
		class="min-w-0 flex-1"
		style:--aman-atas={!modePenuh && !sedangTerhubung ? '0px' : undefined}
		style:padding-bottom={modePenuh ? undefined : 'calc(var(--app-dok) + 14px)'}
	>
		{@render children()}
	</div>

	{#if !modePenuh}
		<div
			class="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3"
			style="padding-top: {ukuranNav.naik + 18}px; padding-bottom: {JARAK_BAWAH_NAV}; background: linear-gradient(to top, var(--app-bg) 34%, transparent 100%);"
		>
			<NavBawah ukuran={ukuranNav} />
		</div>
	{/if}
</div>
