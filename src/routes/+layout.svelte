<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import { situs } from '#lib/stores/situs.svelte';
	import Navbar from '#lib/components/Navbar.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import ModalAplikasi from '#lib/components/ModalAplikasi.svelte';
	import DialogAgenda from '#lib/components/DialogAgenda.svelte';

	let { children } = $props();

	const pathKini = $derived(page.url.pathname);
	const modeKhusus = $derived(pathKini.startsWith('/admin') || pathKini.startsWith('/app'));

	$effect(() => {
		situs.muatDariPeramban();
		const onPrompt = (e: Event) => {
			e.preventDefault();
			situs.promptPasang = e as unknown as typeof situs.promptPasang;
		};
		window.addEventListener('beforeinstallprompt', onPrompt);
		return () => window.removeEventListener('beforeinstallprompt', onPrompt);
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
