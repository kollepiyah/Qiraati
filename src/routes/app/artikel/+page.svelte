<script lang="ts">
	// Daftar Artikel & Kajian di dalam aplikasi /app iQiraati (tema Qahwa Gelap/Terang).
	// Pembaca umum hanya melihat artikel terbit; Amanah Cabang dapat menulis, menyunting draf, dan menghapus langsung.
	import type { ArtikelItem } from '#lib/data/konten';
	import { situs } from '#lib/stores/situs.svelte';
	import { amanahApp } from '#lib/stores/amanahApp.svelte';
	import { formatTanggalSingkat } from '#lib/utils/tanggal';
	import LembarFormArtikel from '#lib/components/app/LembarFormArtikel.svelte';

	const idt = $derived(situs.pengaturan.identitas);
	const sumberArtikel = $derived(
		amanahApp.aktif
			? situs.artikel
			: situs.artikel.filter((a) => a.status === 'terbit')
	);

	const daftarKategori = $derived.by(() => {
		const unik = new Set<string>();
		for (const a of sumberArtikel) {
			if (a.kategori) unik.add(a.kategori);
		}
		return ['Semua', ...unik];
	});

	let kategoriAktif = $state('Semua');
	let filterStatus = $state<'semua' | 'terbit' | 'draf'>('semua');
	let cari = $state('');

	let formBuka = $state(false);
	let artikelEdit = $state<ArtikelItem | null>(null);
	let konfirmasiHapusSlug = $state('');
	let toast = $state('');
	let timerToast: ReturnType<typeof setTimeout> | null = null;

	const daftarTampil = $derived.by(() => {
		const q = cari.trim().toLowerCase();
		return sumberArtikel.filter((a) => {
			if (amanahApp.aktif && filterStatus !== 'semua' && a.status !== filterStatus) return false;
			if (kategoriAktif !== 'Semua' && a.kategori !== kategoriAktif) return false;
			if (!q) return true;
			return (
				a.judul.toLowerCase().includes(q) ||
				a.ringkasan.toLowerCase().includes(q) ||
				a.kategori.toLowerCase().includes(q)
			);
		});
	});

	function tampilToast(teks: string) {
		toast = teks;
		if (timerToast) clearTimeout(timerToast);
		timerToast = setTimeout(() => {
			toast = '';
		}, 2600);
	}

	function bukaTulisBaru() {
		artikelEdit = null;
		konfirmasiHapusSlug = '';
		formBuka = true;
	}

	function bukaEdit(art: ArtikelItem) {
		artikelEdit = art;
		konfirmasiHapusSlug = '';
		formBuka = true;
	}

	async function hapusArtikel(art: ArtikelItem) {
		if (konfirmasiHapusSlug !== art.slug) {
			konfirmasiHapusSlug = art.slug;
			return;
		}
		konfirmasiHapusSlug = '';
		const res = await situs.hapusSatuArtikel({ id: art.id, slug: art.slug });
		tampilToast(
			!res.ok && res.galat
				? `Gagal menghapus: ${res.galat}`
				: `Artikel dihapus${res.tersinkron ? ' dari Supabase' : ''}.`
		);
	}
</script>

<svelte:head>
	<title>Artikel &amp; Kajian - {idt.nama_navbar || 'iQiraati'}</title>
</svelte:head>

<div class="w-full">
	<header class="app-kanvas app-kepala">
		<div class="mx-auto w-full max-w-[680px] px-4 pb-3.5">
			<div class="flex items-start justify-between gap-3">
				<div class="min-w-0">
					<span
						class="inline-block rounded-[6px] px-2 py-0.5 text-[11px] font-bold"
						style="background-color: rgba(255, 255, 255, 0.14); color: #f0cfa9;"
					>
						Literasi Cabang
					</span>
					<h1 class="font-serif-judul m-0 mt-1.5 text-[22px] font-bold text-[#f7f2ea]">
						Artikel &amp; Kajian
					</h1>
					<p class="m-0 mt-0.5 text-[12.5px] text-[#f7f2ea]/80">
						Kajian metode Qiraati, lima pilar program, dan panduan guru.
					</p>
				</div>

				{#if amanahApp.aktif}
					<button
						type="button"
						onclick={bukaTulisBaru}
						class="mt-1 inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-full px-3.5 text-[12.5px] font-bold shadow"
						style="background-color: var(--app-accent); color: var(--app-accent-btn-ink);"
					>
						<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">
							<path d="M12 5v14M5 12h14" />
						</svg>
						<span>Tulis</span>
					</button>
				{/if}
			</div>
		</div>
	</header>

	<div class="mx-auto w-full max-w-[680px] space-y-3.5 px-3.5 py-3.5 pb-6">
		<!-- Pencarian & kategori -->
		<div class="relative flex items-center">
			<svg
				class="pointer-events-none absolute left-3.5 h-4 w-4"
				style="color: var(--app-search-placeholder);"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
			>
				<circle cx="11" cy="11" r="7.5" />
				<path d="m20 20-3.8-3.8" />
			</svg>
			<input
				type="search"
				bind:value={cari}
				placeholder="Cari judul atau topik artikel..."
				aria-label="Cari artikel"
				class="h-[42px] w-full rounded-[12px] pr-4 pl-10 text-[13.5px] outline-none"
				style="background-color: var(--app-search-bg); border: 1px solid var(--app-search-border); color: var(--app-search-ink);"
			/>
		</div>

		{#if amanahApp.aktif}
			<div
				role="group"
				aria-label="Filter status artikel"
				class="grid grid-cols-3 gap-1.5 rounded-[12px] p-1"
				style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
			>
				{#each [
					{ id: 'semua', label: 'Semua' },
					{ id: 'terbit', label: 'Terbit' },
					{ id: 'draf', label: 'Draf' }
				] as st (st.id)}
					<button
						type="button"
						aria-pressed={filterStatus === st.id}
						onclick={() => (filterStatus = st.id as 'semua' | 'terbit' | 'draf')}
						class="min-h-[34px] rounded-[9px] text-[12px] font-bold"
						style="background-color: {filterStatus === st.id
							? 'var(--app-accent)'
							: 'transparent'}; color: {filterStatus === st.id
							? 'var(--app-accent-btn-ink)'
							: 'var(--app-muted)'};"
					>
						{st.label}
					</button>
				{/each}
			</div>
		{/if}

		<div role="group" aria-label="Kategori artikel" class="flex flex-wrap gap-2">
			{#each daftarKategori as kat (kat)}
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
				style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-muted);"
			>
				{sumberArtikel.length === 0
					? situs.teksKosong('artikel', 'Belum ada artikel.')
					: 'Belum ada artikel yang cocok dengan pencarian Anda.'}
			</div>
		{:else}
			<div
				class="overflow-hidden rounded-[16px] px-3.5"
				style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
			>
				{#each daftarTampil as art, idx (art.slug)}
					<div
						class="py-3.5"
						style={idx > 0 ? 'border-top: 1px solid var(--app-line);' : ''}
					>
						<a
							href="/app/artikel/{art.slug}"
							class="flex w-full items-start justify-between gap-3 text-left no-underline transition-opacity active:opacity-80"
						>
							<div class="min-w-0 flex-1">
								<div class="mb-1.5 flex flex-wrap items-center gap-1.5">
									<span
										class="inline-block rounded-[6px] px-2 py-0.5 text-[10.7px] font-bold"
										style="background-color: {idx % 2 === 0 ? 'var(--app-lencana-bg)' : 'var(--app-lencana-alt-bg)'}; color: {idx % 2 === 0 ? 'var(--app-lencana-ink)' : 'var(--app-lencana-alt-ink)'};"
									>
										{art.kategori}
									</span>
									{#if art.status === 'draf'}
										<span
											class="inline-block rounded-[6px] px-2 py-0.5 text-[10.5px] font-bold"
											style="background-color: rgba(197, 143, 92, 0.2); color: var(--app-accent-teks);"
										>
											Draf
										</span>
									{/if}
								</div>
								<h2 class="m-0 line-clamp-3 text-[14.5px] leading-[1.38] font-bold" style="color: var(--app-ink);">
									{art.judul}
								</h2>
								<p class="m-0 mt-1 line-clamp-2 text-[12.2px] leading-snug" style="color: var(--app-muted);">
									{art.ringkasan}
								</p>
								<p class="angka m-0 mt-1.5 text-[11.5px]" style="color: var(--app-muted-2);">
									{formatTanggalSingkat(art.tanggal)} · {art.waktuBaca}
								</p>
							</div>

							<div
								class="relative flex h-[72px] w-[88px] shrink-0 items-center justify-center overflow-hidden rounded-[11px]"
								style="background: linear-gradient(140deg, var(--app-thumb-1) 0%, var(--app-thumb-2) 100%); border: 1px solid var(--app-accent-border);"
								aria-hidden="true"
							>
								{#if art.gambarUrl}
									<img src={art.gambarUrl} alt="" class="h-full w-full object-cover" loading="lazy" />
								{:else if idx === 0}
									<img src={idt.logo_url || '/img/logo-192.png'} alt="" width="44" height="44" class="h-11 w-11 object-contain opacity-90" />
								{:else}
									<span class="arab text-[18px] leading-none text-[#f2d4b0]">قِرَاءَتِي</span>
								{/if}
							</div>
						</a>

						{#if amanahApp.aktif}
							<div class="mt-2.5 flex items-center gap-2">
								<button
									type="button"
									onclick={() => bukaEdit(art)}
									class="min-h-[34px] rounded-[9px] px-3 text-[12px] font-bold"
									style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
								>
									Edit
								</button>
								<button
									type="button"
									onclick={() => hapusArtikel(art)}
									class="min-h-[34px] rounded-[9px] px-3 text-[12px] font-bold"
									style={konfirmasiHapusSlug === art.slug
										? 'background-color: #be123c; color: #ffffff;'
										: 'background-color: rgba(225, 29, 72, 0.12); border: 1px solid rgba(225, 29, 72, 0.32); color: #f43f5e;'}
								>
									{konfirmasiHapusSlug === art.slug ? 'Yakin Hapus?' : 'Hapus'}
								</button>
							</div>
						{/if}
					</div>
				{/each}
			</div>
		{/if}
	</div>

	<LembarFormArtikel
		terbuka={formBuka}
		{artikelEdit}
		onTutup={(adaDraf) => {
			formBuka = false;
			if (adaDraf) tampilToast('Tulisan disimpan sebagai draf di perangkat ini.');
		}}
		onSelesai={({ pesan }) => {
			formBuka = false;
			tampilToast(pesan);
		}}
	/>

	{#if toast}
		<div
			role="status"
			aria-live="polite"
			class="fixed bottom-[calc(var(--app-dok)+14px)] left-1/2 z-[70] -translate-x-1/2 rounded-full bg-[#141c28] px-4 py-2 text-xs font-bold text-[#f7f2ea] shadow-xl"
			style="border: 1px solid rgba(229, 188, 145, 0.35);"
		>
			{toast}
		</div>
	{/if}
</div>
