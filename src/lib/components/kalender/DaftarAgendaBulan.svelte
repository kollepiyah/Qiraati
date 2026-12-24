<script lang="ts">
	import type { AgendaItem } from '#lib/data/konten';
	import {
		formatBulanTahun,
		formatHariSingkat,
		formatRentangTanggal,
		hitungJumlahHari
	} from '#lib/utils/tanggal';

	interface Props {
		bulanAktif: string;
		bulanHariIni: string;
		daftar: AgendaItem[];
		saring: 'semua' | 'kegiatan' | 'libur';
		tanggalTerpilih: string | null;
		onsaring: (jenis: 'semua' | 'kegiatan' | 'libur') => void;
		onpilihAgenda: (item: AgendaItem) => void;
		onkeBulanIni: () => void;
	}

	let {
		bulanAktif,
		bulanHariIni,
		daftar,
		saring,
		tanggalTerpilih,
		onsaring,
		onpilihAgenda,
		onkeBulanIni
	}: Props = $props();

	const PILIHAN_SARING: ReadonlyArray<{ kode: 'semua' | 'kegiatan' | 'libur'; label: string }> = [
		{ kode: 'semua', label: 'Semua' },
		{ kode: 'kegiatan', label: 'Kegiatan Cabang' },
		{ kode: 'libur', label: 'Libur Nasional' }
	];
</script>

<section aria-label="Daftar agenda bulan berjalan" class="space-y-3">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<h2 class="font-serif-judul text-lg font-semibold text-[#1a2332] sm:text-xl">
			Agenda {formatBulanTahun(bulanAktif)}
		</h2>
		<span class="angka text-xs font-semibold text-[#4f5b6d]">
			{daftar.length > 0 ? `${daftar.length} jadwal` : 'Tidak ada jadwal'}
		</span>
	</div>

	<div role="group" aria-label="Saring jenis agenda" class="flex flex-wrap gap-2">
		{#each PILIHAN_SARING as p (p.kode)}
			<button
				type="button"
				aria-pressed={saring === p.kode}
				onclick={() => onsaring(p.kode)}
				class="btn btn-sm !min-h-[38px] {saring === p.kode ? 'btn-gelap' : 'btn-garis'}"
			>
				{p.label}
			</button>
		{/each}
	</div>

	{#if daftar.length === 0}
		<div class="rounded-[20px] border border-dashed border-[#b9ae9c] bg-white p-6 text-sm text-[#4f5b6d]">
			<p class="font-serif-judul text-base font-semibold text-[#1a2332]">
				Belum ada jadwal pada {formatBulanTahun(bulanAktif)}
			</p>
			<p class="mt-1 text-xs leading-relaxed sm:text-sm">
				Tidak ada agenda untuk pilihan saring ini. Anda tetap bisa mengetuk tanggal mana saja di kisi kalender untuk melihat tanggal Hijriah dan pasaran Jawa.
			</p>
			{#if bulanAktif !== bulanHariIni || saring !== 'semua'}
				<div class="mt-4 flex flex-wrap gap-2">
					{#if saring !== 'semua'}
						<button type="button" onclick={() => onsaring('semua')} class="btn btn-sm btn-garis">
							Tampilkan Semua
						</button>
					{/if}
					{#if bulanAktif !== bulanHariIni}
						<button type="button" onclick={onkeBulanIni} class="btn btn-sm btn-gelap">
							Kembali ke {formatBulanTahun(bulanHariIni)}
						</button>
					{/if}
				</div>
			{/if}
		</div>
	{:else}
		<ul class="m-0 list-none divide-y divide-[#e4dbc9] overflow-hidden rounded-[20px] border border-[#e4dbc9] bg-white p-0 shadow-[0_8px_22px_-16px_rgba(26,35,50,0.16)]">
			{#each daftar as item (item.id)}
				<li>
					<button
						type="button"
						onclick={() => onpilihAgenda(item)}
						class="grid w-full grid-cols-[64px_minmax(0,1fr)] items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#f7f2ea] sm:grid-cols-[84px_minmax(0,1fr)] {tanggalTerpilih === item.mulai
							? 'bg-[#f2e5d3]/65'
							: 'bg-white'}"
					>
						<span class="flex flex-col items-start">
							<span class="angka text-sm font-bold leading-tight {item.jenis === 'libur' ? 'text-[#b42318]' : 'text-[#7d4e21]'}">
								{formatHariSingkat(item.mulai)}
							</span>
							{#if item.akhir && item.akhir !== item.mulai}
								<span class="angka mt-0.5 text-[11px] text-[#4f5b6d]">
									{hitungJumlahHari(item.mulai, item.akhir)} hari
								</span>
							{/if}
						</span>

						<span class="flex min-w-0 flex-col gap-0.5">
							<span class="inline-flex items-center gap-1.5 text-[11px] font-bold {item.jenis === 'libur' ? 'text-[#b42318]' : 'text-[#7d4e21]'}">
								{#if item.akhir && item.akhir !== item.mulai}
									<span
										class="rentang w-5 {item.jenis === 'libur' ? 'rentang-libur' : 'rentang-terang'}"
										aria-hidden="true"
									></span>
								{:else if item.jenis === 'libur'}
									<span class="h-[6.5px] w-[6.5px] rounded-full border-[1.75px] border-[#b42318] bg-white" aria-hidden="true"></span>
								{:else}
									<span class="h-[6.5px] w-[6.5px] rounded-full bg-[#7d4e21]" aria-hidden="true"></span>
								{/if}
								<span>{item.jenis === 'libur' ? 'Libur Nasional' : 'Kegiatan Cabang'}</span>
							</span>

							<span class="text-sm font-bold leading-snug text-[#1a2332] sm:text-[15px]">
								{item.judul}
							</span>

							<span class="angka text-xs text-[#4f5b6d]">
								{#if item.jenis === 'libur'}
									{formatRentangTanggal(item.mulai, item.akhir)}
								{:else}
									{[item.jam ? `${item.jam} WIB` : '', item.tempat].filter(Boolean).join(' • ') ||
										formatRentangTanggal(item.mulai, item.akhir)}
								{/if}
							</span>
						</span>
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</section>
