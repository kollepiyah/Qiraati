<script lang="ts">
	import { page } from '$app/state';
	import { situs } from '#lib/stores/situs.svelte';
	import { appGuru } from '#lib/stores/appGuru.svelte';
	import { tutupDenganKembali } from '#lib/stores/langkahKembali.svelte';
	import { gerakCepat } from '#lib/utils/animasi';
	import { buatKontenIcs, namaBerkasIcs } from '#lib/utils/ics';
	import {
		buatTeksBagikanAgenda,
		formatRentangTanggal,
		hitungHijriah,
		hitungPasaran,
		labelJenisAgenda
	} from '#lib/utils/tanggal';

	let pesanStatus = $state('');
	let lembarEl = $state<HTMLElement | null>(null);

	const item = $derived(situs.rincianAgendaAktif);
	const idt = $derived(situs.pengaturan.identitas);
	const hijri = $derived(item ? hitungHijriah(item.mulai, situs.pengaturan.koreksi_hijriah) : null);
	const pasaran = $derived(item ? hitungPasaran(item.mulai) : '');
	const gelapApp = $derived(
		page.url.pathname.startsWith('/app') && appGuru.temaAktual === 'gelap'
	);

	tutupDenganKembali(
		() => Boolean(item),
		() => situs.tutupRincianAgenda()
	);

	$effect(() => {
		if (item && lembarEl) {
			pesanStatus = '';
			gerakCepat(lembarEl, { y: [26, 0], opacity: [0.35, 1] }, 0.22);
		}
	});

	$effect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape' && situs.rincianAgendaAktif) situs.tutupRincianAgenda();
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	});

	async function salinRincian() {
		if (!item) return;
		const teks = buatTeksBagikanAgenda(item, idt.nama_situs, idt.domain);
		try {
			await navigator.clipboard.writeText(teks);
			pesanStatus = 'Rincian kegiatan tersalin, siap ditempel ke WhatsApp.';
		} catch {
			const ta = document.createElement('textarea');
			ta.value = teks;
			ta.style.cssText = 'position:fixed;left:-9999px';
			document.body.append(ta);
			ta.select();
			try {
				document.execCommand('copy');
				pesanStatus = 'Rincian kegiatan tersalin, siap ditempel ke WhatsApp.';
			} catch {
				pesanStatus = 'Gagal menyalin otomatis. Silakan salin manual dari rincian di atas.';
			}
			ta.remove();
		}
	}

	function simpanKalender() {
		if (!item) return;
		const ics = buatKontenIcs(item, idt.domain);
		const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = namaBerkasIcs(item.judul);
		document.body.append(a);
		a.click();
		a.remove();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
		pesanStatus = 'Berkas pengingat kalender berhasil diunduh.';
	}
</script>

{#if item}
	<div
		role="dialog"
		aria-modal="true"
		aria-labelledby="judul-dialog-agenda"
		tabindex="-1"
		class="fixed inset-0 z-[100] flex items-center justify-center p-3.5 sm:p-5"
	>
		<button
			type="button"
			aria-label="Tutup latar belakang dialog"
			onclick={() => situs.tutupRincianAgenda()}
			class="fixed inset-0 border-0 p-0"
			style="background-color: {gelapApp ? 'rgba(6, 9, 15, 0.72)' : 'rgba(11, 16, 25, 0.6)'};"
		></button>
		<div
			bind:this={lembarEl}
			class="relative z-10 max-h-[86dvh] w-full max-w-[440px] overflow-y-auto rounded-[22px] p-4 shadow-2xl sm:p-5"
			style={gelapApp
				? 'background-color: #1a2332; color: #f7f2ea; border: 1px solid rgba(229, 188, 145, 0.28);'
				: 'background-color: #ffffff; color: #1a2332; border: 1px solid #e4dbc9;'}
		>
			<div class="mb-3.5 flex items-start justify-between gap-3">
				<div>
					<span
						class="text-xs font-bold"
						style="color: {gelapApp
							? '#e5bc91'
							: item.jenis === 'korcam'
								? '#1a2332'
								: '#7d4e21'};"
					>
						{labelJenisAgenda(item.jenis, item.korcam)}
					</span>
					<h2
						id="judul-dialog-agenda"
						class="font-serif-judul mt-0.5 text-lg font-semibold sm:text-xl"
						style="color: {gelapApp ? '#f7f2ea' : '#1a2332'};"
					>
						{item.judul}
					</h2>
				</div>
				<button
					type="button"
					aria-label="Tutup rincian kegiatan"
					onclick={() => situs.tutupRincianAgenda()}
					class="btn btn-ikon !h-9 !w-9 !min-h-[36px] shrink-0"
					style={gelapApp
						? 'background-color: #222e42; color: #f7f2ea; border-color: rgba(229, 188, 145, 0.24);'
						: 'background-color: #ffffff; color: #1a2332; border-color: #b9ae9c;'}
				>
					<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
						<line x1="6" y1="6" x2="18" y2="18" />
						<line x1="18" y1="6" x2="6" y2="18" />
					</svg>
				</button>
			</div>

			<dl
				class="m-0 space-y-3 pt-4 text-sm"
				style="border-top: 1px solid {gelapApp ? 'rgba(229, 188, 145, 0.16)' : '#e4dbc9'};"
			>
				<div>
					<dt class="text-xs font-bold" style="color: {gelapApp ? '#b8c2d1' : '#4f5b6d'};">Tanggal</dt>
					<dd class="angka mt-0.5 font-semibold" style="color: {gelapApp ? '#f7f2ea' : '#1a2332'};">
						{formatRentangTanggal(item.mulai, item.akhir)}
						{#if hijri}
							<span class="block text-xs font-normal" style="color: {gelapApp ? '#b8c2d1' : '#4f5b6d'};">
								({hijri.teks}, {pasaran})
							</span>
						{/if}
					</dd>
				</div>
				{#if item.jam}
					<div>
						<dt class="text-xs font-bold" style="color: {gelapApp ? '#b8c2d1' : '#4f5b6d'};">Jam</dt>
						<dd class="angka mt-0.5" style="color: {gelapApp ? '#f7f2ea' : '#1a2332'};">{item.jam}</dd>
					</div>
				{/if}
				{#if item.tempat}
					<div>
						<dt class="text-xs font-bold" style="color: {gelapApp ? '#b8c2d1' : '#4f5b6d'};">Tempat</dt>
						<dd class="mt-0.5" style="color: {gelapApp ? '#f7f2ea' : '#1a2332'};">{item.tempat}</dd>
					</div>
				{/if}
				{#if item.peserta}
					<div>
						<dt class="text-xs font-bold" style="color: {gelapApp ? '#b8c2d1' : '#4f5b6d'};">Peserta</dt>
						<dd class="mt-0.5" style="color: {gelapApp ? '#f7f2ea' : '#1a2332'};">{item.peserta}</dd>
					</div>
				{/if}
				{#if item.catatan}
					<div>
						<dt class="text-xs font-bold" style="color: {gelapApp ? '#b8c2d1' : '#4f5b6d'};">Catatan</dt>
						<dd class="mt-0.5 leading-relaxed" style="color: {gelapApp ? '#f7f2ea' : '#1a2332'};">{item.catatan}</dd>
					</div>
				{/if}
			</dl>

			<div
				class="mt-4 grid grid-cols-1 gap-2 pt-3.5 sm:grid-cols-2"
				style="border-top: 1px solid {gelapApp ? 'rgba(229, 188, 145, 0.16)' : '#e4dbc9'};"
			>
				<button
					type="button"
					onclick={salinRincian}
					class="btn btn-md w-full justify-center"
					style={gelapApp
						? 'background-color: #c58f5c; color: #171008;'
						: 'background-color: #1a2332; color: #f7f2ea;'}
				>
					Salin rincian (WhatsApp)
				</button>
				<button
					type="button"
					onclick={simpanKalender}
					class="btn btn-md w-full justify-center"
					style={gelapApp
						? 'background-color: #222e42; color: #f7f2ea; border-color: rgba(229, 188, 145, 0.28);'
						: 'background-color: #ffffff; color: #1a2332; border-color: #b9ae9c;'}
				>
					Simpan ke kalender HP
				</button>
			</div>

			{#if pesanStatus}
				<p role="status" aria-live="polite" class="mt-3 text-xs font-bold" style="color: {gelapApp ? '#3fc28a' : '#1d6b43'};">
					{pesanStatus}
				</p>
			{/if}
		</div>
	</div>
{/if}
