<script lang="ts">
	import { page } from '$app/state';
	import { situs } from '#lib/stores/situs.svelte';
	import { gerakCepat } from '#lib/utils/animasi';

	let menuTerbuka = $state(false);
	let scrolled = $state(false);
	let progres = $state(0);

	let navWadah = $state<HTMLElement | null>(null);
	let lembarMenu = $state<HTMLElement | null>(null);
	let pilStyle = $state('opacity:0');
	let pilSiap = $state(false);
	let idxLalu = -1;

	const idt = $derived(situs.pengaturan.identitas);
	const menuAktif = $derived(situs.pengaturan.navigasi.filter((m) => m.aktif));
	const pathKini = $derived(page.url.pathname);

	function cocokMenu(href: string): boolean {
		if (href === '/') return pathKini === '/';
		return pathKini === href || pathKini.startsWith(`${href}/`);
	}

	function ukurPil(instan = false) {
		if (!navWadah) return;
		const links = Array.from(navWadah.querySelectorAll<HTMLAnchorElement>('a[data-nav-href]'));
		const idx = links.findIndex((a) => cocokMenu(a.dataset.navHref || ''));
		const target = idx >= 0 ? links[idx] : undefined;
		if (!target || target.offsetWidth === 0) {
			pilStyle = 'opacity:0';
			pilSiap = false;
			idxLalu = -1;
			return;
		}
		const kiri = target.offsetLeft;
		const kanan = navWadah.clientWidth - (target.offsetLeft + target.offsetWidth);
		const maju = idxLalu === -1 ? true : idx >= idxLalu;
		const trans =
			instan || idxLalu === -1
				? 'transition:none;'
				: `transition:left ${maju ? '0.46s cubic-bezier(0.215,0.61,0.355,1)' : '0.3s cubic-bezier(0.645,0.045,0.355,1)'},right ${maju ? '0.3s cubic-bezier(0.645,0.045,0.355,1)' : '0.46s cubic-bezier(0.215,0.61,0.355,1)'},opacity 0.2s;`;
		pilStyle = `left:${kiri}px;right:${kanan}px;opacity:1;${trans}`;
		pilSiap = true;
		idxLalu = idx;
	}

	$effect(() => {
		// Jalankan ulang pengukuran pil tiap rute berubah, font selesai dimuat, atau lebar berubah
		void pathKini;
		void menuAktif.length;
		const wadah = navWadah;
		if (!wadah) return;
		requestAnimationFrame(() => ukurPil(false));
		let aktifEfek = true;
		document.fonts?.ready.then(() => {
			if (aktifEfek) ukurPil(true);
		});
		const ro = new ResizeObserver(() => ukurPil(true));
		ro.observe(wadah);
		return () => {
			aktifEfek = false;
			ro.disconnect();
		};
	});

	$effect(() => {
		let tick = false;
		const onScroll = () => {
			if (tick) return;
			tick = true;
			requestAnimationFrame(() => {
				tick = false;
				const y = window.scrollY;
				scrolled = y > 28;
				const maks = document.documentElement.scrollHeight - window.innerHeight;
				progres = maks > 0 ? Math.min(1, Math.max(0, y / maks)) : 0;
			});
		};
		const onResize = () => ukurPil(true);
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape' && menuTerbuka) menuTerbuka = false;
		};
		onScroll();
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onResize, { passive: true });
		window.addEventListener('keydown', onKey);
		return () => {
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onResize);
			window.removeEventListener('keydown', onKey);
		};
	});

	$effect(() => {
		if (menuTerbuka && lembarMenu) {
			gerakCepat(lembarMenu, { y: [24, 0], opacity: [0.35, 1] }, 0.22);
		}
	});
</script>

<!-- Garis progres baca halus di tepi paling atas layar -->
<div
	aria-hidden="true"
	class="pointer-events-none fixed inset-x-0 top-0 z-[65] h-[2.5px] bg-gradient-to-r from-[#c58f5c] via-[#e5bc91] to-[#c58f5c]"
	style="transform: scaleX({progres}); transform-origin: 0% 50%;"
></div>

<header class="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-2.5 sm:px-5">
	<div
		data-scrolled={scrolled ? 'true' : 'false'}
		class="kaca-blur pointer-events-auto mx-auto flex max-w-[1180px] items-center justify-between gap-2 rounded-2xl border border-[#e5bc91]/22 bg-[#141c28]/88 px-3 sm:px-4 transition-all duration-300 shadow-[0_14px_34px_-16px_rgba(8,12,20,0.68)] {scrolled
			? 'h-[48px] sm:h-[50px] rounded-full bg-[#101723]/95 border-[#e5bc91]/35'
			: 'h-[52px] sm:h-[56px]'}"
	>
		<!-- Logo & Identitas sejajar satu baris -->
		<a href="/" class="group flex min-w-0 items-center gap-2 sm:gap-2.5 py-1 text-white no-underline">
			<img
				src={idt.logo_url || '/img/logo-sm.png'}
				alt="Logo Qiraati Cabang Sidoarjo"
				width="32"
				height="32"
				class="h-7 w-7 sm:h-8 sm:w-8 shrink-0 object-contain transition-transform duration-300 group-hover:scale-105"
			/>
			<span class="flex min-w-0 items-center gap-2 leading-none">
				{#if idt.nama_navbar}
					<span class="font-serif-judul shrink-0 text-[15px] sm:text-base font-bold text-white group-hover:text-[#e5bc91] transition-colors">
						{idt.nama_navbar}
					</span>
				{/if}
				{#if idt.nama_navbar && idt.sub_navbar}
					<span aria-hidden="true" class="h-3.5 w-px shrink-0 bg-[#e5bc91]/35"></span>
				{/if}
				{#if idt.sub_navbar}
					<span class="truncate text-[11px] sm:text-xs font-semibold text-[#e5bc91]/90">
						{idt.sub_navbar}
					</span>
				{/if}
			</span>
		</a>

		<!-- Navigasi Desktop (Pil bergeser 2-tepi) -->
		<nav
			bind:this={navWadah}
			aria-label="Navigasi utama"
			class="relative hidden lg:inline-flex items-center gap-0.5 rounded-full border border-[#e5bc91]/15 bg-white/[0.06] p-1"
		>
			<span
				aria-hidden="true"
				class="pointer-events-none absolute top-1 bottom-1 z-0 rounded-full bg-[#c58f5c]"
				style={pilStyle}
			></span>
			{#each menuAktif as item (item.id)}
				<a
					href={item.href}
					data-nav-href={item.href}
					aria-current={cocokMenu(item.href) ? 'page' : undefined}
					class="relative z-10 inline-flex min-h-[32px] items-center rounded-full px-3.5 text-[13px] font-semibold whitespace-nowrap no-underline transition-colors {cocokMenu(item.href)
						? `${!pilSiap ? 'bg-[#c58f5c] ' : ''}text-[#161008] font-bold`
						: 'text-[#e6ebf2] hover:text-[#e5bc91]'}"
				>
					{item.label}
				</a>
			{/each}
		</nav>

		<!-- Aksi kanan khusus tombol menu seluler -->
		<div class="flex shrink-0 items-center gap-1.5 lg:hidden">
			<button
				type="button"
				aria-label="Buka menu navigasi"
				aria-expanded={menuTerbuka}
				onclick={() => (menuTerbuka = !menuTerbuka)}
				class="btn btn-sm btn-kaca !min-h-[36px] !px-2.5 sm:!px-3"
			>
				<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
					{#if menuTerbuka}
						<line x1="6" y1="6" x2="18" y2="18" />
						<line x1="18" y1="6" x2="6" y2="18" />
					{:else}
						<line x1="4" y1="7" x2="20" y2="7" />
						<line x1="4" y1="12" x2="20" y2="12" />
						<line x1="4" y1="17" x2="20" y2="17" />
					{/if}
				</svg>
				<span class="hidden min-[420px]:inline text-xs">Menu</span>
			</button>
		</div>
	</div>

	<!-- Drawer Menu HP -->
	<!-- Dibatasi setinggi layar dan bisa digulir, supaya tombol Amanah tetap terjangkau saat HP rebah -->
	{#if menuTerbuka}
		<div
			bind:this={lembarMenu}
			class="pointer-events-auto mx-auto mt-2 max-h-[calc(100dvh-5.5rem)] max-w-[1180px] overflow-y-auto rounded-3xl border border-[#e5bc91]/25 bg-[#121925]/97 shadow-2xl lg:hidden"
		>
			<nav aria-label="Navigasi seluler" class="flex flex-col gap-1 p-3.5">
				{#each menuAktif as item (item.id)}
					<a
						href={item.href}
						onclick={() => (menuTerbuka = false)}
						aria-current={cocokMenu(item.href) ? 'page' : undefined}
						class="flex min-h-[46px] items-center justify-between rounded-xl px-4 text-sm font-bold no-underline transition {cocokMenu(item.href)
							? 'bg-[#c58f5c] text-[#161008]'
							: 'text-white/90 hover:bg-white/10 hover:text-[#e5bc91]'}"
					>
						<span>{item.label}</span>
					</a>
				{/each}
				<div class="mt-2 border-t border-white/10 pt-3">
					<a
						href="/admin"
						onclick={() => (menuTerbuka = false)}
						class="btn btn-md btn-kaca btn-kotak w-full"
					>
						Amanah
					</a>
				</div>
			</nav>
		</div>
	{/if}
</header>
