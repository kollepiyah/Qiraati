<script lang="ts">
	import { situs } from '#lib/stores/situs.svelte';
	import LatarBintang from '#lib/components/LatarBintang.svelte';

	const idt = $derived(situs.pengaturan.identitas);
	const appInfo = $derived(situs.pengaturan.aplikasi);
</script>

<svelte:head>
	<title>Aplikasi Guru - {idt.nama_situs}</title>
</svelte:head>

<section class="relative overflow-hidden bg-gradient-to-b from-[#243145] via-[#1a2332] to-[#111824] pt-28 pb-16 text-[#f7f2ea] sm:pt-36 sm:pb-24">
	<LatarBintang varian="hero" tampilWatermark={true} />
	<div class="relative z-10 mx-auto max-w-2xl px-4 text-center sm:px-6">
		<img
			src={idt.logo_url || '/img/logo-sm.png'}
			alt="Logo Qiraati"
			width="72"
			height="72"
			class="mx-auto h-16 w-16 object-contain"
		/>
		<h1 class="font-serif-judul mt-5 text-3xl font-semibold text-white sm:text-4xl">
			Aplikasi Guru {idt.nama_navbar} {idt.cabang}
		</h1>
		<p class="mt-3 text-sm leading-relaxed text-[#cdd4df] sm:text-base">
			Halaman aplikasi guru (mushaf 15 baris 604 halaman, tanda waqaf cabang, dan kalender Hijriah lengkap) sedang disiapkan pada tahap berikutnya segera setelah situs informasi publik rapi.
		</p>
		<div class="mt-7 flex flex-wrap items-center justify-center gap-3">
			<button type="button" onclick={() => situs.bukaModalAplikasi()} class="btn btn-lg btn-tembaga">
				Cara Pasang di Layar Utama
			</button>
			<a href="/" class="btn btn-lg btn-kaca">Kembali ke Beranda</a>
		</div>
		<p class="mt-5 text-xs text-[#cdd4df]/80">{appInfo.status_playstore}</p>
	</div>
</section>
