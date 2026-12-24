<script lang="ts">
	// Daftar Artikel & Kajian di dalam aplikasi /app i-Qiraati (tema Qahwa Gelap/Terang).
	import { situs } from '#lib/stores/situs.svelte';
	import { formatTanggalSingkat } from '#lib/utils/tanggal';

	const idt = $derived(situs.pengaturan.identitas);
	const semuaTerbit = $derived(situs.artikel.filter((a) => a.status === 'terbit'));

	const daftarKategori = $derived.by(() => {
		const unik = new Set<string>();
		for (const a of semuaTerbit) {
			if (a.kategori) unik.add(a.kategori);
		}
		return ['Semua', ...unik];
	});

	let kategoriAktif = $state('Semua');
	let cari = $state('');

	const daftarTampil = $derived.by(() => {
		const q = cari.trim().toLowerCase();
		return semuaTerbit.filter((a) => {
			if (kategoriAktif !== 'Semua' && a.kategori !== kategoriAktif) return false;
			if (!q) return true;
			return (
				a.judul.toLowerCase().includes(q) ||
				a.ringkasan.toLowerCase().includes(q) ||
				a.kategori.toLowerCase().includes(q)
			);
		});
	});
</script>

<svelte:head>
	<title>Artikel &amp; Kajian - {idt.nama_navbar || 'i-Qiraati'}</title>
</svelte:head>

<div class="mx-auto w-full max-w-[680px]">
	<header
		class="px-4 pb-3.5 text-[#f7f2ea]"
		style="padding-top: calc(env(safe-area-inset-top, 0px) + 16px); background: linear-gradient(180deg, var(--app-kanvas-1) 0%, var(--app-kanvas-2) 100%); border-bottom: 1px solid var(--app-accent-border);"
	>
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
	</header>

	<div class="space-y-3.5 px-3.5 py-3.5 pb-6">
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
				Belum ada artikel yang cocok dengan pencarian Anda.
			</div>
		{:else}
			<div
				class="overflow-hidden rounded-[16px] px-3.5"
				style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
			>
				{#each daftarTampil as art, idx (art.slug)}
					<a
						href="/app/artikel/{art.slug}"
						class="flex w-full items-start justify-between gap-3 py-3.5 text-left no-underline transition-opacity active:opacity-80"
						style={idx > 0 ? 'border-top: 1px solid var(--app-line);' : ''}
					>
						<div class="min-w-0 flex-1">
							<span
								class="mb-1.5 inline-block rounded-[6px] px-2 py-0.5 text-[10.7px] font-bold"
								style="background-color: {idx % 2 === 0 ? 'var(--app-lencana-bg)' : 'var(--app-lencana-alt-bg)'}; color: {idx % 2 === 0 ? 'var(--app-lencana-ink)' : 'var(--app-lencana-alt-ink)'};"
							>
								{art.kategori}
							</span>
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
				{/each}
			</div>
		{/if}
	</div>
</div>
