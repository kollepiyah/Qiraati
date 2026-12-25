<script lang="ts">
	// Layar penuh baca artikel di dalam aplikasi /app iQiraati (tema Qahwa Gelap/Terang).
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import { situs } from '#lib/stores/situs.svelte';
	import { amanahApp } from '#lib/stores/amanahApp.svelte';
	import { gantiAlamat } from '#lib/stores/langkahKembali.svelte';
	import LembarFormArtikel from '#lib/components/app/LembarFormArtikel.svelte';
	import { formatTanggalSingkat } from '#lib/utils/tanggal';
	import {
		artikelKeHtml,
		estimasiBacaMenit,
		normalisasiReferensi,
		sanitizeHtml
	} from '#lib/utils/artikel';
	import { urlAman } from '#lib/utils/keamanan';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let toast = $state('');
	let timerToast: ReturnType<typeof setTimeout> | null = null;
	let formEditBuka = $state(false);

	const idt = $derived(situs.pengaturan.identitas);
	const art = $derived(
		situs.artikel.find(
			(a) => a.slug === page.params.slug && (amanahApp.aktif || a.status === 'terbit')
		) ?? data.artikel
	);
	const lainnya = $derived(
		situs.artikel.filter((a) => a.status === 'terbit' && a.slug !== page.params.slug).slice(0, 3)
	);
	const isiAman = $derived(art ? sanitizeHtml(artikelKeHtml(art)) : '');
	const menitBaca = $derived(art ? estimasiBacaMenit(isiAman) : 1);
	const referensiList = $derived(art ? normalisasiReferensi(art.referensi) : []);
	const sampulAman = $derived(
		art?.gambarUrl
			? urlAman(art.gambarUrl, { izinkanRelatif: true, izinkanDataGambar: true })
			: ''
	);

	function tampilkanToast(teks: string) {
		toast = teks;
		if (timerToast) clearTimeout(timerToast);
		timerToast = setTimeout(() => {
			toast = '';
		}, 2200);
	}

	async function bagikan() {
		if (!browser || !art) return;
		const url = window.location.href;
		if (typeof navigator.share === 'function') {
			try {
				await navigator.share({
					title: art.judul,
					text: art.ringkasan || idt.deskripsi_seo,
					url
				});
				return;
			} catch (err) {
				if (err instanceof Error && err.name === 'AbortError') return;
			}
		}
		try {
			await navigator.clipboard.writeText(url);
			tampilkanToast('Tautan artikel tersalin');
		} catch {
			tampilkanToast('Salin tautan dari bilah alamat');
		}
	}
</script>

<svelte:head>
	<title>{art ? art.judul : 'Artikel & Kajian'} - {idt.nama_navbar || 'iQiraati'}</title>
</svelte:head>

<div class="flex min-h-dvh w-full flex-col">
	<header
		class="sticky top-0 z-20"
		style="padding-top: env(safe-area-inset-top, 0px); background-color: var(--app-surface); border-bottom: 1px solid var(--app-line);"
	>
		<div class="app-pita flex h-[54px] items-center justify-between gap-2" style="--tepi: 0.625rem;">
		<a
			href="/app/artikel"
			aria-label="Kembali ke daftar artikel"
			class="inline-flex h-[44px] w-[44px] items-center justify-center rounded-full no-underline"
			style="color: var(--app-ink);"
		>
			<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
				<path d="m15 18-6-6 6-6" />
			</svg>
		</a>

		<span class="truncate text-[14.5px] font-bold" style="color: var(--app-ink);">
			Artikel &amp; Kajian
		</span>

		<div class="flex shrink-0 items-center gap-0.5">
			{#if amanahApp.aktif && art}
				<button
					type="button"
					onclick={() => (formEditBuka = true)}
					aria-label="Edit artikel"
					class="inline-flex h-[44px] w-[44px] items-center justify-center rounded-full"
					style="color: var(--app-accent-teks);"
				>
					<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M12 20h9" />
						<path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
					</svg>
				</button>
			{/if}

			<button
				type="button"
				onclick={bagikan}
				aria-label="Bagikan artikel"
				class="inline-flex h-[44px] w-[44px] items-center justify-center rounded-full"
				style="color: var(--app-ink);"
			>
				<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<circle cx="18" cy="5" r="3" />
					<circle cx="6" cy="12" r="3" />
					<circle cx="18" cy="19" r="3" />
					<line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
					<line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
				</svg>
			</button>
		</div>
		</div>
	</header>

	{#if !art}
		<div class="app-pita py-4">
			<div
				class="rounded-[16px] p-5 text-center"
				style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
			>
				<p class="m-0 text-[14px]" style="color: var(--app-muted);">
					{situs.teksKosong('artikel', 'Artikel yang diminta belum tersedia.')}
				</p>
				<a
					href="/app/artikel"
					class="mt-3.5 inline-flex min-h-[40px] items-center rounded-full px-4 text-[13px] font-bold no-underline"
					style="background-color: var(--app-accent); color: var(--app-accent-btn-ink);"
				>
					Kembali ke Daftar Artikel
				</a>
			</div>
		</div>
	{:else}
		<article class="app-pita flex-1 space-y-4 pt-5 pb-[calc(var(--app-dok)+3rem)]">
			<div class="space-y-2.5">
				<div class="flex flex-wrap items-center gap-1.5">
					<span
						class="inline-block rounded-[6px] px-2.5 py-0.5 text-[11px] font-bold"
						style="background-color: var(--app-lencana-bg); color: var(--app-lencana-ink);"
					>
						{art.kategori}
					</span>
					{#if art.status === 'draf'}
						<span
							class="inline-block rounded-[6px] px-2.5 py-0.5 text-[11px] font-bold"
							style="background-color: rgba(197, 143, 92, 0.2); color: var(--app-accent-teks);"
						>
							Draf
						</span>
					{/if}
				</div>

				<h1 class="font-serif-judul m-0 text-[24px] leading-[1.25] font-bold" style="color: var(--app-ink);">
					{art.judul}
				</h1>

				{#if art.ringkasan}
					<p class="m-0 text-[14px] leading-relaxed" style="color: var(--app-muted);">
						{art.ringkasan}
					</p>
				{/if}

				<div
					class="angka flex flex-wrap items-center gap-x-2 gap-y-1 pt-2 text-[12px]"
					style="border-top: 1px solid var(--app-line); color: var(--app-muted);"
				>
					<strong style="color: var(--app-ink);">
						{art.penulis || 'Amanah Cabang Qiraati Sidoarjo'}
					</strong>
					<span>·</span>
					<span>{formatTanggalSingkat(art.tanggal)}</span>
					<span>·</span>
					<span>{art.waktuBaca || `${menitBaca} menit baca`}</span>
				</div>
			</div>

			{#if sampulAman}
				<div class="overflow-hidden rounded-[16px]" style="border: 1px solid var(--app-line);">
					<img src={sampulAman} alt={art.judul} class="aspect-[16/9] w-full object-cover" />
				</div>
			{/if}

			<div class="konten-artikel konten-artikel-app">{@html isiAman}</div>

			{#if art.ringkasDaftar.length > 0}
				<div
					class="rounded-[16px] p-4"
					style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
				>
					<h2 class="font-serif-judul m-0 text-[16.5px] font-bold" style="color: var(--app-ink);">
						Ringkasan Langkah
					</h2>
					<ul class="m-0 mt-2.5 list-disc space-y-1.5 pl-5 text-[13.5px] leading-relaxed" style="color: var(--app-ink);">
						{#each art.ringkasDaftar as poin}
							<li>{poin}</li>
						{/each}
					</ul>
				</div>
			{/if}

			{#if referensiList.length > 0}
				<aside
					aria-label="Sumber dan Referensi"
					class="rounded-[16px] p-4"
					style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
				>
					<h2 class="m-0 text-[11.5px] font-bold tracking-wider uppercase" style="color: var(--app-accent-teks);">
						Sumber &amp; Referensi ({referensiList.length})
					</h2>
					<ol class="m-0 mt-2.5 list-decimal space-y-1.5 pl-4 text-[12.5px] leading-relaxed" style="color: var(--app-muted);">
						{#each referensiList as refItem}
							<li>
								{refItem.judul}
								{#if refItem.url}
									<a
										href={refItem.url}
										target="_blank"
										rel="noopener noreferrer"
										class="ml-1 font-bold underline"
										style="color: var(--app-accent-teks);"
									>
										Buka rujukan
									</a>
								{/if}
							</li>
						{/each}
					</ol>
				</aside>
			{/if}

			{#if lainnya.length > 0}
				<section class="pt-4" style="border-top: 1px solid var(--app-line);">
					<h2 class="font-serif-judul m-0 mb-3 text-[17px] font-bold" style="color: var(--app-ink);">
						Baca Juga
					</h2>
					<div class="space-y-2.5">
						{#each lainnya as la (la.slug)}
							<a
								href="/app/artikel/{la.slug}"
								class="block rounded-[14px] p-3.5 no-underline"
								style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
							>
								<span class="text-[11px] font-bold" style="color: var(--app-accent-teks);">
									{la.kategori}
								</span>
								<strong class="mt-0.5 block text-[14px] leading-snug font-bold" style="color: var(--app-ink);">
									{la.judul}
								</strong>
								<span class="angka mt-1 block text-[11.5px]" style="color: var(--app-muted);">
									{formatTanggalSingkat(la.tanggal)}
								</span>
							</a>
						{/each}
					</div>
				</section>
			{/if}
		</article>
	{/if}

	<LembarFormArtikel
		terbuka={formEditBuka}
		artikelEdit={art}
		onTutup={(adaDraf) => {
			formEditBuka = false;
			if (adaDraf) tampilkanToast('Tulisan disimpan sebagai draf di perangkat ini.');
		}}
		onSelesai={({ artikel, pesan }) => {
			formEditBuka = false;
			tampilkanToast(pesan);
			if (artikel.slug !== page.params.slug) {
				void gantiAlamat(`/app/artikel/${artikel.slug}`);
			}
		}}
	/>

	{#if toast}
		<div
			role="status"
			aria-live="polite"
			class="fixed bottom-[calc(var(--app-dok)+1.5rem)] left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#141c28] px-4 py-2 text-xs font-bold text-white shadow-xl"
			style="border: 1px solid rgba(229, 188, 145, 0.35);"
		>
			{toast}
		</div>
	{/if}
</div>
