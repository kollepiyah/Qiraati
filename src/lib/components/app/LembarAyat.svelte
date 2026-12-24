<script lang="ts">
	// Lembar bawah tindakan ayat: putar murottal, ulangi ayat, terjemah, tafsir Kemenag, penanda, salin, bagikan.
	import { muatTafsirSurah } from '#lib/quran/layanan';
	import { angkaArab, type AyatPosisi } from '#lib/quran/waqaf';
	import { gerakCepat } from '#lib/utils/animasi';

	let {
		terbuka = false,
		ayat = null,
		surahNama = '',
		surahArab = '',
		halaman = 1,
		teksArab = '',
		terjemah = '',
		sudahDitandai = false,
		sedangPutar = false,
		audioRepeat = false,
		audioMemuat = false,
		bisaSebelumnya = false,
		bisaBerikutnya = false,
		onTutup,
		onGeserAyat,
		onPutar,
		onHentikanAudio,
		onToggleBookmark,
		onInfo
	}: {
		terbuka: boolean;
		ayat: AyatPosisi | null;
		surahNama: string;
		surahArab: string;
		halaman: number;
		teksArab: string;
		terjemah: string;
		sudahDitandai: boolean;
		sedangPutar: boolean;
		audioRepeat: boolean;
		audioMemuat: boolean;
		bisaSebelumnya: boolean;
		bisaBerikutnya: boolean;
		onTutup: () => void;
		onGeserAyat: (arah: 1 | -1) => void;
		onPutar: (repeat: boolean) => void;
		onHentikanAudio: () => void;
		onToggleBookmark: () => void;
		onInfo: (pesan: string) => void;
	} = $props();

	let tabAktif = $state<'terjemah' | 'tafsir'>('terjemah');
	let tafsirTeks = $state('');
	let tafsirMemuat = $state(false);
	let tafsirGalat = $state('');
	let panelEl = $state<HTMLElement | null>(null);
	let seqTafsir = 0;

	async function ambilTafsir(target: AyatPosisi) {
		const seq = ++seqTafsir;
		tafsirMemuat = true;
		tafsirGalat = '';
		tafsirTeks = '';
		try {
			const peta = await muatTafsirSurah(target.surah);
			if (seq !== seqTafsir) return;
			tafsirTeks = peta[String(target.ayat)] || 'Tafsir Kemenag belum tersedia untuk ayat ini.';
		} catch (e) {
			if (seq !== seqTafsir) return;
			tafsirGalat =
				e instanceof Error
					? e.message
					: 'Tafsir belum dapat dimuat. Pastikan ponsel terhubung internet.';
		} finally {
			if (seq === seqTafsir) tafsirMemuat = false;
		}
	}

	$effect(() => {
		if (!terbuka) return;
		if (panelEl) gerakCepat(panelEl, { y: [24, 0], opacity: [0.6, 1] }, 0.22);
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onTutup();
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	});

	$effect(() => {
		if (terbuka && tabAktif === 'tafsir' && ayat) {
			ambilTafsir(ayat);
		}
	});

	function susunTeksAyat(): string {
		if (!ayat) return '';
		const bagian: string[] = [];
		if (teksArab) bagian.push(teksArab);
		if (tabAktif === 'tafsir' && tafsirTeks) {
			bagian.push(`Tafsir Kemenag:\n${tafsirTeks}`);
		} else if (terjemah) {
			bagian.push(`"${terjemah}"`);
		}
		bagian.push(`(QS. ${surahNama || `Surah ${ayat.surah}`}: ${ayat.ayat}, Hal. ${halaman})`);
		return bagian.join('\n\n');
	}

	async function salinAyat() {
		const teks = susunTeksAyat();
		if (!teks) return;
		try {
			await navigator.clipboard.writeText(teks);
			onInfo(tabAktif === 'tafsir' ? 'Ayat dan tafsir disalin.' : 'Ayat dan terjemah disalin.');
		} catch {
			onInfo('Salin belum didukung di perangkat ini.');
		}
	}

	async function bagikanAyat() {
		const teks = susunTeksAyat();
		if (!teks) return;
		if (typeof navigator !== 'undefined' && navigator.share) {
			try {
				await navigator.share({ text: teks });
				return;
			} catch {
				// Pengguna membatalkan dialog bagikan
				return;
			}
		}
		await salinAyat();
	}
</script>

{#if terbuka && ayat}
	<div class="fixed inset-0 z-[70] flex items-end justify-center p-0 sm:items-center sm:p-4">
		<button
			type="button"
			aria-label="Tutup lembar ayat"
			onclick={onTutup}
			class="fixed inset-0 bg-[#0d131d]/60"
		></button>
		<div
			bind:this={panelEl}
			role="dialog"
			aria-modal="true"
			aria-label="Rincian dan tindakan ayat"
			tabindex="-1"
			class="relative z-10 flex max-h-[86dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[#e4dbc9] bg-[#fcf9f2] text-[#1a2332] shadow-2xl sm:rounded-3xl"
		>
			<!-- Kepala lembar dengan navigasi arah mushaf: berikutnya di kiri, sebelumnya di kanan -->
			<div class="flex items-center justify-between gap-2 border-b border-[#e4dbc9] bg-[#f7f2ea] px-3 py-2.5">
				<button
					type="button"
					disabled={!bisaBerikutnya}
					aria-label="Ayat berikutnya"
					onclick={() => onGeserAyat(1)}
					class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#1a2332] transition hover:bg-[#efe6d8] disabled:opacity-35"
				>
					<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M15 18l-6-6 6-6" />
					</svg>
				</button>

				<div class="min-w-0 flex-1 text-center">
					<p class="truncate text-sm font-bold text-[#1a2332]">
						QS. {surahNama || `Surah ${ayat.surah}`} : <span class="angka">{ayat.ayat}</span>
					</p>
					<p class="truncate text-xs text-[#4f5b6d]">
						{#if surahArab}
							<span class="font-[family-name:var(--font-arab)] text-sm text-[#7d4e21]">{surahArab}</span>
							<span class="mx-1"></span>
						{/if}
						Halaman <span class="angka">{halaman}</span>
					</p>
				</div>

				<div class="flex shrink-0 items-center gap-0.5">
					<button
						type="button"
						disabled={!bisaSebelumnya}
						aria-label="Ayat sebelumnya"
						onclick={() => onGeserAyat(-1)}
						class="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[#1a2332] transition hover:bg-[#efe6d8] disabled:opacity-35"
					>
						<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d="M9 18l6-6-6-6" />
						</svg>
					</button>
					<button
						type="button"
						aria-label="Tutup lembar ayat"
						onclick={onTutup}
						class="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[#4f5b6d] transition hover:bg-[#efe6d8] hover:text-[#1a2332]"
					>
						<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d="M18 6L6 18M6 6l12 12" />
						</svg>
					</button>
				</div>
			</div>

			<!-- Isi gulir: tombol murottal, tindakan cepat, dan tab Terjemah/Tafsir -->
			<div class="flex-1 space-y-4 overflow-y-auto px-4 py-4">
				<!-- Aksi audio murottal -->
				<div class="rounded-2xl border border-[#e4dbc9] bg-white p-3">
					<div class="flex flex-wrap items-center gap-2">
						<button
							type="button"
							onclick={() => (sedangPutar && !audioRepeat ? onHentikanAudio() : onPutar(false))}
							class="btn btn-md btn-kotak flex-1 {sedangPutar && !audioRepeat ? 'btn-gelap' : 'btn-tembaga'}"
						>
							{#if audioMemuat}
								<span>Menyiapkan suara...</span>
							{:else if sedangPutar && !audioRepeat}
								<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
									<rect x="6" y="6" width="12" height="12" rx="1.5" />
								</svg>
								<span>Hentikan Murottal</span>
							{:else}
								<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" aria-hidden="true">
									<polygon points="6 4 20 12 6 20 6 4" />
								</svg>
								<span>Putar Murottal</span>
							{/if}
						</button>

						<button
							type="button"
							onclick={() => (sedangPutar && audioRepeat ? onHentikanAudio() : onPutar(true))}
							class="btn btn-md btn-kotak {sedangPutar && audioRepeat ? 'btn-gelap' : 'btn-garis'}"
						>
							<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<path d="M17 2l4 4-4 4" />
								<path d="M3 11v-1a4 4 0 0 1 4-4h14" />
								<path d="M7 22l-4-4 4-4" />
								<path d="M21 13v1a4 4 0 0 1-4 4H3" />
							</svg>
							<span>{sedangPutar && audioRepeat ? 'Berhenti Ulang' : 'Ulangi Ayat'}</span>
						</button>
					</div>
					<p class="mt-2 text-xs text-[#4f5b6d]">
						Putar Murottal berlanjut otomatis ke ayat berikutnya di halaman ini. Membutuhkan sambungan internet.
					</p>
				</div>

				<!-- Tindakan cepat: Tandai, Salin, Bagikan -->
				<div class="grid grid-cols-3 gap-2">
					<button
						type="button"
						onclick={onToggleBookmark}
						class="flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs font-semibold transition {sudahDitandai
							? 'border-[#c58f5c] bg-[#f2e5d3] text-[#7d4e21]'
							: 'border-[#e4dbc9] bg-white text-[#1a2332] hover:bg-[#f7f2ea]'}"
					>
						<svg class="h-4 w-4" viewBox="0 0 24 24" fill={sudahDitandai ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
						</svg>
						<span>{sudahDitandai ? 'Ditandai' : 'Tandai'}</span>
					</button>

					<button
						type="button"
						onclick={salinAyat}
						class="flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl border border-[#e4dbc9] bg-white px-2 py-2 text-xs font-semibold text-[#1a2332] transition hover:bg-[#f7f2ea]"
					>
						<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<rect x="9" y="9" width="13" height="13" rx="2" />
							<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
						</svg>
						<span>Salin</span>
					</button>

					<button
						type="button"
						onclick={bagikanAyat}
						class="flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl border border-[#e4dbc9] bg-white px-2 py-2 text-xs font-semibold text-[#1a2332] transition hover:bg-[#f7f2ea]"
					>
						<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<circle cx="18" cy="5" r="3" />
							<circle cx="6" cy="12" r="3" />
							<circle cx="18" cy="19" r="3" />
							<line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
							<line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
						</svg>
						<span>Bagikan</span>
					</button>
				</div>

				<!-- Teks Arab resmi dari data halaman mushaf -->
				{#if teksArab}
					<div class="rounded-2xl border border-[#e4dbc9] bg-[#f7f2ea] px-4 py-3.5">
						<p
							dir="rtl"
							class="select-text text-right font-[family-name:var(--font-quran)] text-2xl leading-[2.15] text-[#1a2332]"
						>
							{teksArab}
							<span class="mr-1.5 inline-block text-xl text-[#7d4e21]">({angkaArab(ayat.ayat)})</span>
						</p>
					</div>
				{/if}

				<!-- Tab Terjemah & Tafsir Kemenag -->
				<div class="space-y-3">
					<div role="tablist" aria-label="Pilihan bacaan ayat" class="grid grid-cols-2 gap-1.5 rounded-xl bg-[#efe6d8] p-1">
						<button
							type="button"
							role="tab"
							aria-selected={tabAktif === 'terjemah'}
							onclick={() => (tabAktif = 'terjemah')}
							class="min-h-[40px] rounded-lg text-sm font-bold transition {tabAktif === 'terjemah'
								? 'bg-[#1a2332] text-[#f7f2ea] shadow-sm'
								: 'text-[#4f5b6d] hover:text-[#1a2332]'}"
						>
							Terjemah
						</button>
						<button
							type="button"
							role="tab"
							aria-selected={tabAktif === 'tafsir'}
							onclick={() => (tabAktif = 'tafsir')}
							class="min-h-[40px] rounded-lg text-sm font-bold transition {tabAktif === 'tafsir'
								? 'bg-[#1a2332] text-[#f7f2ea] shadow-sm'
								: 'text-[#4f5b6d] hover:text-[#1a2332]'}"
						>
							Tafsir Kemenag
						</button>
					</div>

					<div class="rounded-2xl border border-[#e4dbc9] bg-white p-4 text-sm leading-relaxed text-[#1a2332] select-text">
						{#if tabAktif === 'terjemah'}
							<p>{terjemah || 'Terjemahan ayat sedang disiapkan atau belum tersimpan di perangkat.'}</p>
						{:else if tafsirMemuat}
							<p class="py-4 text-center text-sm text-[#4f5b6d]">Memuat tafsir Kemenag...</p>
						{:else if tafsirGalat}
							<div class="space-y-2.5 text-center">
								<p class="text-sm text-[#7d4e21]">{tafsirGalat}</p>
								<button
									type="button"
									onclick={() => ayat && ambilTafsir(ayat)}
									class="btn btn-sm btn-garis btn-kotak"
								>
									Coba Muat Ulang
								</button>
							</div>
						{:else}
							<p class="whitespace-pre-line">{tafsirTeks}</p>
						{/if}
					</div>
				</div>
			</div>
		</div>
	</div>
{/if}
