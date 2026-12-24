<script lang="ts">
	import { page } from '$app/state';
	import { situs } from '#lib/stores/situs.svelte';
	import { formatTanggalSingkat } from '#lib/utils/tanggal';
	import LatarBintang from '#lib/components/LatarBintang.svelte';

	const idt = $derived(situs.pengaturan.identitas);
	const art = $derived(
		situs.artikel.find((a) => a.slug === page.params.slug && a.status === 'terbit') ?? null
	);
	const lainnya = $derived(
		situs.artikel.filter((a) => a.status === 'terbit' && a.slug !== page.params.slug).slice(0, 2)
	);
</script>

<svelte:head>
	<title>{art ? art.judul : 'Artikel tidak ditemukan'} - {idt.nama_situs}</title>
</svelte:head>

<section class="relative overflow-hidden border-b border-[#e5bc91]/18 bg-gradient-to-b from-[#243145] via-[#1a2332] to-[#111824] pt-28 pb-10 text-[#f7f2ea] sm:pt-32 sm:pb-12">
	<LatarBintang varian="seksi" tampilWatermark={false} />
	<div class="relative z-10 mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8">
		<div class="max-w-[68ch]">
			<a href="/artikel" class="inline-flex min-h-[40px] items-center gap-1.5 text-xs sm:text-sm font-bold text-[#e5bc91] no-underline hover:text-white">
				‹ Kembali ke daftar artikel
			</a>
			{#if art}
				<div class="mt-2 flex flex-wrap gap-x-3 text-xs text-[#cdd4df]">
					<span class="font-bold text-[#e5bc91]">{art.kategori}</span>
					<span class="angka">{formatTanggalSingkat(art.tanggal)}</span>
					<span>{art.waktuBaca}</span>
				</div>
				<h1 class="font-serif-judul mt-1.5 text-2xl font-semibold text-white sm:text-4xl leading-tight">
					{art.judul}
				</h1>
			{:else}
				<h1 class="font-serif-judul mt-2 text-3xl font-semibold text-white">Artikel belum tersedia</h1>
			{/if}
		</div>
	</div>
</section>

<section class="bg-[#f7f2ea] py-12 sm:py-16">
	<div class="mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8">
		{#if !art}
			<div class="max-w-lg rounded-[20px] border border-dashed border-[#b9ae9c] bg-white p-7">
				<p class="text-sm text-[#4f5b6d]">Artikel yang diminta tidak tersedia.</p>
				<div class="mt-4"><a href="/artikel" class="btn btn-sm btn-gelap">Lihat daftar artikel</a></div>
			</div>
		{:else}
			<article class="max-w-[68ch] space-y-5 text-base leading-relaxed text-[#1e293b]">
				{#each art.isi as paragraf}
					<p>{paragraf}</p>
				{/each}

				{#if art.ringkasDaftar.length > 0}
					<div class="rounded-[20px] border border-[#e4dbc9] bg-white p-5 sm:p-6">
						<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">Ringkasan langkah</h2>
						<ul class="mt-3 list-disc space-y-2 pl-5 text-sm sm:text-base text-[#334155]">
							{#each art.ringkasDaftar as poin}
								<li>{poin}</li>
							{/each}
						</ul>
						{#if art.tautanTerkait}
							<div class="mt-4">
								<a href={art.tautanTerkait.href} class="btn btn-sm btn-garis">{art.tautanTerkait.teks}</a>
							</div>
						{/if}
					</div>
				{/if}

				{#if lainnya.length > 0}
					<div class="pt-6">
						<h2 class="font-serif-judul mb-4 text-xl font-semibold text-[#1a2332]">Artikel lainnya</h2>
						<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
							{#each lainnya as la (la.slug)}
								<a href="/artikel/{la.slug}" class="kartu-terang rounded-2xl p-4 text-[#1a2332] no-underline hover:-translate-y-0.5">
									<div class="text-xs font-bold text-[#7d4e21]">{la.kategori}</div>
									<div class="font-serif-judul mt-1 text-base font-semibold leading-snug">{la.judul}</div>
								</a>
							{/each}
						</div>
					</div>
				{/if}
			</article>
		{/if}
	</div>
</section>
