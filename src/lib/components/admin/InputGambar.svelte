<script lang="ts">
	// Input gambar ganda: bisa pilih berkas dari perangkat (data URL untuk pratinjau lokal)
	// atau tempel tautan gambar. Nanti saat Supabase Storage aktif, unggahan otomatis ke bucket.
	interface Props {
		label: string;
		bantu?: string;
		value: string;
		onchange: (baru: string) => void;
	}

	let { label, bantu = '', value, onchange }: Props = $props();
	let galat = $state('');

	function pilihBerkas(e: Event) {
		galat = '';
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		if (!file.type.startsWith('image/')) {
			galat = 'Pilih berkas gambar (PNG, JPG, atau WebP).';
			return;
		}
		if (file.size > 3 * 1024 * 1024) {
			galat = 'Ukuran gambar melebihi 3 MB. Perkecil gambar terlebih dahulu.';
			return;
		}
		const reader = new FileReader();
		reader.onload = () => {
			if (typeof reader.result === 'string') onchange(reader.result);
		};
		reader.readAsDataURL(file);
		input.value = '';
	}
</script>

<div class="space-y-2 rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] p-4">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<span class="text-xs font-bold text-[#1a2332]">{label}</span>
		<div class="flex items-center gap-2">
			<label class="btn btn-sm btn-garis btn-kotak !min-h-[34px] !px-3 !text-xs">
				<span>Pilih gambar</span>
				<input type="file" accept="image/*" onchange={pilihBerkas} class="sr-only" />
			</label>
			{#if value}
				<button
					type="button"
					onclick={() => onchange('')}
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
		oninput={(e) => onchange((e.currentTarget as HTMLInputElement).value)}
		class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-xs text-[#1a2332]"
	/>

	{#if galat}
		<p class="text-xs font-semibold text-[#b42318]">{galat}</p>
	{/if}

	{#if value}
		<div class="overflow-hidden rounded-xl border border-[#e4dbc9] bg-[#1a2332]/90 p-3">
			<img src={value} alt="Pratinjau {label}" class="mx-auto max-h-40 w-auto object-contain" />
		</div>
	{/if}
</div>
