<script lang="ts">
	// Modal Pengaturan Baca Al-Qur'an (disamakan persis dengan QuranBacaView Ammu).
	import { qariTerpakai, type QariItem } from '#lib/quran/waqaf';
	import type {
		PengaturanBacaQuran,
		ProgresUnduhQuran,
		StatusSimpananQuran
	} from '#lib/quran/layanan';

	let {
		terbuka = false,
		prefs,
		daftarQari = [],
		statusSimpanan,
		sedangUnduh = false,
		progresUnduh,
		galatUnduh = '',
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
		onTutup: () => void;
		onUbahPrefs: (patch: Partial<PengaturanBacaQuran>) => void;
		onUnduhSemua: () => void;
	} = $props();

	const PILIHAN_LATAR = [
		{ v: 'auto', l: 'Ikuti Tema' },
		{ v: 'kertas', l: 'Kertas' },
		{ v: 'gelap', l: 'Gelap' }
	] as const;

	$effect(() => {
		if (!terbuka) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onTutup();
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	});
</script>

{#if terbuka}
	<div class="app-lapis app-lapis-tengah z-[70] flex items-end justify-center sm:items-center sm:p-4">
		<button
			type="button"
			aria-label="Tutup pengaturan baca"
			onclick={onTutup}
			class="absolute inset-0 border-0 bg-black/50 p-0"
		></button>
		<div
			role="dialog"
			aria-modal="true"
			aria-label="Pengaturan baca Al-Qur'an"
			tabindex="-1"
			class="relative z-10 w-full max-w-md space-y-4 rounded-t-3xl p-4 shadow-2xl sm:rounded-3xl"
			style="background-color: var(--app-surface); color: var(--app-ink); border: 1px solid var(--app-line); padding-bottom: calc(1.1rem + var(--aman-lembar));"
		>
			<div class="flex items-center justify-between">
				<h3 class="text-sm font-bold" style="color: var(--app-ink);">Pengaturan Baca Al-Qur'an</h3>
				<button
					type="button"
					aria-label="Tutup pengaturan baca"
					onclick={onTutup}
					class="inline-flex h-9 w-9 items-center justify-center rounded-lg"
					style="color: var(--app-muted);"
				>
					<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M18 6L6 18M6 6l12 12" />
					</svg>
				</button>
			</div>

			<div class="space-y-1.5">
				<p class="m-0 text-[11px] font-bold uppercase" style="color: var(--app-muted);">
					Latar Mushaf
				</p>
				<div class="grid grid-cols-3 gap-1.5">
					{#each PILIHAN_LATAR as o (o.v)}
						<button
							type="button"
							aria-pressed={prefs.temaKertas === o.v}
							onclick={() => onUbahPrefs({ temaKertas: o.v })}
							class="min-h-[40px] rounded-xl text-xs font-bold transition"
							style="background-color: {prefs.temaKertas === o.v
								? 'var(--app-accent)'
								: 'transparent'}; color: {prefs.temaKertas === o.v
								? 'var(--app-accent-btn-ink)'
								: 'var(--app-muted)'}; border: 1px solid {prefs.temaKertas === o.v
								? 'var(--app-accent)'
								: 'var(--app-line-strong)'};"
						>
							{o.l}
						</button>
					{/each}
				</div>
			</div>

			<div class="space-y-1.5">
				<label
					for="pilih-qari-mushaf"
					class="block text-[11px] font-bold uppercase"
					style="color: var(--app-muted);"
				>
					Qari Murottal
				</label>
				<select
					id="pilih-qari-mushaf"
					value={qariTerpakai(daftarQari, prefs.qari)}
					onchange={(e) => onUbahPrefs({ qari: (e.currentTarget as HTMLSelectElement).value })}
					class="min-h-[42px] w-full rounded-xl px-3 text-xs font-bold outline-none"
					style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
				>
					{#each daftarQari as q (q.id)}
						<option value={q.id}>{q.nama}</option>
					{/each}
				</select>
			</div>

			<label class="flex min-h-[36px] cursor-pointer items-center justify-between gap-2 text-xs font-bold">
				<span>Tampilkan tanda waqaf</span>
				<input
					type="checkbox"
					checked={prefs.tampilWaqaf}
					onchange={(e) => onUbahPrefs({ tampilWaqaf: (e.currentTarget as HTMLInputElement).checked })}
					class="h-4 w-4 accent-[#c58f5c]"
				/>
			</label>

			<label class="flex min-h-[36px] cursor-pointer items-center justify-between gap-2 text-xs font-bold">
				<span>Layar tetap menyala saat membaca</span>
				<input
					type="checkbox"
					checked={prefs.layarMenyala}
					onchange={(e) => onUbahPrefs({ layarMenyala: (e.currentTarget as HTMLInputElement).checked })}
					class="h-4 w-4 accent-[#c58f5c]"
				/>
			</label>

			<div
				class="flex items-center justify-between gap-2 pt-3"
				style="border-top: 1px solid var(--app-line);"
			>
				<div class="min-w-0">
					<p class="m-0 text-xs font-bold">Data Al-Qur'an Offline</p>
					<p class="m-0 truncate text-[11px]" style="color: var(--app-muted);">
						{#if sedangUnduh}
							Mengunduh… <span class="angka">{progresUnduh.persen}%</span>
						{:else if statusSimpanan.siap}
							Tersimpan offline di perangkat
						{:else}
							Belum diunduh ke perangkat
						{/if}
					</p>
				</div>
				<button
					type="button"
					disabled={sedangUnduh}
					onclick={onUnduhSemua}
					class="min-h-[36px] shrink-0 rounded-xl px-3 text-xs font-bold disabled:opacity-50"
					style="background-color: var(--app-accent-soft); color: var(--app-accent-teks);"
				>
					{statusSimpanan.siap ? 'Perbarui' : 'Unduh'}
				</button>
			</div>

			{#if galatUnduh}
				<p class="m-0 text-[11px] font-semibold" style="color: var(--app-ahad);">{galatUnduh}</p>
			{/if}

			<p class="m-0 text-center text-[10.5px]" style="color: var(--app-muted);">
				Ketuk layar untuk bilah navigasi &middot; Tekan lama ayat untuk audio &amp; terjemahan.
			</p>
		</div>
	</div>
{/if}
