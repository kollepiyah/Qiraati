<script lang="ts">
	import { situs } from '#lib/stores/situs.svelte';
	import { gerakCepat } from '#lib/utils/animasi';
	import { urlAman } from '#lib/utils/keamanan';

	let platform = $state<'android' | 'iphone'>('android');
	let statusPasang = $state('');
	let lembarEl = $state<HTMLElement | null>(null);
	let panelLangkah = $state<HTMLElement | null>(null);

	const appInfo = $derived(situs.pengaturan.aplikasi);
	const idt = $derived(situs.pengaturan.identitas);
	const urlPlayStore = $derived(urlAman(idt.url_playstore));

	$effect(() => {
		if (situs.modalAplikasiTerbuka && lembarEl) {
			statusPasang = '';
			gerakCepat(lembarEl, { y: [28, 0], opacity: [0.35, 1] }, 0.22);
		}
	});

	$effect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape' && situs.modalAplikasiTerbuka) situs.tutupModalAplikasi();
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	});

	function gantiPlatform(baru: 'android' | 'iphone') {
		if (platform === baru) return;
		platform = baru;
		if (panelLangkah) {
			gerakCepat(panelLangkah, { x: [baru === 'android' ? -12 : 12, 0], opacity: [0.4, 1] }, 0.18);
		}
	}

	async function jalankanPasang() {
		if (situs.promptPasang) {
			try {
				await situs.promptPasang.prompt();
				const pilihan = await situs.promptPasang.userChoice;
				statusPasang =
					pilihan.outcome === 'accepted'
						? 'Aplikasi mulai dipasang ke layar utama ponsel Anda.'
						: 'Pemasangan dibatalkan. Anda tetap bisa mengikuti langkah di bawah kapan saja.';
				situs.promptPasang = null;
				return;
			} catch {
				// Lanjut ke panduan manual
			}
		}
		statusPasang =
			platform === 'iphone'
				? 'Di iPhone, ketuk ikon Bagikan di Safari lalu pilih Tambahkan ke Layar Utama.'
				: 'Ketuk menu titik tiga di pojok kanan atas Chrome lalu pilih Tambahkan ke layar utama atau Instal aplikasi.';
	}
</script>

{#if situs.modalAplikasiTerbuka}
	<div
		role="dialog"
		aria-modal="true"
		aria-labelledby="judul-modal-aplikasi"
		tabindex="-1"
		class="fixed inset-0 z-[100] flex items-center justify-center p-3.5 sm:p-5"
	>
		<button
			type="button"
			aria-label="Tutup latar belakang jendela"
			onclick={() => situs.tutupModalAplikasi()}
			class="fixed inset-0 bg-[#0b1019]/70 border-0 p-0"
		></button>
		<div
			bind:this={lembarEl}
			class="relative z-10 max-h-[86dvh] w-full max-w-[400px] overflow-y-auto rounded-[22px] border border-[#e5bc91]/25 bg-gradient-to-br from-[#243145] via-[#1a2332] to-[#111824] p-4 text-[#f7f2ea] shadow-2xl sm:p-5"
		>
			<div class="mb-3 flex items-center justify-between gap-2.5">
				<div class="flex min-w-0 items-center gap-2.5">
					<img
						src={idt.logo_url || '/img/logo-sm.png'}
						alt="Logo Qiraati"
						width="36"
						height="36"
						class="h-9 w-9 shrink-0 object-contain"
					/>
					<div class="min-w-0">
						{#if appInfo.label_modal}
							<div class="text-[11px] font-bold text-[#e5bc91]">{appInfo.label_modal}</div>
						{/if}
						<h2 id="judul-modal-aplikasi" class="font-serif-judul truncate text-lg font-semibold leading-tight text-white">
							{appInfo.judul_modal || `Pasang ${idt.nama_navbar} ${idt.cabang}`}
						</h2>
					</div>
				</div>
				<button
					type="button"
					aria-label="Tutup jendela aplikasi"
					onclick={() => situs.tutupModalAplikasi()}
					class="btn btn-ikon btn-kaca !h-9 !w-9 !min-h-[36px] shrink-0"
				>
					<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
						<line x1="6" y1="6" x2="18" y2="18" />
						<line x1="18" y1="6" x2="6" y2="18" />
					</svg>
				</button>
			</div>

			{#if appInfo.deskripsi_modal}
				<p class="mb-3 text-[13px] leading-relaxed text-[#cdd4df]">
					{appInfo.deskripsi_modal}
				</p>
			{/if}

			<!-- Tab Android / iPhone -->
			{#if appInfo.langkah_android.some((l) => l.trim()) || appInfo.langkah_iphone.some((l) => l.trim())}
				<div class="mb-3.5 rounded-2xl border border-[#e5bc91]/18 bg-white/[0.05] p-3">
					<div role="tablist" aria-label="Pilih jenis ponsel" class="mb-2.5 grid grid-cols-2 gap-1 rounded-full bg-[#0d131d]/70 p-1">
						<button
							type="button"
							role="tab"
							aria-selected={platform === 'android'}
							onclick={() => gantiPlatform('android')}
							class="min-h-[34px] rounded-full text-[11.5px] font-bold transition {platform === 'android'
								? 'bg-[#c58f5c] text-[#161008]'
								: 'text-[#cdd4df] hover:text-white'}"
						>
							Android (Chrome)
						</button>
						<button
							type="button"
							role="tab"
							aria-selected={platform === 'iphone'}
							onclick={() => gantiPlatform('iphone')}
							class="min-h-[34px] rounded-full text-[11.5px] font-bold transition {platform === 'iphone'
								? 'bg-[#c58f5c] text-[#161008]'
								: 'text-[#cdd4df] hover:text-white'}"
						>
							iPhone (Safari)
						</button>
					</div>

					<div bind:this={panelLangkah}>
						<ol class="m-0 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-[#edf1f7]">
							{#each (platform === 'android' ? appInfo.langkah_android : appInfo.langkah_iphone).filter((l) => l.trim()) as langkah}
								<li>{langkah}</li>
							{/each}
						</ol>
					</div>
				</div>
			{/if}

			{#if statusPasang}
				<p role="status" aria-live="polite" class="mb-3 rounded-xl border border-[#e5bc91]/30 bg-[#c58f5c]/15 px-3 py-2 text-xs font-semibold text-[#f7f2ea]">
					{statusPasang}
				</p>
			{/if}

			<div class="space-y-2">
				<button type="button" onclick={jalankanPasang} class="btn btn-md btn-tembaga w-full justify-center">
					<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M12 3v12" />
						<polyline points="7 10 12 15 17 10" />
						<path d="M5 20h14" />
					</svg>
					<span>Pasang ke Layar Utama</span>
				</button>

				{#if urlPlayStore}
					<div class="grid grid-cols-2 gap-2">
						<a
							href="/app"
							onclick={() => situs.tutupModalAplikasi()}
							class="btn btn-sm btn-kaca w-full justify-center !min-h-[42px]"
						>
							Buka Aplikasi
						</a>
						<a
							href={urlPlayStore}
							target="_blank"
							rel="noopener noreferrer"
							class="btn btn-sm btn-kaca w-full justify-center !min-h-[42px]"
						>
							Play Store
						</a>
					</div>
				{:else}
					<a
						href="/app"
						onclick={() => situs.tutupModalAplikasi()}
						class="btn btn-md btn-kaca w-full justify-center !min-h-[42px]"
					>
						Buka Aplikasi Sekarang
					</a>
					{#if appInfo.status_playstore}
						<div class="pt-0.5 text-center text-[11.5px] font-medium text-[#cdd4df]/80">
							{appInfo.status_playstore}
						</div>
					{/if}
				{/if}
			</div>
		</div>
	</div>
{/if}
