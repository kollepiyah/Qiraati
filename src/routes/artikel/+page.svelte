<script lang="ts">
	import { situs } from '#lib/stores/situs.svelte';
	import { formatTanggalSingkat } from '#lib/utils/tanggal';
	import LatarBintang from '#lib/components/LatarBintang.svelte';

	let saring = $state<string>('Semua');

	const idt = $derived(situs.pengaturan.identitas);
	const teks = $derived(situs.pengaturan.teks_bagian);
	const hal = $derived(situs.pengaturan.halaman_lain.artikel);
	const kategoriTersedia = $derived([
		'Semua',
		...Array.from(
			new Set(
				situs.artikel
					.filter((a) => a.status === 'terbit')
					.map((a) => (a.kategori || '').trim())
					.filter(Boolean)
			)
		)
	]);
	const daftar = $derived(
		situs.artikel.filter((a) => a.status === 'terbit' && (saring === 'Semua' || a.kategori === saring))
	);
</script>

<svelte:head>
	<title>Artikel & Panduan - {idt.nama_situs}</title>
</svelte:head>

<section class="relative overflow-hidden border-b border-[#e5bc91]/18 bg-gradient-to-b from-[#243145] via-[#1a2332] to-[#111824] pt-28 pb-10 text-[#f7f2ea] sm:pt-32 sm:pb-12">
	<LatarBintang varian="seksi" tampilWatermark={false} />
	<div class="relative z-10 mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8">
		{#if hal.label}
			<div class="text-xs font-bold text-[#e5bc91]">{hal.label}</div>
		{/if}
		<h1 class="font-serif-judul mt-1.5 text-3xl font-semibold text-white sm:text-4xl">{hal.judul}</h1>
		{#if hal.subjudul}
			<p class="mt-2 max-w-2xl text-sm text-[#cdd4df] sm:text-base">
				{hal.subjudul}
			</p>
		{/if}
	</div>
</section>

<section class="bg-[#f7f2ea] py-12 sm:py-16">
	<div class="mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8">
		<div role="group" aria-label="Saring artikel" class="mb-6 flex flex-wrap gap-2">
			{#each kategoriTersedia as k}
				<button
					type="button"
					aria-pressed={saring === k}
					onclick={() => (saring = k)}
					class="btn btn-sm {saring === k ? 'btn-gelap' : 'btn-garis'}"
				>
					{k}
				</button>
			{/each}
		</div>

		{#if daftar.length === 0}
			<div class="max-w-xl rounded-[20px] border border-dashed border-[#b9ae9c] bg-white p-7">
				{#if situs.statusMuat.artikel === 'siap'}
					<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">Belum ada artikel pada kategori ini</h2>
				{/if}
				<p class="mt-1 text-sm text-[#4f5b6d]">
					{situs.teksKosong('artikel', 'Tulisan panduan akan tampil di sini setelah diterbitkan Amanah Cabang.')}
				</p>
			</div>
		{:else}
			<div class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
				{#each daftar as art (art.slug)}
					<a
						href="/artikel/{art.slug}"
						class="kartu-terang group flex flex-col overflow-hidden rounded-[22px] text-[#1a2332] no-underline hover:-translate-y-1"
					>
						{#if art.gambarUrl}
							<div class="aspect-[16/10] overflow-hidden bg-[#efe6d8]">
								<img
									src={art.gambarUrl}
									alt={art.judul}
									loading="lazy"
									class="h-full w-full object-cover transition duration-300 group-hover:scale-105"
								/>
							</div>
						{/if}
						<div class="flex flex-1 flex-col p-5">
							<div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4f5b6d]">
								<span class="font-bold text-[#7d4e21]">{art.kategori}</span>
								{#if art.unggulan}
									<span class="font-bold text-[#7d4e21]">★ Unggulan</span>
								{/if}
								<span class="angka">{formatTanggalSingkat(art.tanggal)}</span>
								<span>{art.waktuBaca}</span>
							</div>
							<h2 class="font-serif-judul mt-2.5 text-lg font-semibold leading-snug text-[#1a2332] group-hover:text-[#7d4e21] transition-colors">
								{art.judul}
							</h2>
							<p class="mt-2 flex-1 text-sm leading-relaxed text-[#4f5b6d]">{art.ringkasan}</p>
							{#if teks.label_baca_artikel}
								<div class="mt-4 border-t border-[#e4dbc9] pt-3 text-xs font-bold text-[#7d4e21]">
									{teks.label_baca_artikel}
								</div>
							{/if}
						</div>
					</a>
				{/each}
			</div>
		{/if}
	</div>
</section>
