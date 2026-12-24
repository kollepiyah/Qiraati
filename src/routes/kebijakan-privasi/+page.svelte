<script lang="ts">
	import { situs } from '#lib/stores/situs.svelte';
	import LatarBintang from '#lib/components/LatarBintang.svelte';

	const idt = $derived(situs.pengaturan.identitas);
	const hal = $derived(situs.pengaturan.halaman_lain.kebijakan_privasi);
</script>

<svelte:head>
	<title>{hal.judul} - {idt.nama_situs}</title>
</svelte:head>

<section class="relative overflow-hidden border-b border-[#e5bc91]/18 bg-gradient-to-b from-[#243145] via-[#1a2332] to-[#111824] pt-28 pb-10 text-[#f7f2ea] sm:pt-32 sm:pb-12">
	<LatarBintang varian="seksi" tampilWatermark={false} />
	<div class="relative z-10 mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8">
		<h1 class="font-serif-judul text-3xl font-semibold text-white sm:text-4xl">{hal.judul}</h1>
		{#if hal.subjudul}
			<p class="mt-2 max-w-2xl text-sm text-[#cdd4df]">
				{hal.subjudul}
			</p>
		{/if}
	</div>
</section>

<section class="bg-[#f7f2ea] py-12 sm:py-16">
	<div class="mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8">
		<div class="max-w-[68ch] space-y-5 text-base leading-relaxed text-[#334155]">
			{#each hal.bagian.filter((b) => b.judul.trim() || b.isi.trim()) as bag}
				{#if bag.judul}
					<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">{bag.judul}</h2>
				{/if}
				{#if bag.isi}
					<p>{bag.isi}</p>
				{/if}
			{/each}
		</div>
	</div>
</section>
