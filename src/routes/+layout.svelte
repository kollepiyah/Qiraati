<script lang="ts">
	import '../app.css';
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import { situs } from '#lib/stores/situs.svelte';
	import { tanggalWibIso } from '#lib/utils/kunjungan';
	import { susunMetaBagikan } from '#lib/utils/metaBagikan';
	import Navbar from '#lib/components/Navbar.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import ModalAplikasi from '#lib/components/ModalAplikasi.svelte';
	import DialogAgenda from '#lib/components/DialogAgenda.svelte';

	let { children } = $props();

	const pathKini = $derived(page.url.pathname);
	const modeKhusus = $derived(pathKini.startsWith('/admin') || pathKini.startsWith('/app'));
	const meta = $derived(
		susunMetaBagikan({
			url: page.url,
			pengaturan: situs.pengaturan,
			artikel: page.data.artikel,
			album: page.data.album
		})
	);

	$effect(() => {
		situs.muatDariPeramban();
		void situs.muatDariSupabase();
		const onPrompt = (e: Event) => {
			e.preventDefault();
			situs.promptPasang = e as unknown as typeof situs.promptPasang;
		};
		window.addEventListener('beforeinstallprompt', onPrompt);
		return () => window.removeEventListener('beforeinstallprompt', onPrompt);
	});

	// Catat kunjungan manusia asli (abaikan sesi admin & halaman /admin), lalu segarkan lencana footer
	$effect(() => {
		const jalur = pathKini || '/';
		if (!browser || jalur.startsWith('/admin')) return;

		let isAdmin = false;
		try {
			isAdmin = Boolean(localStorage.getItem('qiraati_sidoarjo_admin_aktif'));
		} catch {
			// Abaikan bila akses penyimpanan dibatasi
		}

		if (isAdmin) {
			void situs.segarkanStatPengunjung();
			return;
		}

		const tglWib = tanggalWibIso(new Date());
		const kunciSesi = `qiraati_visit_${tglWib}_${jalur}`;
		let sudahTercatat = false;
		try {
			sudahTercatat = Boolean(sessionStorage.getItem(kunciSesi));
		} catch {
			// Abaikan bila sessionStorage tidak tersedia
		}

		if (sudahTercatat) {
			void situs.segarkanStatPengunjung();
			return;
		}

		try {
			sessionStorage.setItem(kunciSesi, '1');
		} catch {
			// Lanjutkan meski sessionStorage dibatasi
		}

		void fetch('/api/kunjungan', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ jalur, perujuk: document.referrer || '' }),
			keepalive: true
		})
			.catch(() => null)
			.finally(() => {
				void situs.segarkanStatPengunjung();
			});
	});
</script>

<svelte:head>
	<meta name="description" content={meta.ringkasan} />
	<meta property="og:site_name" content={situs.pengaturan.identitas.nama_navbar} />
	<meta property="og:locale" content="id_ID" />
	<meta property="og:type" content={meta.jenis} />
	<meta property="og:title" content={meta.judul} />
	<meta property="og:description" content={meta.ringkasan} />
	<meta property="og:url" content={meta.alamat} />
	<meta property="og:image" content={meta.gambar} />
	{#if meta.gambarBawaan}
		<meta property="og:image:width" content="1200" />
		<meta property="og:image:height" content="630" />
	{/if}
	<meta property="og:image:alt" content={meta.judul} />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

{#if modeKhusus}
	{@render children()}
{:else}
	<a
		href="#konten-utama"
		class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[200] btn btn-md btn-tembaga btn-kotak"
	>
		Langsung ke isi utama
	</a>

	<Navbar />

	<main id="konten-utama" class="flex-1 outline-none" tabindex="-1">
		{@render children()}
	</main>

	<Footer />
	<ModalAplikasi />
{/if}

<DialogAgenda />
