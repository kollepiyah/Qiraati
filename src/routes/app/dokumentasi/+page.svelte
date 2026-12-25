<script lang="ts">
	// Galeri & pengelolaan Dokumentasi Kegiatan langsung di dalam /app iQiraati.
	// Pembaca umum dapat melihat seluruh album dan foto; Amanah Cabang dapat menambah, mengedit, dan menghapus.
	import type { AlbumDokumentasi, FotoAlbum } from '#lib/data/konten';
	import { situs } from '#lib/stores/situs.svelte';
	import { amanahApp } from '#lib/stores/amanahApp.svelte';
	import { formatRentangTanggal } from '#lib/utils/tanggal';
	import LembarFormAlbum from '#lib/components/app/LembarFormAlbum.svelte';

	const KATEGORI = ['Semua', 'Pembinaan', 'Tashih', 'Pelatihan', 'Rapat'] as const;

	const idt = $derived(situs.pengaturan.identitas);
	let kategoriAktif = $state<string>('Semua');

	let albumTerbuka = $state<AlbumDokumentasi | null>(null);
	let fotoPerbesar = $state<FotoAlbum | null>(null);

	let formAlbumBuka = $state(false);
	let albumEdit = $state<AlbumDokumentasi | null>(null);
	let konfirmasiHapusSlug = $state('');
	let toast = $state('');
	let timerToast: ReturnType<typeof setTimeout> | null = null;

	const daftarTampil = $derived(
		kategoriAktif === 'Semua'
			? situs.album
			: situs.album.filter((a) => a.kategori === kategoriAktif)
	);

	// Pastikan isi sheet detail selalu sinkron jika album baru saja disunting
	const albumDetailKini = $derived.by(() => {
		if (!albumTerbuka) return null;
		return situs.album.find((a) => a.slug === albumTerbuka?.slug) ?? null;
	});

	function tampilToast(teks: string) {
		toast = teks;
		if (timerToast) clearTimeout(timerToast);
		timerToast = setTimeout(() => {
			toast = '';
		}, 2600);
	}

	function bukaTambahAlbum() {
		albumEdit = null;
		konfirmasiHapusSlug = '';
		formAlbumBuka = true;
	}

	function bukaEditAlbum(alb: AlbumDokumentasi) {
		albumEdit = alb;
		konfirmasiHapusSlug = '';
		formAlbumBuka = true;
	}

	async function hapusAlbum(alb: AlbumDokumentasi) {
		if (konfirmasiHapusSlug !== alb.slug) {
			konfirmasiHapusSlug = alb.slug;
			return;
		}
		konfirmasiHapusSlug = '';
		if (albumTerbuka?.slug === alb.slug) albumTerbuka = null;
		const res = await situs.hapusSatuAlbum(alb.slug);
		tampilToast(
			!res.ok && res.galat
				? `Gagal menghapus: ${res.galat}`
				: `Album dihapus${res.tersinkron ? ' dari Supabase' : ''}.`
		);
	}
</script>

<svelte:head>
	<title>Dokumentasi Kegiatan - {idt.nama_navbar || 'iQiraati'}</title>
</svelte:head>

<div class="mx-auto w-full max-w-[680px]">
	<header
		class="px-4 pb-3.5 text-[#f7f2ea]"
		style="padding-top: calc(env(safe-area-inset-top, 0px) + 16px); background: linear-gradient(180deg, var(--app-kanvas-1) 0%, var(--app-kanvas-2) 100%); border-bottom: 1px solid var(--app-accent-border);"
	>
		<div class="flex items-start justify-between gap-3">
			<div class="min-w-0">
				<a
					href="/app/pengaturan"
					class="mb-1.5 inline-flex items-center gap-1 text-[12px] font-bold text-[#f0cfa9] no-underline"
				>
					<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="m15 18-6-6 6-6" />
					</svg>
					<span>Pengaturan</span>
				</a>
				<h1 class="font-serif-judul m-0 text-[22px] font-bold text-[#f7f2ea]">
					Dokumentasi Kegiatan
				</h1>
			</div>

			{#if amanahApp.aktif}
				<button
					type="button"
					onclick={bukaTambahAlbum}
					class="mt-2 inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-full px-3.5 text-[12.5px] font-bold shadow"
					style="background-color: var(--app-accent); color: var(--app-accent-btn-ink);"
				>
					<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">
						<path d="M12 5v14M5 12h14" />
					</svg>
					<span>Album</span>
				</button>
			{/if}
		</div>
	</header>

	<div class="space-y-3.5 px-3.5 py-3.5 pb-8">
		<div role="group" aria-label="Kategori dokumentasi" class="flex flex-wrap gap-2">
			{#each KATEGORI as kat (kat)}
				<button
					type="button"
					aria-pressed={kategoriAktif === kat}
					onclick={() => (kategoriAktif = kat)}
					class="min-h-[36px] rounded-full px-3.5 text-[12.5px] font-bold transition-colors"
					style="background-color: {kategoriAktif === kat
						? 'var(--app-accent)'
						: 'var(--app-surface)'}; color: {kategoriAktif === kat
						? 'var(--app-accent-btn-ink)'
						: 'var(--app-muted)'}; border: 1px solid {kategoriAktif === kat
						? 'var(--app-accent)'
						: 'var(--app-line)'};"
				>
					{kat}
				</button>
			{/each}
		</div>

		{#if daftarTampil.length === 0}
			<div
				class="rounded-[16px] p-5 text-center text-[13.5px]"
				style="background-color: var(--app-surface); border: 1px dashed var(--app-line-strong); color: var(--app-muted);"
			>
				Belum ada album dokumentasi pada kategori ini.
			</div>
		{:else}
			<div class="space-y-3">
				{#each daftarTampil as alb (alb.slug)}
					<article
						class="overflow-hidden rounded-[16px]"
						style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
					>
						<button
							type="button"
							onclick={() => (albumTerbuka = alb)}
							class="block w-full text-left transition-opacity active:opacity-85"
						>
							<div
								class="relative flex aspect-[16/9] w-full items-center justify-center overflow-hidden"
								style="background: linear-gradient(140deg, var(--app-thumb-1) 0%, var(--app-thumb-2) 100%);"
							>
								{#if alb.sampulUrl}
									<img src={alb.sampulUrl} alt={alb.judul} class="h-full w-full object-cover" loading="lazy" />
								{:else}
									<div class="px-4 text-center text-[#f7f2ea]/85">
										<strong class="block text-[13px]">Foto belum diunggah</strong>
										<span class="angka text-[11.5px] opacity-80">{alb.foto.length} foto</span>
									</div>
								{/if}
								<span
									class="angka absolute right-2.5 bottom-2.5 rounded-full bg-[#0f1724]/80 px-2.5 py-0.5 text-[11px] font-bold text-[#f7f2ea]"
								>
									{alb.foto.length} foto
								</span>
							</div>

							<div class="space-y-1.5 p-3.5">
								<div class="flex flex-wrap items-center gap-2 text-[11.5px]">
									<span
										class="rounded-[6px] px-2 py-0.5 font-bold"
										style="background-color: var(--app-lencana-bg); color: var(--app-lencana-ink);"
									>
										{alb.kategori}
									</span>
									<span class="angka" style="color: var(--app-muted);">
										{formatRentangTanggal(alb.tanggalMulai, alb.tanggalAkhir)}
									</span>
								</div>
								<h2 class="font-serif-judul m-0 text-[16px] leading-snug font-bold" style="color: var(--app-ink);">
									{alb.judul}
								</h2>
								{#if alb.tempat}
									<p class="m-0 text-[12px]" style="color: var(--app-muted);">{alb.tempat}</p>
								{/if}
								{#if alb.ringkasan}
									<p class="m-0 line-clamp-2 text-[12.5px] leading-relaxed" style="color: var(--app-muted);">
										{alb.ringkasan}
									</p>
								{/if}
							</div>
						</button>

						{#if amanahApp.aktif}
							<div
								class="flex items-center gap-2 px-3.5 py-2.5"
								style="border-top: 1px solid var(--app-line);"
							>
								<button
									type="button"
									onclick={() => bukaEditAlbum(alb)}
									class="min-h-[36px] flex-1 rounded-[10px] text-[12.5px] font-bold"
									style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
								>
									Edit Album
								</button>
								<button
									type="button"
									onclick={() => hapusAlbum(alb)}
									class="min-h-[36px] flex-1 rounded-[10px] text-[12.5px] font-bold"
									style={konfirmasiHapusSlug === alb.slug
										? 'background-color: #be123c; color: #ffffff;'
										: 'background-color: rgba(225, 29, 72, 0.12); border: 1px solid rgba(225, 29, 72, 0.32); color: #f43f5e;'}
								>
									{konfirmasiHapusSlug === alb.slug ? 'Yakin Hapus?' : 'Hapus'}
								</button>
							</div>
						{/if}
					</article>
				{/each}
			</div>
		{/if}
	</div>

	<!-- Lembar Galeri Detail Album -->
	{#if albumDetailKini}
		<div
			role="dialog"
			aria-modal="true"
			aria-label="Rincian album {albumDetailKini.judul}"
			tabindex="-1"
			class="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
		>
			<button
				type="button"
				aria-label="Tutup galeri album"
				onclick={() => (albumTerbuka = null)}
				class="fixed inset-0 border-0 p-0"
				style="background-color: var(--app-sheet-backdrop);"
			></button>

			<div
				class="relative z-10 flex max-h-[88dvh] w-full max-w-[600px] flex-col overflow-hidden rounded-t-[24px] sm:rounded-[24px]"
				style="background-color: var(--app-sheet-bg); border: 1px solid var(--app-accent-border);"
			>
				<div
					class="flex items-start justify-between gap-2 px-4 py-3"
					style="border-bottom: 1px solid var(--app-line);"
				>
					<div class="min-w-0">
						<h2 class="font-serif-judul m-0 text-[17px] leading-snug font-bold" style="color: var(--app-ink);">
							{albumDetailKini.judul}
						</h2>
						<p class="angka m-0 mt-0.5 text-[12px]" style="color: var(--app-muted);">
							{formatRentangTanggal(albumDetailKini.tanggalMulai, albumDetailKini.tanggalAkhir)}
							{#if albumDetailKini.tempat}
								· {albumDetailKini.tempat}
							{/if}
						</p>
					</div>
					<button
						type="button"
						onclick={() => (albumTerbuka = null)}
						aria-label="Tutup galeri"
						class="inline-flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full text-lg"
						style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-ink);"
					>
						&times;
					</button>
				</div>

				<div
					class="flex-1 space-y-3 overflow-y-auto px-4 py-3.5"
					style="padding-bottom: max(1.5rem, env(safe-area-inset-bottom, 0px));"
				>
					{#if albumDetailKini.ringkasan}
						<p class="m-0 text-[13px] leading-relaxed" style="color: var(--app-muted);">
							{albumDetailKini.ringkasan}
						</p>
					{/if}

					{#if albumDetailKini.foto.length === 0}
						<p
							class="m-0 rounded-[14px] p-4 text-center text-[13px]"
							style="background-color: var(--app-surface); border: 1px dashed var(--app-line-strong); color: var(--app-muted);"
						>
							Belum ada foto di dalam album ini.
						</p>
					{:else}
						<div class="space-y-3">
							{#each albumDetailKini.foto as f (f.id)}
								<figure
									class="m-0 overflow-hidden rounded-[14px]"
									style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
								>
									{#if f.url}
										<button
											type="button"
											onclick={() => (fotoPerbesar = f)}
											class="block w-full border-0 bg-transparent p-0"
										>
											<img
												src={f.url}
												alt={f.keterangan}
												class="max-h-[340px] w-full object-cover"
												loading="lazy"
											/>
										</button>
									{:else}
										<div
											class="flex aspect-[16/10] items-center justify-center text-[12.5px]"
											style="background-color: var(--app-surface-alt); color: var(--app-muted);"
										>
											Foto belum diunggah
										</div>
									{/if}
									{#if f.keterangan}
										<figcaption class="px-3 py-2 text-[12.5px]" style="color: var(--app-ink);">
											{f.keterangan}
										</figcaption>
									{/if}
								</figure>
							{/each}
						</div>
					{/if}

					{#if amanahApp.aktif}
						<button
							type="button"
							onclick={() => {
								const target = albumDetailKini;
								if (target) bukaEditAlbum(target);
							}}
							class="min-h-[42px] w-full rounded-[12px] text-[13px] font-bold"
							style="background-color: var(--app-accent); color: var(--app-accent-btn-ink);"
						>
							Edit Album &amp; Foto
						</button>
					{/if}
				</div>
			</div>
		</div>
	{/if}

	<!-- Lightbox Perbesar Foto -->
	{#if fotoPerbesar && fotoPerbesar.url}
		<div
			role="dialog"
			aria-modal="true"
			aria-label="Pratinjau foto"
			tabindex="-1"
			class="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-black/90 p-4"
		>
			<button
				type="button"
				aria-label="Tutup pratinjau foto"
				onclick={() => (fotoPerbesar = null)}
				class="fixed top-4 right-4 inline-flex h-[44px] w-[44px] items-center justify-center rounded-full bg-white/15 text-xl text-white"
				style="top: max(1rem, env(safe-area-inset-top, 1rem));"
			>
				&times;
			</button>
			<img
				src={fotoPerbesar.url}
				alt={fotoPerbesar.keterangan}
				class="max-h-[78dvh] max-w-full rounded-xl object-contain"
			/>
			{#if fotoPerbesar.keterangan}
				<p class="mt-3 max-w-md text-center text-[13px] text-white/90">
					{fotoPerbesar.keterangan}
				</p>
			{/if}
		</div>
	{/if}

	<LembarFormAlbum
		terbuka={formAlbumBuka}
		{albumEdit}
		onTutup={() => (formAlbumBuka = false)}
		onSelesai={(pesan) => {
			formAlbumBuka = false;
			tampilToast(pesan);
		}}
	/>

	{#if toast}
		<div
			role="status"
			aria-live="polite"
			class="fixed bottom-24 left-1/2 z-[75] -translate-x-1/2 rounded-full bg-[#141c28] px-4 py-2 text-xs font-bold text-[#f7f2ea] shadow-xl"
			style="border: 1px solid rgba(229, 188, 145, 0.35);"
		>
			{toast}
		</div>
	{/if}
</div>
