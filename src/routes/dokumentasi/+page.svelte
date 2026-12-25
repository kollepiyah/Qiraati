<script lang="ts">
	import { situs } from '#lib/stores/situs.svelte';
	import { labelJumlahFoto, sampulAlbum } from '#lib/utils/album';
	import { formatRentangTanggal } from '#lib/utils/tanggal';
	import LatarBintang from '#lib/components/LatarBintang.svelte';

	const KATEGORI = ['Semua', 'Pembinaan', 'Tashih', 'Pelatihan', 'Rapat'] as const;
	let saring = $state<string>('Semua');

	const idt = $derived(situs.pengaturan.identitas);
	const hal = $derived(situs.pengaturan.halaman_lain.dokumentasi);
	const daftar = $derived(
		saring === 'Semua' ? situs.album : situs.album.filter((a) => a.kategori === saring)
	);

	const warnaMap: Record<string, string> = {
		tembaga: 'bg-[#e8d4bc] text-[#1a2332]',
		cokelat: 'bg-[#6b4423] text-[#fbf6ee]',
		midnight: 'bg-[#223045] text-[#f7f2ea]',
		slate: 'bg-[#334155] text-[#f7f2ea]',
		krem: 'bg-[#efe6d8] text-[#1a2332]',
		pasir: 'bg-[#ddd3c2] text-[#1a2332]'
	};
</script>

<svelte:head>
	<title>Dokumentasi Kegiatan - {idt.nama_situs}</title>
</svelte:head>

<section class="relative overflow-hidden border-b border-[#e5bc91]/18 bg-gradient-to-b from-[#243145] via-[#1a2332] to-[#111824] pt-28 pb-10 text-[#f7f2ea] sm:pt-32 sm:pb-12">
	<LatarBintang varian="seksi" tampilWatermark={false} />
	<div class="relative z-10 mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8">
		{#if hal.label}
			<div class="text-xs font-bold text-[#e5bc91]">{hal.label}</div>
		{/if}
		<h1 class="font-serif-judul mt-1.5 text-3xl font-semibold text-white sm:text-4xl">
			{hal.judul}
		</h1>
		{#if hal.subjudul}
			<p class="mt-2 max-w-2xl text-sm text-[#cdd4df] sm:text-base">
				{hal.subjudul}
			</p>
		{/if}
	</div>
</section>

<section class="bg-[#f7f2ea] py-12 sm:py-16">
	<div class="mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8">
		<div role="group" aria-label="Saring album kegiatan" class="mb-6 flex flex-wrap gap-2">
			{#each KATEGORI as k}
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
				{#if situs.statusMuat.album === 'siap'}
					<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">Belum ada album pada kategori ini</h2>
				{/if}
				<p class="mt-1 text-sm text-[#4f5b6d]">
					{situs.teksKosong('album', 'Album foto kegiatan akan tampil setelah diunggah Amanah Cabang.')}
				</p>
			</div>
		{:else}
			<div class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
				{#each daftar as alb (alb.slug)}
					<a
						href="/dokumentasi/{alb.slug}"
						class="kartu-terang group flex flex-col overflow-hidden rounded-[22px] text-[#1a2332] no-underline hover:-translate-y-1"
					>
						{#if sampulAlbum(alb)}
							<div class="aspect-[16/10] overflow-hidden bg-[#efe6d8]">
								<img src={sampulAlbum(alb)} alt={alb.judul} loading="lazy" class="h-full w-full object-cover" />
							</div>
						{:else}
							<div class="flex aspect-[16/10] flex-col items-center justify-center p-4 text-center {warnaMap[alb.warnaSampul] ?? warnaMap.tembaga}">
								<strong class="text-sm font-bold">{labelJumlahFoto(alb)}</strong>
							</div>
						{/if}
						<div class="flex flex-1 flex-col p-5">
							<div class="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#4f5b6d]">
								<span class="font-bold text-[#7d4e21]">{alb.kategori}</span>
								<span class="angka">{formatRentangTanggal(alb.tanggalMulai, alb.tanggalAkhir)}</span>
							</div>
							<h2 class="font-serif-judul mt-2 text-lg font-semibold leading-snug text-[#1a2332] group-hover:text-[#7d4e21] transition-colors">
								{alb.judul}
							</h2>
							<p class="mt-1.5 text-sm text-[#4f5b6d]">{alb.ringkasan}</p>
						</div>
					</a>
				{/each}
			</div>
		{/if}
	</div>
</section>
