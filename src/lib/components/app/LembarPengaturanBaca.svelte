<script lang="ts">
	// Lembar pengaturan tampilan dan kenyamanan baca mushaf 15 baris.
	import { DAFTAR_JENIS_TANDA, type QariItem } from '#lib/quran/waqaf';
	import type {
		PengaturanBacaQuran,
		ProgresUnduhQuran,
		StatusSimpananQuran
	} from '#lib/quran/layanan';
	import { gerakCepat } from '#lib/utils/animasi';

	let {
		terbuka = false,
		prefs,
		daftarQari = [],
		statusSimpanan,
		sedangUnduh = false,
		progresUnduh,
		galatUnduh = '',
		wakeLockDidukung = false,
		onTutup,
		onUbahPrefs,
		onUnduhSemua
	}: {
		terbuka: boolean;
		prefs: PengaturanBacaQuran;
		daftarQari: QariItem[];
		statusSimpanan: StatusSimpananQuran;
		sedangUnduh: boolean;
		progresUnduh: ProgresUnduhQuran;
		galatUnduh: string;
		wakeLockDidukung: boolean;
		onTutup: () => void;
		onUbahPrefs: (patch: Partial<PengaturanBacaQuran>) => void;
		onUnduhSemua: () => void;
	} = $props();

	let panelEl = $state<HTMLElement | null>(null);

	$effect(() => {
		if (!terbuka) return;
		if (panelEl) gerakCepat(panelEl, { y: [24, 0], opacity: [0.6, 1] }, 0.22);
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onTutup();
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	});
</script>

{#if terbuka}
	<div class="fixed inset-0 z-[70] flex items-end justify-center p-0 sm:items-center sm:p-4">
		<button
			type="button"
			aria-label="Tutup pengaturan baca"
			onclick={onTutup}
			class="fixed inset-0 bg-[#0d131d]/60"
		></button>
		<div
			bind:this={panelEl}
			role="dialog"
			aria-modal="true"
			aria-label="Pengaturan baca Al-Qur'an"
			tabindex="-1"
			class="relative z-10 flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-[#e4dbc9] bg-[#fcf9f2] text-[#1a2332] shadow-2xl sm:rounded-3xl"
		>
			<div class="flex items-center justify-between gap-2 border-b border-[#e4dbc9] bg-[#f7f2ea] px-4 py-3">
				<h3 class="font-serif-judul text-base font-bold text-[#1a2332]">Pengaturan Baca Mushaf</h3>
				<button
					type="button"
					aria-label="Tutup pengaturan baca"
					onclick={onTutup}
					class="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[#4f5b6d] transition hover:bg-[#efe6d8] hover:text-[#1a2332]"
				>
					<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M18 6L6 18M6 6l12 12" />
					</svg>
				</button>
			</div>

			<div class="flex-1 space-y-5 overflow-y-auto px-4 py-4">
				<!-- Pilihan mode terang / gelap mushaf -->
				<div class="space-y-2">
					<p class="text-sm font-bold text-[#1a2332]">Tampilan Latar Mushaf</p>
					<div class="grid grid-cols-2 gap-2">
						<button
							type="button"
							aria-pressed={prefs.temaKertas === 'terang'}
							onclick={() => onUbahPrefs({ temaKertas: 'terang' })}
							class="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border text-sm font-bold transition {prefs.temaKertas ===
							'terang'
								? 'border-[#c58f5c] bg-[#1a2332] text-[#f7f2ea]'
								: 'border-[#e4dbc9] bg-white text-[#1a2332] hover:bg-[#f7f2ea]'}"
						>
							<span class="h-3.5 w-3.5 rounded-full border border-[#b9ae9c] bg-[#fcf9f2]" aria-hidden="true"></span>
							<span>Terang (Kertas)</span>
						</button>
						<button
							type="button"
							aria-pressed={prefs.temaKertas === 'gelap'}
							onclick={() => onUbahPrefs({ temaKertas: 'gelap' })}
							class="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border text-sm font-bold transition {prefs.temaKertas ===
							'gelap'
								? 'border-[#c58f5c] bg-[#1a2332] text-[#f7f2ea]'
								: 'border-[#e4dbc9] bg-white text-[#1a2332] hover:bg-[#f7f2ea]'}"
						>
							<span class="h-3.5 w-3.5 rounded-full border border-[#e5bc91]/40 bg-[#121823]" aria-hidden="true"></span>
							<span>Gelap (Malam)</span>
						</button>
					</div>
				</div>

				<!-- Sakelar tanda waqaf + keterangan 4 warna sakral -->
				<div class="space-y-3 rounded-2xl border border-[#e4dbc9] bg-white p-3.5">
					<div class="flex items-center justify-between gap-3">
						<div class="min-w-0">
							<p class="text-sm font-bold text-[#1a2332]">Tampilkan Tanda Waqaf</p>
							<p class="text-xs text-[#4f5b6d]">Garis Waqaf, Washal, dan Ibtida' terbitan cabang</p>
						</div>
						<button
							type="button"
							role="switch"
							aria-checked={prefs.tampilWaqaf}
							aria-label="Tampilkan tanda waqaf"
							onclick={() => onUbahPrefs({ tampilWaqaf: !prefs.tampilWaqaf })}
							class="relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition {prefs.tampilWaqaf
								? 'border-[#c58f5c] bg-[#1a2332]'
								: 'border-[#b9ae9c] bg-[#efe6d8]'}"
						>
							<span
								class="inline-block h-6 w-6 rounded-full transition-transform {prefs.tampilWaqaf
									? 'translate-x-7 bg-[#e5bc91]'
									: 'translate-x-1 bg-white shadow-sm'}"
							></span>
						</button>
					</div>

					<div class="border-t border-[#e4dbc9] pt-3">
						<p class="mb-2 text-xs font-semibold text-[#4f5b6d]">Arti empat warna tanda baca</p>
						<div class="grid grid-cols-2 gap-2">
							{#each DAFTAR_JENIS_TANDA as item (item.key)}
								<div class="rounded-xl border border-[#e4dbc9]/80 bg-[#fcf9f2] px-2.5 py-2">
									<div class="flex items-center gap-2">
										<span class="relative flex h-2 w-8 shrink-0 items-center" aria-hidden="true">
											<span class="h-1.5 w-1.5 rounded-full" style:background-color={item.warna}></span>
											<span class="h-[2px] flex-1" style:background-color={item.warna}></span>
											<span class="h-1.5 w-1.5 rounded-full" style:background-color={item.warna}></span>
										</span>
										<span class="text-xs font-bold text-[#1a2332]">{item.tombol}</span>
									</div>
									<p class="mt-1 text-[11px] leading-snug text-[#4f5b6d]">{item.ket}</p>
								</div>
							{/each}
						</div>
					</div>
				</div>

				<!-- Sakelar jaga layar tetap menyala -->
				<div class="flex items-center justify-between gap-3 rounded-2xl border border-[#e4dbc9] bg-white p-3.5">
					<div class="min-w-0">
						<p class="text-sm font-bold text-[#1a2332]">Jaga Layar Tetap Menyala</p>
						<p class="text-xs text-[#4f5b6d]">
							{wakeLockDidukung
								? 'Mencegah layar meredup saat menyimak bacaan'
								: 'Pengaturan layar tetap menyala mengikuti setelan ponsel ini'}
						</p>
					</div>
					<button
						type="button"
						role="switch"
						aria-checked={prefs.layarMenyala}
						aria-label="Jaga layar tetap menyala"
						onclick={() => onUbahPrefs({ layarMenyala: !prefs.layarMenyala })}
						class="relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition {prefs.layarMenyala
							? 'border-[#c58f5c] bg-[#1a2332]'
							: 'border-[#b9ae9c] bg-[#efe6d8]'}"
					>
						<span
							class="inline-block h-6 w-6 rounded-full transition-transform {prefs.layarMenyala
								? 'translate-x-7 bg-[#e5bc91]'
								: 'translate-x-1 bg-white shadow-sm'}"
						></span>
					</button>
				</div>

				<!-- Pilihan Qari Murottal -->
				<div class="space-y-1.5 rounded-2xl border border-[#e4dbc9] bg-white p-3.5">
					<label for="pilih-qari-mushaf" class="block text-sm font-bold text-[#1a2332]">
						Qari Murottal
					</label>
					<select
						id="pilih-qari-mushaf"
						value={prefs.qari}
						onchange={(e) => onUbahPrefs({ qari: (e.currentTarget as HTMLSelectElement).value })}
						class="min-h-[44px] w-full rounded-xl border border-[#b9ae9c] bg-[#fcf9f2] px-3 text-sm font-semibold text-[#1a2332]"
					>
						{#each daftarQari as q (q.id)}
							<option value={q.id}>{q.nama}</option>
						{/each}
					</select>
				</div>

				<!-- Status simpanan baca tanpa internet -->
				<div class="space-y-2.5 rounded-2xl border border-[#e4dbc9] bg-white p-3.5">
					<div class="flex items-center justify-between gap-3">
						<div class="min-w-0">
							<p class="text-sm font-bold text-[#1a2332]">Baca Tanpa Internet</p>
							<p class="text-xs text-[#4f5b6d]">
								{#if sedangUnduh}
									{progresUnduh.label || 'Menyimpan halaman...'} ({progresUnduh.persen}%)
								{:else if statusSimpanan.siap}
									Seluruh 604 halaman tersimpan di ponsel
								{:else if statusSimpanan.jumlahGambar > 0}
									<span class="angka">{statusSimpanan.jumlahGambar}</span> dari 604 halaman tersimpan
								{:else}
									Simpan Al-Qur'an agar tetap terbuka saat tanpa internet
								{/if}
							</p>
						</div>
						<button
							type="button"
							disabled={sedangUnduh}
							onclick={onUnduhSemua}
							class="btn btn-sm btn-kotak shrink-0 {statusSimpanan.siap ? 'btn-garis' : 'btn-tembaga'}"
						>
							{sedangUnduh ? 'Menyimpan...' : statusSimpanan.siap ? 'Perbarui' : 'Simpan Semua'}
						</button>
					</div>

					{#if sedangUnduh}
						<div class="h-2 overflow-hidden rounded-full bg-[#efe6d8]">
							<div
								class="h-full bg-[#c58f5c] transition-all duration-200"
								style:width="{progresUnduh.persen}%"
							></div>
						</div>
					{/if}

					{#if galatUnduh}
						<p class="text-xs font-semibold text-[#7d4e21]">{galatUnduh}</p>
					{/if}
				</div>
			</div>
		</div>
	</div>
{/if}
