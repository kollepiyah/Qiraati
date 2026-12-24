<script lang="ts">
	import { formatTanggalPanjang } from '#lib/utils/tanggal';
	import {
		gayaSegmenRentang,
		type BarisMingguKalender,
		type SelTanggalKalender
	} from './helperKalender';

	interface Props {
		mingguList: BarisMingguKalender[];
		tanggalTerpilih: string | null;
		onpilihTanggal: (iso: string) => void;
		gayaAmmu?: boolean;
	}

	let { mingguList, tanggalTerpilih, onpilihTanggal, gayaAmmu = false }: Props = $props();

	const HARI_SINGKAT = ['Ahad', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const;

	function labelAksesibilitasSel(sel: SelTanggalKalender): string {
		const ketAgenda =
			sel.agenda.length > 0
				? `, ada ${sel.agenda.map((a) => a.judul).join(', ')}`
				: ', tidak ada kegiatan';
		return `${formatTanggalPanjang(sel.iso)}${sel.isHariIni ? ', hari ini' : ''}, ${sel.hijriTeks}, pasaran ${sel.pasaran}${ketAgenda}`;
	}
</script>

{#if gayaAmmu}
	<!-- Kisi Kalender gaya Ammu HP (kisi-nu) dengan garis tipis & variabel tema --app-* -->
	<div
		class="overflow-hidden rounded-[16px]"
		style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
	>
		<div
			aria-hidden="true"
			class="grid grid-cols-7"
			style="background-color: var(--app-surface-alt); border-bottom: 1px solid var(--app-line);"
		>
			{#each HARI_SINGKAT as hari, idx}
				<span
					class="py-2 text-center text-[10.5px] font-extrabold tracking-[0.04em] uppercase"
					style="color: {idx === 0 ? 'var(--app-ahad)' : idx === 5 ? 'var(--app-jumat)' : 'var(--app-muted)'};"
				>
					{hari}
				</span>
			{/each}
		</div>

		<div class="grid grid-cols-7">
			{#each mingguList as minggu (minggu.indeks)}
				{#each minggu.potongan as sel, kolIdx (`${minggu.indeks}-${kolIdx}`)}
					{#if !sel}
						<div
							aria-hidden="true"
							class="h-[62px] opacity-45"
							style="background-color: var(--app-bg); border-bottom: 1px solid var(--app-line); {kolIdx < 6
								? 'border-right: 1px solid var(--app-line);'
								: ''}"
						></div>
					{:else}
						<button
							type="button"
							onclick={() => onpilihTanggal(sel.iso)}
							aria-current={sel.isHariIni ? 'date' : undefined}
							aria-pressed={tanggalTerpilih === sel.iso}
							aria-label={labelAksesibilitasSel(sel)}
							class="relative flex h-[62px] min-w-0 flex-col items-center justify-center px-0.5 pt-3 pb-2.5 text-center transition-colors focus-visible:z-10"
							style="border-bottom: 1px solid var(--app-line); {kolIdx < 6
								? 'border-right: 1px solid var(--app-line);'
								: ''} background-color: {sel.isHariIni
								? 'var(--app-accent-soft)'
								: tanggalTerpilih === sel.iso
									? 'var(--app-surface-alt)'
									: 'transparent'}; {sel.isHariIni
								? 'outline: 2px solid var(--app-accent); outline-offset: -2px;'
								: tanggalTerpilih === sel.iso
									? 'box-shadow: inset 0 0 0 1.5px var(--app-accent-teks);'
									: ''}"
						>
							<span
								aria-hidden="true"
								class="arab absolute top-[4px] left-[5px] text-[10px] leading-none"
								style="color: {sel.hijriTanggal === 1 ? 'var(--app-accent-teks)' : 'var(--app-muted-2)'};"
							>
								{sel.hijriArab}
							</span>

							<span
								aria-hidden="true"
								class="angka text-[15.5px] leading-[1.05] font-extrabold"
								style="color: {sel.isMinggu
									? 'var(--app-ahad)'
									: sel.kolom === 5
										? 'var(--app-jumat)'
										: 'var(--app-ink)'};"
							>
								{sel.hari}
							</span>

							<span
								aria-hidden="true"
								class="mt-0.5 max-w-full truncate text-[9px] leading-none font-medium"
								style="color: var(--app-muted);"
							>
								{sel.pasaran}
							</span>

							{#if sel.agenda.length > 0}
								<span
									aria-hidden="true"
									class="absolute bottom-[4px] h-[6px] w-[6px] rounded-full"
									style="background-color: var(--app-accent);"
								></span>
							{/if}
						</button>
					{/if}
				{/each}
			{/each}
		</div>

		<div
			aria-label="Keterangan kalender"
			class="flex items-center justify-between gap-2 px-3 py-2 text-[11px]"
			style="background-color: var(--app-surface-alt); border-top: 1px solid var(--app-line); color: var(--app-muted);"
		>
			<span class="inline-flex items-center gap-1.5">
				<span class="h-[6px] w-[6px] rounded-full" style="background-color: var(--app-accent);" aria-hidden="true"></span>
				<span>Ada agenda kegiatan</span>
			</span>
			<span>Ahad merah · Jumat hijau</span>
		</div>
	</div>
{:else}
<div class="overflow-hidden rounded-[22px] border border-[#e4dbc9] bg-white shadow-[0_10px_28px_-16px_rgba(26,35,50,0.16)]">
	<!-- Tajuk 7 hari mulai Ahad -->
	<div
		aria-hidden="true"
		class="grid grid-cols-7 border-b border-[#e4dbc9] bg-[#f7f2ea]"
	>
		{#each HARI_SINGKAT as hari, idx}
			<span
				class="py-2.5 text-center text-xs font-bold tracking-wide {idx === 0
					? 'text-[#b42318]'
					: 'text-[#4f5b6d]'}"
			>
				{hari}
			</span>
		{/each}
	</div>

	<!-- Baris minggu -->
	<div class="divide-y divide-[#e4dbc9]">
		{#each mingguList as minggu (minggu.indeks)}
			<div class="relative grid grid-cols-7">
				{#each minggu.potongan as sel, kolIdx (kolIdx)}
					{#if !sel}
						<div
							aria-hidden="true"
							class="border-r border-[#e4dbc9] bg-[#faf7f2] last:border-r-0 {minggu.duaLajur
								? 'min-h-[76px] sm:min-h-[96px]'
								: 'min-h-[68px] sm:min-h-[86px]'}"
						></div>
					{:else}
						<button
							type="button"
							onclick={() => onpilihTanggal(sel.iso)}
							aria-current={sel.isHariIni ? 'date' : undefined}
							aria-pressed={tanggalTerpilih === sel.iso}
							aria-label={labelAksesibilitasSel(sel)}
							class="group relative flex min-w-0 flex-col items-center justify-start border-r border-[#e4dbc9] px-0.5 pt-1 text-center transition-colors last:border-r-0 focus-visible:z-10 {minggu.duaLajur
								? 'min-h-[76px] pb-7 sm:min-h-[96px] sm:pb-9'
								: 'min-h-[68px] pb-5 sm:min-h-[86px] sm:pb-7'} {tanggalTerpilih === sel.iso
								? 'bg-[#f2e5d3]/85 shadow-[inset_0_0_0_2px_#1a2332]'
								: sel.isHariIni
									? 'bg-[#f2e5d3]/55 shadow-[inset_0_0_0_2px_#c58f5c]'
									: 'bg-white hover:bg-[#f7f2ea]'}"
						>
							<span class="flex min-h-[14px] w-full items-start justify-between px-0.5 sm:px-1.5">
								{#if sel.isHariIni}
									<span
										aria-hidden="true"
										class="rounded bg-[#1a2332] px-1 py-px text-[8px] font-bold leading-none text-[#f7f2ea] sm:text-[9px]"
									>
										Kini
									</span>
								{/if}
								<span
									aria-hidden="true"
									class="arab ml-auto text-[12px] leading-none sm:text-[14px] {sel.hijriTanggal === 1
										? 'font-bold text-[#7d4e21]'
										: 'text-[#4f5b6d]'}"
								>
									{sel.hijriArab}
								</span>
							</span>

							<span
								aria-hidden="true"
								class="angka mt-0.5 text-[16px] font-bold leading-tight sm:text-[19px] {sel.isMinggu
									? 'text-[#b42318]'
									: sel.isHariIni
										? 'text-[#7d4e21]'
										: 'text-[#1a2332]'}"
							>
								{sel.hari}
							</span>

							<span
								aria-hidden="true"
								class="mt-0.5 max-w-full truncate px-0.5 text-[9.5px] leading-tight text-[#4f5b6d] sm:text-[11px]"
							>
								{sel.pasaran}
							</span>
						</button>
					{/if}
				{/each}

				<!-- Lapisan jalur penanda rentang multi-hari (garis bertitik khas) dan titik harian -->
				<div
					aria-hidden="true"
					class="pointer-events-none absolute inset-x-0 bottom-1 {minggu.duaLajur
						? 'h-[24px] sm:h-[32px]'
						: 'h-[14px] sm:h-[20px]'}"
				>
					{#each minggu.rentang as r (`${r.id}-${minggu.indeks}`)}
						<span
							class="absolute flex h-[8px] items-center"
							style={gayaSegmenRentang(r)}
						>
							{#if r.punyaTitikAwal}
								<span
									class="absolute left-0 top-1/2 h-[7px] w-[7px] -translate-y-1/2 rounded-full {r.jenis === 'korcam'
										? 'bg-[#1a2332]'
										: 'bg-[#7d4e21]'}"
								></span>
							{/if}
							<i
								class="block h-[2px] w-full rounded-full {r.jenis === 'korcam'
									? 'bg-[#1a2332]'
									: 'bg-[#7d4e21]'}"
							></i>
							{#if r.punyaTitikAkhir}
								<span
									class="absolute right-0 top-1/2 h-[7px] w-[7px] -translate-y-1/2 rounded-full {r.jenis === 'korcam'
										? 'bg-[#1a2332]'
										: 'bg-[#7d4e21]'}"
								></span>
							{/if}
							{#if r.punyaTitikAwal}
								<span
									class="hidden sm:block absolute bottom-[8px] left-[2px] max-w-[160px] truncate text-[10px] font-bold leading-none {r.jenis === 'korcam'
										? 'text-[#1a2332]'
										: 'text-[#7d4e21]'}"
								>
									{r.judul}
								</span>
							{/if}
						</span>
					{/each}

					{#each minggu.titikTunggal as t (`${t.kolom}-${minggu.indeks}`)}
						<span
							class="absolute inline-flex -translate-x-1/2 items-center gap-1"
							style="left:calc(({t.kolom + 0.5} / 7) * 100%);bottom:{t.lajur === 1 ? '13px' : '3px'};"
						>
							{#each t.jenisList as jenis}
								{#if jenis === 'korcam'}
									<span class="block h-[7px] w-[7px] rounded-full border-[1.75px] border-[#1a2332] bg-white"></span>
								{:else}
									<span class="block h-[7px] w-[7px] rounded-full bg-[#7d4e21]"></span>
								{/if}
							{/each}
						</span>
					{/each}
				</div>
			</div>
		{/each}
	</div>

	<!-- Legenda penanda -->
	<div
		aria-label="Keterangan tanda kalender"
		class="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#e4dbc9] bg-[#f7f2ea] px-4 py-2.5 text-xs text-[#4f5b6d]"
	>
		<span class="inline-flex items-center gap-1.5">
			<span class="block h-[7px] w-[7px] rounded-full bg-[#7d4e21]" aria-hidden="true"></span>
			<span>Agenda Umum</span>
		</span>
		<span class="inline-flex items-center gap-1.5">
			<span class="block h-[7px] w-[7px] rounded-full border-[1.75px] border-[#1a2332] bg-white" aria-hidden="true"></span>
			<span>Agenda Korcam</span>
		</span>
		<span class="inline-flex items-center gap-1.5">
			<span class="rentang rentang-terang w-6" aria-hidden="true"></span>
			<span>Beberapa hari</span>
		</span>
	</div>
</div>
{/if}
