<script lang="ts">
	// Input gambar ganda: pilih berkas dari perangkat (otomatis unggah ke Supabase Storage saat masuk,
	// atau fallback ke data URL lokal) maupun tempel tautan gambar secara langsung.
	import { unggahMediaQiraati, type FolderMediaQiraati } from '#lib/supabase/client';

	interface Props {
		label: string;
		bantu?: string;
		folder?: FolderMediaQiraati;
		value: string;
		onchange: (baru: string) => void;
	}

	let { label, bantu = '', folder = 'umum', value, onchange }: Props = $props();
	let sedangUnggah = $state(false);
	let infoUnggah = $state('');
	let galat = $state('');

	async function pilihBerkas(e: Event) {
		galat = '';
		infoUnggah = '';
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;

		sedangUnggah = true;
		try {
			const res = await unggahMediaQiraati(file, folder);
			if (res.galat || !res.url) {
				galat = res.galat || 'Gagal memuat berkas gambar.';
				return;
			}
			onchange(res.url);
			infoUnggah =
				res.sumber === 'storage'
					? 'Gambar diunggah ke penyimpanan resmi Supabase.'
					: 'Gambar dimuat dari perangkat lokal.';
		} finally {
			sedangUnggah = false;
		}
	}
</script>

<div class="space-y-2 rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] p-4">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<span class="text-xs font-bold text-[#1a2332]">{label}</span>
		<div class="flex items-center gap-2">
			<label class="btn btn-sm btn-garis btn-kotak !min-h-[34px] !px-3 !text-xs">
				<span>{sedangUnggah ? 'Mengunggah...' : 'Pilih gambar'}</span>
				<input
					type="file"
					accept="image/png,image/jpeg,image/webp,image/gif"
					disabled={sedangUnggah}
					onchange={pilihBerkas}
					class="sr-only"
				/>
			</label>
			{#if value}
				<button
					type="button"
					onclick={() => {
						infoUnggah = '';
						onchange('');
					}}
					class="btn btn-sm btn-garis btn-kotak !min-h-[34px] !px-3 !text-xs !text-[#b42318]"
				>
					Hapus
				</button>
			{/if}
		</div>
	</div>

	{#if bantu}
		<p class="text-xs text-[#4f5b6d]">{bantu}</p>
	{/if}

	<input
		type="text"
		{value}
		placeholder="Atau tempel alamat gambar (/img/... atau https://...)"
		oninput={(e) => {
			infoUnggah = '';
			onchange((e.currentTarget as HTMLInputElement).value);
		}}
		class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-xs text-[#1a2332]"
	/>

	{#if infoUnggah}
		<p class="text-[11px] font-semibold text-[#1d6b43]">{infoUnggah}</p>
	{/if}

	{#if galat}
		<p class="text-xs font-semibold text-[#b42318]">{galat}</p>
	{/if}

	{#if value}
		<div class="overflow-hidden rounded-xl border border-[#e4dbc9] bg-[#1a2332]/90 p-3">
			<img src={value} alt="Pratinjau {label}" class="mx-auto max-h-40 w-auto object-contain" />
		</div>
	{/if}
</div>
