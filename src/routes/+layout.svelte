<script lang="ts">
	import '../app.css';
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import { situs } from '#lib/stores/situs.svelte';
	import { tanggalWibIso } from '#lib/utils/kunjungan';
	import Navbar from '#lib/components/Navbar.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import ModalAplikasi from '#lib/components/ModalAplikasi.svelte';
	import DialogAgenda from '#lib/components/DialogAgenda.svelte';

	let { children } = $props();

	const pathKini = $derived(page.url.pathname);
	const modeKhusus = $derived(pathKini.startsWith('/admin') || pathKini.startsWith('/app'));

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
	<meta name="description" content={situs.pengaturan.identitas.deskripsi_seo} />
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
