<script lang="ts">
	// Sheet Terjemah & Tafsir ayat (disamakan dengan QuranBacaView Ammu, mendukung tema gelap & terang).
	import { muatTafsirSurah } from '#lib/quran/layanan';
	import { tutupDenganKembali } from '#lib/stores/langkahKembali.svelte';
	import type { AyatPosisi } from '#lib/quran/waqaf';

	let {
		terbuka = false,
		tabAwal = 'terjemah',
		ayat = null,
		surahNama = '',
		teksArab = '',
		terjemah = '',
		onTutup,
		onInfo
	}: {
		terbuka: boolean;
		tabAwal?: 'terjemah' | 'tafsir';
		ayat: AyatPosisi | null;
		surahNama: string;
		teksArab: string;
		terjemah: string;
		onTutup: () => void;
		onInfo: (pesan: string) => void;
	} = $props();

	tutupDenganKembali(
		() => terbuka && Boolean(ayat),
		() => onTutup()
	);

	let tabAktif = $state<'terjemah' | 'tafsir'>('terjemah');
	let tafsirTeks = $state('');
	let tafsirMemuat = $state(false);
	let tafsirGalat = $state('');
	let seqTafsir = 0;

	async function ambilTafsir(target: AyatPosisi) {
		const seq = ++seqTafsir;
		tafsirMemuat = true;
		tafsirGalat = '';
		tafsirTeks = '';
		try {
			const peta = await muatTafsirSurah(target.surah);
			if (seq !== seqTafsir) return;
			tafsirTeks = peta[String(target.ayat)] || 'Tafsir belum tersedia untuk ayat ini.';
		} catch (e) {
			if (seq !== seqTafsir) return;
			tafsirGalat =
				e instanceof Error ? e.message : 'Gagal memuat tafsir Kemenag.';
		} finally {
			if (seq === seqTafsir) tafsirMemuat = false;
		}
	}

	$effect(() => {
		if (!terbuka) return;
		tabAktif = tabAwal;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onTutup();
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	});

	$effect(() => {
		if (terbuka && tabAktif === 'tafsir' && ayat) {
			void ambilTafsir(ayat);
		}
	});

	async function salinIsi() {
		if (!ayat) return;
		const isi =
			tabAktif === 'tafsir' ? `Tafsir:\n${tafsirTeks || ''}` : `"${terjemah || ''}"`;
		const teks = `${teksArab}\n\n${isi}\n(QS. ${surahNama || ayat.surah}: ${ayat.ayat})`;
		try {
			await navigator.clipboard.writeText(teks);
			onInfo(tabAktif === 'tafsir' ? 'Tafsir disalin.' : 'Terjemah disalin.');
		} catch {
			onInfo('Salin belum didukung di perangkat ini.');
		}
	}
</script>

{#if terbuka && ayat}
	<div class="app-lapis app-lapis-tengah z-[70] flex items-end justify-center sm:items-center sm:p-4">
		<button
			type="button"
			aria-label="Tutup terjemah dan tafsir"
			onclick={onTutup}
			class="absolute inset-0 border-0 bg-black/50 p-0"
		></button>
		<div
			role="dialog"
			aria-modal="true"
			aria-label="Terjemah dan tafsir ayat"
			tabindex="-1"
			class="relative z-10 flex max-h-[82dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl shadow-2xl sm:rounded-3xl"
			style="background-color: var(--app-surface); color: var(--app-ink); border: 1px solid var(--app-line); padding-bottom: var(--aman-lembar);"
		>
			<div
				class="flex items-center justify-between gap-2 px-4 py-3"
				style="border-bottom: 1px solid var(--app-line);"
			>
				<p class="m-0 truncate text-sm font-bold">
					QS. {surahNama || `Surah ${ayat.surah}`} : <span class="angka">{ayat.ayat}</span>
				</p>
				<div class="flex shrink-0 items-center gap-1">
					<button
						type="button"
						onclick={salinIsi}
						class="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-bold"
						style="background-color: var(--app-accent-soft); color: var(--app-accent-teks);"
					>
						<svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<rect x="9" y="9" width="13" height="13" rx="2" />
							<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
						</svg>
						<span>Salin</span>
					</button>
					<button
						type="button"
						aria-label="Tutup"
						onclick={onTutup}
						class="inline-flex h-8 w-8 items-center justify-center rounded-lg"
						style="color: var(--app-muted);"
					>
						<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d="M18 6L6 18M6 6l12 12" />
						</svg>
					</button>
				</div>
			</div>

			<div class="flex gap-1.5 px-4 pt-2.5">
				<button
					type="button"
					onclick={() => (tabAktif = 'terjemah')}
					class="min-h-[36px] flex-1 rounded-xl text-xs font-bold transition"
					style="background-color: {tabAktif === 'terjemah'
						? 'var(--app-accent)'
						: 'var(--app-surface-alt)'}; color: {tabAktif === 'terjemah'
						? 'var(--app-accent-btn-ink)'
						: 'var(--app-muted)'};"
				>
					Terjemah
				</button>
				<button
					type="button"
					onclick={() => (tabAktif = 'tafsir')}
					class="min-h-[36px] flex-1 rounded-xl text-xs font-bold transition"
					style="background-color: {tabAktif === 'tafsir'
						? 'var(--app-accent)'
						: 'var(--app-surface-alt)'}; color: {tabAktif === 'tafsir'
						? 'var(--app-accent-btn-ink)'
						: 'var(--app-muted)'};"
				>
					Tafsir
				</button>
			</div>

			<div class="flex-1 space-y-3 overflow-y-auto p-4 text-sm leading-relaxed select-text">
				{#if teksArab}
					<p
						dir="rtl"
						class="m-0 rounded-2xl p-3 text-right font-[family-name:var(--font-quran)] text-xl leading-loose"
						style="background-color: var(--app-surface-alt); color: var(--app-ink);"
					>
						{teksArab}
					</p>
				{/if}

				{#if tabAktif === 'terjemah'}
					<p class="m-0" style="color: var(--app-ink);">
						{terjemah || 'Terjemahan belum tersedia.'}
					</p>
				{:else if tafsirMemuat}
					<p class="m-0 py-4 text-center text-xs" style="color: var(--app-muted);">
						Memuat Tafsir…
					</p>
				{:else if tafsirGalat}
					<div class="space-y-2 text-center">
						<p class="m-0 text-xs" style="color: var(--app-muted);">{tafsirGalat}</p>
						<button
							type="button"
							onclick={() => ayat && ambilTafsir(ayat)}
							class="min-h-[36px] rounded-xl px-3 text-xs font-bold"
							style="background-color: var(--app-accent-soft); color: var(--app-accent-teks);"
						>
							Muat Ulang
						</button>
					</div>
				{:else}
					<p class="m-0 whitespace-pre-line" style="color: var(--app-ink);">{tafsirTeks}</p>
				{/if}
			</div>
		</div>
	</div>
{/if}
