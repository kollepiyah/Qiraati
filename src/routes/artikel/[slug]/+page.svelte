<script lang="ts">
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import { situs } from '#lib/stores/situs.svelte';
	import { formatTanggalSingkat } from '#lib/utils/tanggal';
	import {
		artikelKeHtml,
		estimasiBacaMenit,
		normalisasiReferensi,
		sanitizeHtml
	} from '#lib/utils/artikel';
	import { urlAman } from '#lib/utils/keamanan';
	import LatarBintang from '#lib/components/LatarBintang.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let toastBagikan = $state('');
	let timerToast: ReturnType<typeof setTimeout> | null = null;

	const idt = $derived(situs.pengaturan.identitas);
	const art = $derived(
		situs.artikel.find((a) => a.slug === page.params.slug && a.status === 'terbit') ?? data.artikel
	);
	const lainnya = $derived(
		situs.artikel.filter((a) => a.status === 'terbit' && a.slug !== page.params.slug).slice(0, 3)
	);
	const isiAman = $derived(art ? sanitizeHtml(artikelKeHtml(art)) : '');
	const menitBaca = $derived(art ? estimasiBacaMenit(isiAman) : 1);
	const referensiList = $derived(art ? normalisasiReferensi(art.referensi) : []);
	const lipatReferensi = $derived(referensiList.length >= 5);
	const sampulAman = $derived(
		art?.gambarUrl
			? urlAman(art.gambarUrl, { izinkanRelatif: true, izinkanDataGambar: true })
			: ''
	);
	const fotoPenulisAman = $derived(
		art?.penulisFotoUrl
			? urlAman(art.penulisFotoUrl, { izinkanRelatif: true, izinkanDataGambar: true })
			: ''
	);

	function tampilkanToast(teks: string) {
		toastBagikan = teks;
		if (timerToast) clearTimeout(timerToast);
		timerToast = setTimeout(() => {
			toastBagikan = '';
		}, 2200);
	}

	async function bagikanArtikel() {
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
			tampilkanToast('Salin tautan dari bilah alamat peramban');
		}
	}
</script>

<svelte:head>
	<title>{art ? art.judul : 'Artikel & Panduan'} - {idt.nama_situs}</title>
</svelte:head>

<section
	class="relative overflow-hidden border-b border-[#e5bc91]/18 bg-gradient-to-b from-[#243145] via-[#1a2332] to-[#111824] pt-26 text-[#f7f2ea] sm:pt-30 {sampulAman
		? 'pb-16 sm:pb-24'
		: 'pb-10 sm:pb-12'}"
>
	<LatarBintang varian="seksi" tampilWatermark={false} />
	<div class="relative z-10 mx-auto max-w-3xl space-y-3.5 px-4 sm:px-6">
		<div class="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
			<a href="/artikel" class="inline-flex min-h-[36px] items-center gap-1.5 text-[#e5bc91] no-underline hover:text-white">
				‹ Daftar Artikel
			</a>
			{#if art}
				<span class="rounded-full border border-[#e5bc91]/30 bg-white/10 px-3 py-1 text-[11px] font-bold text-[#f7f2ea]">
					{art.kategori}
				</span>
			{/if}
		</div>

		{#if art}
			<h1 class="font-serif-judul text-2xl font-semibold leading-tight text-white sm:text-3xl lg:text-[2.3rem]">
				{art.judul}
			</h1>
			{#if art.ringkasan}
				<p class="text-sm leading-relaxed text-[#cdd4df] sm:text-[15px]">
					{art.ringkasan}
				</p>
			{/if}

			<div class="flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-3.5 text-xs text-[#cdd4df]">
				<div class="angka flex flex-wrap items-center gap-x-2.5 gap-y-1">
					<span>{formatTanggalSingkat(art.tanggal)}</span>
					<span class="opacity-60">·</span>
					<span>{art.waktuBaca || `${menitBaca} menit baca`}</span>
				</div>

				<div class="flex min-w-0 items-center gap-2.5">
					{#if fotoPenulisAman}
						<img
							src={fotoPenulisAman}
							alt={art.penulis || 'Penulis'}
							width="28"
							height="28"
							loading="lazy"
							class="h-7 w-7 shrink-0 rounded-full border border-[#e5bc91]/35 object-cover"
						/>
					{/if}
					<span class="truncate text-xs text-[#cdd4df]">
						Oleh: <strong class="text-white">{art.penulis || 'Amanah Cabang Qiraati Sidoarjo'}</strong>
						{#if art.penulisKeterangan}
							<span class="text-[#e5bc91]"> · {art.penulisKeterangan}</span>
						{/if}
					</span>
					<button
						type="button"
						onclick={bagikanArtikel}
						aria-label="Bagikan artikel"
						title="Bagikan artikel"
						class="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#e5bc91]/35 bg-white/12 text-white transition hover:bg-[#c58f5c] hover:text-[#161008]"
					>
						<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<circle cx="18" cy="5" r="3" />
							<circle cx="6" cy="12" r="3" />
							<circle cx="18" cy="19" r="3" />
							<line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
							<line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
						</svg>
					</button>
				</div>
			</div>
		{:else}
			<h1 class="font-serif-judul text-3xl font-semibold text-white">
				{situs.statusMuat.artikel === 'memuat' ? 'Memuat artikel…' : 'Artikel belum tersedia'}
			</h1>
		{/if}
	</div>
</section>

<section class="bg-[#f7f2ea] pb-14 sm:pb-18 {sampulAman ? '' : 'pt-10 sm:pt-12'}">
	{#if !art}
		<div class="mx-auto max-w-3xl px-4 sm:px-6">
			<div class="max-w-lg rounded-[20px] border border-dashed border-[#b9ae9c] bg-white p-7">
				<p class="text-sm text-[#4f5b6d]">{situs.teksKosong('artikel', 'Artikel yang diminta tidak tersedia.')}</p>
				<div class="mt-4"><a href="/artikel" class="btn btn-sm btn-gelap">Lihat daftar artikel</a></div>
			</div>
		</div>
	{:else}
		{#if sampulAman}
			<div class="relative z-20 mx-auto -mt-10 mb-6 max-w-4xl px-4 sm:-mt-16 sm:mb-8 sm:px-6">
				<div class="overflow-hidden rounded-2xl border border-[#e4dbc9] bg-white shadow-[0_20px_50px_-24px_rgba(17,24,36,0.45)] sm:rounded-3xl">
					<img
						src={sampulAman}
						alt={art.judul}
						class="aspect-[16/9] max-h-[440px] w-full object-cover"
					/>
				</div>
			</div>
		{/if}

		<div class="mx-auto max-w-3xl px-4 sm:px-6">
			<article class="rounded-[24px] border border-[#e4dbc9] bg-white p-5 sm:p-8 lg:p-10">
				<div class="konten-artikel">{@html isiAman}</div>

				{#if art.ringkasDaftar.length > 0}
					<div class="mt-8 rounded-[20px] border border-[#e4dbc9] bg-[#fdfcfa] p-5 sm:p-6">
						<h2 class="font-serif-judul text-lg font-semibold text-[#1a2332] sm:text-xl">Ringkasan langkah</h2>
						<ul class="mt-3 list-disc space-y-2 pl-5 text-sm text-[#334155] sm:text-base">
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

				{#if referensiList.length > 0}
					{#if lipatReferensi}
						<details class="group mt-8 rounded-2xl border border-[#e4dbc9] bg-[#f7f2ea] p-4 sm:p-5">
							<summary class="flex cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
								<span class="text-xs font-bold tracking-wider text-[#7d4e21] uppercase">
									Sumber &amp; Referensi ({referensiList.length})
								</span>
								<span class="text-xs font-bold text-[#7d4e21] transition-transform group-open:rotate-180">▾</span>
							</summary>
							<ol class="mt-3.5 space-y-2 border-t border-[#e4dbc9] pt-3.5 pl-4 text-xs leading-relaxed text-[#334155] list-decimal sm:text-[13px]">
								{#each referensiList as refItem}
									<li>
										{refItem.judul}
										{#if refItem.url}
											<a
												href={refItem.url}
												target="_blank"
												rel="noopener noreferrer"
												class="ml-1.5 font-bold text-[#7d4e21] underline"
											>
												Buka rujukan ↗
											</a>
										{/if}
									</li>
								{/each}
							</ol>
						</details>
					{:else}
						<aside class="mt-8 space-y-3 rounded-2xl border border-[#e4dbc9] bg-[#f7f2ea] p-4 sm:p-5" aria-label="Sumber dan Referensi">
							<div class="flex items-center justify-between gap-2">
								<h2 class="text-xs font-bold tracking-wider text-[#7d4e21] uppercase">Sumber &amp; Referensi</h2>
								<span class="text-[11px] font-semibold text-[#4f5b6d]">{referensiList.length} rujukan</span>
							</div>
							<ol class="m-0 list-decimal space-y-2 pl-4 text-xs leading-relaxed text-[#334155] sm:text-[13px]">
								{#each referensiList as refItem}
									<li>
										{refItem.judul}
										{#if refItem.url}
											<a
												href={refItem.url}
												target="_blank"
												rel="noopener noreferrer"
												class="ml-1.5 font-bold text-[#7d4e21] underline"
											>
												Buka rujukan ↗
											</a>
										{/if}
									</li>
								{/each}
							</ol>
						</aside>
					{/if}
				{/if}

				<!-- Bar penulis & bagikan di bawah artikel -->
				<div class="mt-8 flex items-center justify-between gap-4 border-t border-[#e4dbc9] pt-6">
					<div class="flex min-w-0 items-center gap-3">
						{#if fotoPenulisAman}
							<img
								src={fotoPenulisAman}
								alt={art.penulis || 'Penulis'}
								width="44"
								height="44"
								loading="lazy"
								class="h-11 w-11 shrink-0 rounded-full border border-[#e4dbc9] object-cover"
							/>
						{/if}
						<div class="min-w-0">
							<div class="text-xs text-[#4f5b6d] sm:text-sm">
								Oleh: <strong class="text-[#1a2332]">{art.penulis || 'Amanah Cabang Qiraati Sidoarjo'}</strong>
							</div>
							{#if art.penulisKeterangan}
								<div class="mt-0.5 text-[11px] text-[#4f5b6d]">{art.penulisKeterangan}</div>
							{/if}
						</div>
					</div>
					<button
						type="button"
						onclick={bagikanArtikel}
						aria-label="Bagikan artikel"
						title="Bagikan artikel"
						class="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#1a2332] text-[#f7f2ea] transition hover:bg-[#c58f5c] hover:text-[#161008]"
					>
						<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<circle cx="18" cy="5" r="3" />
							<circle cx="6" cy="12" r="3" />
							<circle cx="18" cy="19" r="3" />
							<line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
							<line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
						</svg>
					</button>
				</div>
			</article>
		</div>

		{#if lainnya.length > 0}
			<div class="mx-auto mt-12 max-w-4xl border-t border-[#e4dbc9] px-4 pt-10 sm:px-6">
				<div class="mb-5 flex items-center justify-between gap-3">
					<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332] sm:text-2xl">Baca Juga</h2>
					<a href="/artikel" class="text-xs font-bold text-[#7d4e21] underline underline-offset-4 hover:text-[#1a2332]">
						Lihat semua
					</a>
				</div>
				<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
					{#each lainnya as la (la.slug)}
						<a href="/artikel/{la.slug}" class="kartu-terang group flex flex-col overflow-hidden rounded-2xl text-[#1a2332] no-underline hover:-translate-y-0.5">
							{#if la.gambarUrl}
								<div class="aspect-[16/10] overflow-hidden bg-[#efe6d8]">
									<img src={la.gambarUrl} alt={la.judul} loading="lazy" class="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
								</div>
							{/if}
							<div class="flex flex-1 flex-col p-4">
								<div class="text-[11px] font-bold text-[#7d4e21]">{la.kategori}</div>
								<div class="font-serif-judul mt-1 line-clamp-2 text-base font-semibold leading-snug group-hover:text-[#7d4e21]">
									{la.judul}
								</div>
								<div class="angka mt-auto pt-2.5 text-[11px] text-[#4f5b6d]">
									{formatTanggalSingkat(la.tanggal)}
								</div>
							</div>
						</a>
					{/each}
				</div>
			</div>
		{/if}
	{/if}
</section>

{#if toastBagikan}
	<div
		role="status"
		aria-live="polite"
		class="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[#e5bc91]/35 bg-[#141c28] px-4 py-2 text-xs font-bold text-white shadow-xl"
	>
		{toastBagikan}
	</div>
{/if}
