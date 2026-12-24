<script lang="ts">
	import type { AgendaItem } from '#lib/data/konten';
	import { situs } from '#lib/stores/situs.svelte';
	import { buatKontenIcs, namaBerkasIcs } from '#lib/utils/ics';
	import {
		buatTeksBagikanAgenda,
		formatRentangTanggal,
		formatTanggalPanjang,
		hitungHijriah,
		hitungJumlahHari,
		hitungPasaran
	} from '#lib/utils/tanggal';
	import { keAngkaArab } from './helperKalender';

	interface Props {
		tanggalIso: string;
		hariIniIso: string;
		daftarAgenda: AgendaItem[];
		koreksiHijriah: number;
		modeSheet?: boolean;
		ontutup?: () => void;
	}

	let {
		tanggalIso,
		hariIniIso,
		daftarAgenda,
		koreksiHijriah,
		modeSheet = false,
		ontutup
	}: Props = $props();

	let umpanBalik = $state<Record<string, string>>({});

	const idt = $derived(situs.pengaturan.identitas);
	const masehiLengkap = $derived(formatTanggalPanjang(tanggalIso));
	const hijri = $derived(hitungHijriah(tanggalIso, koreksiHijriah));
	const hijriArab = $derived(keAngkaArab(hijri.tanggal));
	const pasaran = $derived(hitungPasaran(tanggalIso));
	const adalahHariIni = $derived(tanggalIso === hariIniIso);

	function buatTautanWhatsApp(item: AgendaItem): string {
		const teks = buatTeksBagikanAgenda(item, idt.nama_situs, idt.domain);
		return `https://wa.me/?text=${encodeURIComponent(teks)}`;
	}

	async function salinTeksWa(item: AgendaItem) {
		const teks = buatTeksBagikanAgenda(item, idt.nama_situs, idt.domain);
		try {
			await navigator.clipboard.writeText(teks);
			umpanBalik = { ...umpanBalik, [item.id]: 'Teks agenda tersalin, siap ditempel di WhatsApp.' };
		} catch {
			const ta = document.createElement('textarea');
			ta.value = teks;
			ta.style.cssText = 'position:fixed;left:-9999px';
			document.body.append(ta);
			ta.select();
			try {
				document.execCommand('copy');
				umpanBalik = { ...umpanBalik, [item.id]: 'Teks agenda tersalin, siap ditempel di WhatsApp.' };
			} catch {
				umpanBalik = { ...umpanBalik, [item.id]: 'Silakan tekan tombol Bagikan ke WhatsApp di atas.' };
			}
			ta.remove();
		}
	}

	function unduhIcs(item: AgendaItem) {
		const konten = buatKontenIcs(item, idt.domain);
		const nama = namaBerkasIcs(item.judul);
		const blob = new Blob([konten], { type: 'text/calendar;charset=utf-8' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = nama;
		document.body.append(a);
		a.click();
		a.remove();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
		umpanBalik = { ...umpanBalik, [item.id]: `Berkas kalender diunduh: ${nama}` };
	}

	$effect(() => {
		// Bersihkan pesan umpan balik saat tanggal berganti
		void tanggalIso;
		umpanBalik = {};
	});
</script>

<div class="{modeSheet ? '' : 'rounded-[22px] border border-[#e4dbc9] bg-white p-5 shadow-[0_10px_28px_-16px_rgba(26,35,50,0.16)]'}">
	<div class="flex items-start justify-between gap-3 {modeSheet ? 'border-b border-[#e4dbc9] pb-3.5' : 'border-b border-[#e4dbc9] pb-3.5'}">
		<div class="min-w-0">
			<div class="flex flex-wrap items-center gap-2">
				<h2 class="font-serif-judul text-lg font-semibold leading-snug text-[#1a2332] sm:text-xl">
					{masehiLengkap}
				</h2>
				{#if adalahHariIni}
					<span class="rounded-full bg-[#f2e5d3] px-2.5 py-0.5 text-[11px] font-bold text-[#7d4e21]">
						Hari ini
					</span>
				{/if}
			</div>
			<div class="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs text-[#4f5b6d] sm:text-sm">
				<span class="angka font-semibold text-[#7d4e21]">
					{hijri.teks} (<span class="arab text-base">{hijriArab}</span>)
				</span>
				<span>Pasaran {pasaran}</span>
			</div>
		</div>

		{#if modeSheet && ontutup}
			<button
				type="button"
				onclick={ontutup}
				aria-label="Tutup rincian tanggal"
				class="btn btn-ikon btn-garis shrink-0"
			>
				<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
					<line x1="6" y1="6" x2="18" y2="18" />
					<line x1="18" y1="6" x2="6" y2="18" />
				</svg>
			</button>
		{/if}
	</div>

	<div class="mt-4 space-y-5">
		{#if daftarAgenda.length === 0}
			<div class="rounded-2xl border border-dashed border-[#b9ae9c] bg-[#faf7f2] p-4 text-sm text-[#4f5b6d]">
				<p class="font-semibold text-[#1a2332]">Tidak ada kegiatan atau libur pada tanggal ini.</p>
				<p class="mt-1 text-xs leading-relaxed">
					Ketuk tanggal bertanda titik atau garis bertitik untuk melihat rincian acara cabang dan menyimpannya ke kalender HP.
				</p>
			</div>
		{:else}
			{#each daftarAgenda as item (item.id)}
				<article class="space-y-3 border-b border-[#e4dbc9] pb-4 last:border-b-0 last:pb-0">
					<div class="space-y-1">
						<div class="inline-flex items-center gap-2 text-xs font-bold {item.jenis === 'libur' ? 'text-[#b42318]' : 'text-[#7d4e21]'}">
							{#if item.akhir && item.akhir !== item.mulai}
								<span
									class="rentang w-5 {item.jenis === 'libur' ? 'rentang-libur' : 'rentang-terang'}"
									aria-hidden="true"
								></span>
							{:else if item.jenis === 'libur'}
								<span class="h-[7px] w-[7px] rounded-full border-[1.75px] border-[#b42318] bg-white" aria-hidden="true"></span>
							{:else}
								<span class="h-[7px] w-[7px] rounded-full bg-[#7d4e21]" aria-hidden="true"></span>
							{/if}
							<span>
								{item.jenis === 'libur'
									? 'Hari libur nasional'
									: item.akhir && item.akhir !== item.mulai
										? `Kegiatan cabang (${hitungJumlahHari(item.mulai, item.akhir)} hari)`
										: 'Kegiatan cabang'}
							</span>
						</div>
						<h3 class="font-serif-judul text-base font-semibold leading-snug text-[#1a2332] sm:text-lg">
							{item.judul}
						</h3>
					</div>

					<dl class="m-0 space-y-2 text-xs sm:text-sm">
						<div class="grid grid-cols-[78px_1fr] gap-2">
							<dt class="font-semibold text-[#4f5b6d]">Tanggal</dt>
							<dd class="angka m-0 font-semibold text-[#1a2332]">
								{formatRentangTanggal(item.mulai, item.akhir)}
							</dd>
						</div>
						{#if item.jenis === 'libur'}
							<div class="grid grid-cols-[78px_1fr] gap-2">
								<dt class="font-semibold text-[#4f5b6d]">Waktu</dt>
								<dd class="m-0 text-[#1a2332]">Sehari penuh</dd>
							</div>
						{:else}
							{#if item.jam}
								<div class="grid grid-cols-[78px_1fr] gap-2">
									<dt class="font-semibold text-[#4f5b6d]">Jam</dt>
									<dd class="angka m-0 text-[#1a2332]">{item.jam} WIB</dd>
								</div>
							{/if}
							{#if item.tempat}
								<div class="grid grid-cols-[78px_1fr] gap-2">
									<dt class="font-semibold text-[#4f5b6d]">Tempat</dt>
									<dd class="m-0 text-[#1a2332]">{item.tempat}</dd>
								</div>
							{/if}
							{#if item.peserta}
								<div class="grid grid-cols-[78px_1fr] gap-2">
									<dt class="font-semibold text-[#4f5b6d]">Peserta</dt>
									<dd class="m-0 text-[#1a2332]">{item.peserta}</dd>
								</div>
							{/if}
						{/if}
						{#if item.catatan}
							<div class="grid grid-cols-[78px_1fr] gap-2">
								<dt class="font-semibold text-[#4f5b6d]">Catatan</dt>
								<dd class="m-0 leading-relaxed text-[#1a2332]">{item.catatan}</dd>
							</div>
						{/if}
					</dl>

					<div class="flex flex-col gap-2 pt-1 sm:flex-row sm:flex-wrap">
						<a
							href={buatTautanWhatsApp(item)}
							target="_blank"
							rel="noopener noreferrer"
							class="btn btn-sm btn-gelap btn-kotak flex-1"
						>
							Bagikan ke WhatsApp
						</a>
						<button
							type="button"
							onclick={() => unduhIcs(item)}
							class="btn btn-sm btn-tembaga btn-kotak flex-1"
						>
							Simpan ke Kalender HP
						</button>
						<button
							type="button"
							onclick={() => salinTeksWa(item)}
							class="btn btn-sm btn-garis btn-kotak w-full sm:w-auto"
						>
							Salin Teks
						</button>
					</div>

					{#if umpanBalik[item.id]}
						<p role="status" aria-live="polite" class="text-xs font-bold text-[#1d6b43]">
							{umpanBalik[item.id]}
						</p>
					{/if}
				</article>
			{/each}
		{/if}
	</div>
</div>
