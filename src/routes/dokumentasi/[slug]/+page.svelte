<script lang="ts">
	import { page } from '$app/state';
	import { situs } from '#lib/stores/situs.svelte';
	import { gerakCepat } from '#lib/utils/animasi';
	import { formatRentangTanggal } from '#lib/utils/tanggal';
	import LatarBintang from '#lib/components/LatarBintang.svelte';

	let indeksAktif = $state<number | null>(null);
	let bingkaiEl = $state<HTMLElement | null>(null);
	let sentuhX = 0;

	const idt = $derived(situs.pengaturan.identitas);
	const album = $derived(situs.album.find((a) => a.slug === page.params.slug) ?? null);
	const fotoAktif = $derived(album && indeksAktif !== null ? album.foto[indeksAktif] ?? null : null);

	const warnaMap: Record<string, string> = {
		tembaga: 'bg-[#e8d4bc] text-[#1a2332]',
		cokelat: 'bg-[#6b4423] text-[#fbf6ee]',
		midnight: 'bg-[#223045] text-[#f7f2ea]',
		slate: 'bg-[#334155] text-[#f7f2ea]',
		krem: 'bg-[#efe6d8] text-[#1a2332]',
		pasir: 'bg-[#ddd3c2] text-[#1a2332]'
	};
	const rasioMap: Record<string, string> = {
		'16-10': 'aspect-[16/10]',
		'4-3': 'aspect-[4/3]',
		'3-4': 'aspect-[3/4]',
		'5-4': 'aspect-[5/4]',
		'1-1': 'aspect-square'
	};

	function geser(langkah: number) {
		if (!album || indeksAktif === null) return;
		const baru = indeksAktif + langkah;
		if (baru < 0 || baru >= album.foto.length) return;
		indeksAktif = baru;
		requestAnimationFrame(() => {
			if (bingkaiEl) gerakCepat(bingkaiEl, { x: [langkah > 0 ? 36 : -36, 0], opacity: [0.35, 1] }, 0.22);
		});
	}

	$effect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (indeksAktif === null) return;
			if (e.key === 'Escape') indeksAktif = null;
			else if (e.key === 'ArrowRight') geser(1);
			else if (e.key === 'ArrowLeft') geser(-1);
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	});
</script>

<svelte:head>
	<title>{album ? album.judul : 'Album tidak ditemukan'} - {idt.nama_situs}</title>
</svelte:head>

<section class="relative overflow-hidden border-b border-[#e5bc91]/18 bg-gradient-to-b from-[#243145] via-[#1a2332] to-[#111824] pt-28 pb-10 text-[#f7f2ea] sm:pt-32 sm:pb-12">
	<LatarBintang varian="seksi" tampilWatermark={false} />
	<div class="relative z-10 mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8">
		<a href="/dokumentasi" class="inline-flex min-h-[40px] items-center gap-1.5 text-xs sm:text-sm font-bold text-[#e5bc91] no-underline hover:text-white">
			‹ Kembali ke daftar album
		</a>
		{#if album}
			<div class="mt-2 flex flex-wrap gap-x-3 text-xs text-[#cdd4df]">
				<span class="font-bold text-[#e5bc91]">{album.kategori}</span>
				<span class="angka">{formatRentangTanggal(album.tanggalMulai, album.tanggalAkhir)}</span>
				<span>{album.tempat}</span>
			</div>
			<h1 class="font-serif-judul mt-1.5 text-3xl font-semibold text-white sm:text-4xl">{album.judul}</h1>
			<p class="mt-2 max-w-2xl text-sm text-[#cdd4df]">{album.ringkasan}</p>
		{:else}
			<h1 class="font-serif-judul mt-2 text-3xl font-semibold text-white">Album belum tersedia</h1>
		{/if}
	</div>
</section>

<section class="bg-[#f7f2ea] py-12 sm:py-16">
	<div class="mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8">
		{#if !album}
			<div class="max-w-lg rounded-[20px] border border-dashed border-[#b9ae9c] bg-white p-7">
				<p class="text-sm text-[#4f5b6d]">Album yang Anda cari tidak ditemukan atau belum diterbitkan.</p>
				<div class="mt-4"><a href="/dokumentasi" class="btn btn-sm btn-gelap">Lihat daftar album</a></div>
			</div>
		{:else}
			<p class="mb-5 text-xs sm:text-sm text-[#4f5b6d]">
				Ketuk salah satu foto untuk membuka layar penuh. Gunakan tombol panah atau usap kiri/kanan untuk berpindah foto.
			</p>
			<div class="grid grid-cols-1 items-start gap-5 sm:grid-cols-2 lg:grid-cols-3">
				{#each album.foto as ft, idx (ft.id)}
					<button
						type="button"
						onclick={() => (indeksAktif = idx)}
						class="kartu-terang flex w-full flex-col overflow-hidden rounded-[20px] p-0 text-left hover:-translate-y-1 {ft.lebar ? 'sm:col-span-2' : ''}"
					>
						{#if ft.url}
							<img src={ft.url} alt={ft.keterangan} loading="lazy" class="w-full object-cover {rasioMap[ft.rasio] ?? 'aspect-[16/10]'}" />
						{:else}
							<div class="flex w-full flex-col items-center justify-center p-6 text-center {rasioMap[ft.rasio] ?? 'aspect-[16/10]'} {warnaMap[ft.warnaContoh] ?? warnaMap.tembaga}">
								<strong class="text-sm font-bold">Foto belum diunggah</strong>
								<span class="text-xs opacity-85">Foto {idx + 1} dari {album.foto.length}</span>
							</div>
						{/if}
						<span class="block p-3.5 text-xs sm:text-sm text-[#4f5b6d]">{ft.keterangan}</span>
					</button>
				{/each}
			</div>
		{/if}
	</div>
</section>

<!-- Penampil foto fullscreen -->
{#if album && fotoAktif && indeksAktif !== null}
	<div
		role="dialog"
		aria-modal="true"
		aria-label="Penampil foto dokumentasi"
		tabindex="-1"
		class="fixed inset-0 z-[120] grid grid-rows-[auto_1fr_auto] bg-[#0e141f] text-[#f7f2ea]"
	>
		<div class="flex items-center justify-between border-b border-[#e5bc91]/16 px-4 py-3 sm:px-6">
			<span class="text-xs sm:text-sm font-bold text-[#e5bc91]">
				Foto {indeksAktif + 1} dari {album.foto.length}
			</span>
			<button type="button" onclick={() => (indeksAktif = null)} class="btn btn-sm btn-kaca">Tutup</button>
		</div>

		<div
			role="region"
			aria-label="Area geser foto"
			class="grid place-items-center overflow-hidden p-4 sm:p-8"
			onpointerdown={(e) => (sentuhX = e.clientX)}
			onpointerup={(e) => {
				const dx = e.clientX - sentuhX;
				if (Math.abs(dx) >= 44) geser(dx < 0 ? 1 : -1);
			}}
		>
			<div bind:this={bingkaiEl} class="w-full max-w-3xl">
				{#if fotoAktif.url}
					<img src={fotoAktif.url} alt={fotoAktif.keterangan} class="mx-auto max-h-[65dvh] w-auto rounded-2xl object-contain" />
				{:else}
					<div class="mx-auto flex max-h-[62dvh] flex-col items-center justify-center rounded-2xl p-8 text-center {rasioMap[fotoAktif.rasio] ?? 'aspect-[16/10]'} {warnaMap[fotoAktif.warnaContoh] ?? warnaMap.tembaga}">
						<strong class="text-base font-bold">Foto belum diunggah</strong>
						<span class="text-sm opacity-85">Foto {indeksAktif + 1} dari {album.foto.length}</span>
					</div>
				{/if}
			</div>
		</div>

		<div class="flex flex-wrap items-center justify-between gap-3 border-t border-[#e5bc91]/16 px-4 py-3.5 sm:px-6">
			<p class="max-w-xl text-xs sm:text-sm text-[#cdd4df]">{fotoAktif.keterangan}</p>
			<div class="flex gap-2">
				<button type="button" disabled={indeksAktif <= 0} onclick={() => geser(-1)} class="btn btn-sm btn-kaca">
					Sebelumnya
				</button>
				<button
					type="button"
					disabled={indeksAktif >= album.foto.length - 1}
					onclick={() => geser(1)}
					class="btn btn-sm btn-kaca"
				>
					Berikutnya
				</button>
			</div>
		</div>
	</div>
{/if}
