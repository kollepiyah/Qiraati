<script lang="ts">
	// Navbar bawah iQiraati: pil gelap dengan lekuk naik dan tombol tembaga yang mengalir ke tab aktif.
	// Beranda sengaja di tengah; hitungan bentuk lekuknya ada di utils/navLekuk.ts.
	import { untrack } from 'svelte';
	import { prefersReducedMotion, Spring } from 'svelte/motion';
	import { navigating, page } from '$app/state';
	import { pusatTab, siluetNav, type UkuranNav } from '#lib/utils/navLekuk';

	let { ukuran }: { ukuran: UkuranNav } = $props();

	const MENU = [
		{ id: 'quran', label: "Al-Qur'an", href: '/app/quran' },
		{ id: 'artikel', label: 'Artikel', href: '/app/artikel' },
		{ id: 'beranda', label: 'Beranda', href: '/app' },
		{ id: 'kalender', label: 'Kalender', href: '/app/kalender' },
		{ id: 'pengaturan', label: 'Pengaturan', href: '/app/pengaturan' }
	] as const;
	const BERANDA = MENU.findIndex((m) => m.id === 'beranda');

	/** Tab pemilik sebuah alamat; layar tanpa tab sendiri (Dokumentasi) dibuka dari Beranda. */
	function indeksTab(jalur: string): number {
		const i = MENU.findIndex(
			(m) => m.href !== '/app' && (jalur === m.href || jalur.startsWith(`${m.href}/`))
		);
		return i < 0 ? BERANDA : i;
	}

	// Lekuk mulai bergerak sejak tab diketuk, tidak menunggu halaman tujuan selesai dimuat
	const jalurTujuan = $derived.by(() => {
		const ke = navigating.to?.url.pathname;
		return ke?.startsWith('/app') ? ke : page.url.pathname;
	});
	const indeks = $derived(indeksTab(jalurTujuan));

	const posisi = new Spring(untrack(() => indeks), { stiffness: 0.12, damping: 0.6 });
	$effect(() => {
		posisi.set(indeks, { instant: prefersReducedMotion.current });
	});

	let lebar = $state(366);
	const pusat = $derived(pusatTab(posisi.current, MENU.length, lebar, ukuran.tepi));

	// Jarak tombol dari puncak lekuk, lalu titik tengah ikon saat aktif (di tombol) dan saat diam
	const celah = $derived(Math.round(ukuran.tombol * 0.16));
	const atasTombol = $derived(celah - ukuran.naik);
	const geserIkon = $derived(
		atasTombol +
			ukuran.tombol / 2 -
			((ukuran.tinggi - ukuran.ikon - ukuran.label - 4) / 2 + ukuran.ikon / 2)
	);

	function halamanIni(href: string): boolean {
		return page.url.pathname.replace(/\/$/, '') === href;
	}
</script>

{#snippet ikon(id: (typeof MENU)[number]['id'], isi: boolean)}
	<svg
		class="block"
		width={ukuran.ikon}
		height={ukuran.ikon}
		viewBox="0 0 24 24"
		fill={isi && id !== 'quran' ? 'currentColor' : 'none'}
		stroke={isi && id !== 'quran' ? 'none' : 'currentColor'}
		stroke-width="1.85"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"
	>
		{#if id === 'beranda'}
			{#if isi}
				<path d="M12.64 2.34a1 1 0 0 0-1.28 0l-8.5 7.2A1 1 0 0 0 3.5 11.3H5v8.2A2 2 0 0 0 7 21.5h3a1 1 0 0 0 1-1v-4.5a1 1 0 0 1 1-1h0a1 1 0 0 1 1 1v4.5a1 1 0 0 0 1 1h3a2 2 0 0 0 2-2v-8.2h1.5a1 1 0 0 0 .64-1.76l-8.5-7.2Z" />
			{:else}
				<path d="M3 10.5L12 3l9 7.5" />
				<path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
			{/if}
		{:else if id === 'quran'}
			<path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H10a2 2 0 0 1 2 2v16a1.5 1.5 0 0 0-1.5-1.5H4.5A2.5 2.5 0 0 1 2 17V5.5Z" />
			<path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H14a2 2 0 0 0-2 2v16a1.5 1.5 0 0 1 1.5-1.5h6A2.5 2.5 0 0 0 22 17V5.5Z" />
		{:else if id === 'artikel'}
			{#if isi}
				<path d="M6 2a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8.4a1 1 0 0 0-.29-.7l-4.4-4.4A1 1 0 0 0 14.6 3H6Zm2 8.25a.75.75 0 0 1 .75-.75h6.5a.75.75 0 0 1 0 1.5h-6.5A.75.75 0 0 1 8 10.25Zm0 3.75a.75.75 0 0 1 .75-.75h6.5a.75.75 0 0 1 0 1.5h-6.5A.75.75 0 0 1 8 14Zm0 3.75a.75.75 0 0 1 .75-.75h4a.75.75 0 0 1 0 1.5h-4a.75.75 0 0 1-.75-.75Z" />
			{:else}
				<path d="M4 5a2 2 0 0 1 2-2h10l4 4v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5Z" />
				<path d="M8 10h8M8 14h8M8 18h5" />
			{/if}
		{:else if id === 'kalender'}
			{#if isi}
				<path d="M8 2a1 1 0 0 1 1 1v1h6V3a1 1 0 1 1 2 0v1h1.5A2.5 2.5 0 0 1 21 6.5V9H3V6.5A2.5 2.5 0 0 1 5.5 4H7V3a1 1 0 0 1 1-1Zm13 9v8.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 19.5V11h18Zm-13 4a1 1 0 1 0 0 2h2a1 1 0 1 0 0-2H8Z" />
			{:else}
				<rect x="3" y="4" width="18" height="18" rx="2" />
				<path d="M16 2v4M8 2v4M3 10h18" />
			{/if}
		{:else if isi}
			<path d="M10.32 2.27a1.75 1.75 0 0 1 3.36 0l.35 1.2a7.5 7.5 0 0 1 1.75.73l1.09-.61a1.75 1.75 0 0 1 2.38.64l.88 1.52a1.75 1.75 0 0 1-.64 2.39l-1.08.62c.06.41.09.82.09 1.24s-.03.83-.09 1.24l1.08.62a1.75 1.75 0 0 1 .64 2.39l-.88 1.52a1.75 1.75 0 0 1-2.38.64l-1.09-.61a7.5 7.5 0 0 1-1.75.73l-.35 1.2a1.75 1.75 0 0 1-3.36 0l-.35-1.2a7.5 7.5 0 0 1-1.75-.73l-1.09.61a1.75 1.75 0 0 1-2.38-.64l-.88-1.52a1.75 1.75 0 0 1 .64-2.39l1.08-.62A7.7 7.7 0 0 1 5.5 12c0-.42.03-.83.09-1.24l-1.08-.62a1.75 1.75 0 0 1-.64-2.39l.88-1.52a1.75 1.75 0 0 1 2.38-.64l1.09.61a7.5 7.5 0 0 1 1.75-.73l.35-1.2ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" />
		{:else}
			<circle cx="12" cy="12" r="3" />
			<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
		{/if}
	</svg>
{/snippet}

<nav
	aria-label="Navigasi bawah iQiraati"
	bind:clientWidth={lebar}
	class="pointer-events-auto relative mx-auto w-full max-w-[440px]"
	style:height="{ukuran.tinggi}px"
>
	<svg aria-hidden="true" class="absolute inset-0 h-full w-full overflow-visible" style="filter: var(--app-nav-bayang);">
		<path d={siluetNav(pusat, lebar, ukuran)} fill="var(--app-nav-bg)" stroke="var(--app-nav-border)" stroke-width="1" />
	</svg>

	<span
		aria-hidden="true"
		class="nav-tombol"
		style:width="{ukuran.tombol}px"
		style:height="{ukuran.tombol}px"
		style:transform="translate3d({(pusat - ukuran.tombol / 2).toFixed(2)}px, {atasTombol}px, 0)"
	></span>

	<div class="relative grid h-full grid-cols-5" style:padding-inline="{ukuran.tepi}px">
		{#each MENU as item, i (item.id)}
			<a
				href={item.href}
				aria-current={halamanIni(item.href) ? 'page' : undefined}
				class={[
					'nav-tab flex min-w-0 flex-col items-center justify-center gap-1 rounded-full leading-none font-medium whitespace-nowrap no-underline',
					indeks === i && 'nav-tab-aktif'
				]}
				style:font-size="{ukuran.label}px"
				style:--geser-ikon="{geserIkon}px"
			>
				<span class="nav-ikon">{@render ikon(item.id, indeks === i)}</span>
				<span class="nav-label">{item.label}</span>
			</a>
		{/each}
	</div>
</nav>

<style>
	.nav-tombol {
		position: absolute;
		top: 0;
		left: 0;
		border-radius: 9999px;
		background: radial-gradient(circle at 34% 24%, #f8e0c3 0%, var(--app-accent-terang) 40%, var(--app-accent) 84%, #b17a47 100%);
		box-shadow:
			inset 0 -3px 7px rgba(110, 68, 32, 0.32),
			0 7px 16px -4px rgba(197, 143, 92, 0.62);
	}
	.nav-tombol::after {
		content: '';
		position: absolute;
		inset: 3.5px;
		border: 1px solid rgba(255, 255, 255, 0.42);
		border-radius: inherit;
	}

	.nav-tab {
		color: var(--app-nav-diam);
		-webkit-tap-highlight-color: transparent;
	}
	.nav-tab:focus-visible {
		outline: 2px solid var(--app-accent-terang);
		outline-offset: -4px;
	}
	.nav-ikon {
		transition:
			transform 0.34s cubic-bezier(0.34, 1.45, 0.5, 1),
			color 0.18s ease;
	}
	.nav-label {
		transition:
			opacity 0.18s ease,
			transform 0.28s ease;
	}
	.nav-tab-aktif .nav-ikon {
		color: var(--app-accent-btn-ink);
		transform: translateY(var(--geser-ikon));
	}
	/* Nama tab aktif diganti tombolnya, tetapi tetap terbaca pembaca layar */
	.nav-tab-aktif .nav-label {
		opacity: 0;
		transform: translateY(6px);
	}
</style>
