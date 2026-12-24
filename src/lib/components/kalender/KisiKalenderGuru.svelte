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
	}

	let { mingguList, tanggalTerpilih, onpilihTanggal }: Props = $props();

	const HARI_SINGKAT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const;

	function labelAksesibilitasSel(sel: SelTanggalKalender): string {
		const ketAgenda =
			sel.agenda.length > 0
				? `, ada ${sel.agenda.map((a) => a.judul).join(', ')}`
				: ', tidak ada kegiatan';
		return `${formatTanggalPanjang(sel.iso)}${sel.isHariIni ? ', hari ini' : ''}, ${sel.hijriTeks}, pasaran ${sel.pasaran}${ketAgenda}`;
	}
</script>

<div class="overflow-hidden rounded-[22px] border border-[#e4dbc9] bg-white shadow-[0_10px_28px_-16px_rgba(26,35,50,0.16)]">
	<!-- Tajuk 7 hari mulai Minggu -->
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
								class="angka mt-0.5 text-[16px] font-bold leading-tight sm:text-[19px] {sel.isMinggu || sel.isLibur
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
									class="absolute left-0 top-1/2 h-[7px] w-[7px] -translate-y-1/2 rounded-full {r.jenis === 'libur'
										? 'bg-[#b42318]'
										: 'bg-[#7d4e21]'}"
								></span>
							{/if}
							<i
								class="block h-[2px] w-full rounded-full {r.jenis === 'libur'
									? 'bg-[#b42318]'
									: 'bg-[#7d4e21]'}"
							></i>
							{#if r.punyaTitikAkhir}
								<span
									class="absolute right-0 top-1/2 h-[7px] w-[7px] -translate-y-1/2 rounded-full {r.jenis === 'libur'
										? 'bg-[#b42318]'
										: 'bg-[#7d4e21]'}"
								></span>
							{/if}
							{#if r.punyaTitikAwal}
								<span
									class="hidden sm:block absolute bottom-[8px] left-[2px] max-w-[160px] truncate text-[10px] font-bold leading-none {r.jenis === 'libur'
										? 'text-[#b42318]'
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
								{#if jenis === 'libur'}
									<span class="block h-[7px] w-[7px] rounded-full border-[1.75px] border-[#b42318] bg-white"></span>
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
			<span>Kegiatan 1 hari</span>
		</span>
		<span class="inline-flex items-center gap-1.5">
			<span class="rentang rentang-terang w-6" aria-hidden="true"></span>
			<span>Beberapa hari</span>
		</span>
		<span class="inline-flex items-center gap-1.5">
			<span class="block h-[7px] w-[7px] rounded-full border-[1.75px] border-[#b42318] bg-white" aria-hidden="true"></span>
			<span>Hari libur nasional</span>
		</span>
	</div>
</div>
