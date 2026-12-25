<script lang="ts">
	// Kalender Kegiatan & Hijriah iQiraati (gaya kisi-nu Ammu HP dalam tema Qahwa Gelap/Terang).
	// Otomatis menyaring Agenda Umum + Agenda Korcam sesuai lokasi pengguna (dengan tombol Semua),
	// tanpa hari libur nasional, memakai Ahad dan pasaran Jawa.
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import type { AgendaItem } from '#lib/data/konten';
	import { situs } from '#lib/stores/situs.svelte';
	import { appGuru } from '#lib/stores/appGuru.svelte';
	import { amanahApp } from '#lib/stores/amanahApp.svelte';
	import { tutupDenganKembali } from '#lib/stores/langkahKembali.svelte';
	import LembarFormAgenda from '#lib/components/app/LembarFormAgenda.svelte';
	import { buatKontenIcs, namaBerkasIcs } from '#lib/utils/ics';
	import {
		buatTeksBagikanAgenda,
		formatBulanTahun,
		formatRentangTanggal,
		formatTanggalPanjang,
		hitungHijriah,
		hitungJumlahHari,
		hitungPasaran,
		labelJenisAgenda,
		pecahKotakTanggal,
		saringAgendaBulan
	} from '#lib/utils/tanggal';
	import { saringAgendaWilayah } from '#lib/utils/waktuSholat';
	import KisiKalenderGuru from '#lib/components/kalender/KisiKalenderGuru.svelte';
	import {
		agendaPadaTanggal,
		geserBulanYm,
		keAngkaArab,
		labelRentangHijriahBulan,
		susunKisiBulan
	} from '#lib/components/kalender/helperKalender';

	const idt = $derived(situs.pengaturan.identitas);
	const hariIniIso = $derived(appGuru.hariIni);
	const bulanHariIni = $derived(hariIniIso.slice(0, 7));
	// Teks, bukan page.url: menutup lembar lewat Kembali mengganti objek alamatnya walau isinya sama
	const tanggalDiAlamat = $derived(page.url.searchParams.get('tanggal') ?? '');

	let bulanAktif = $state(appGuru.hariIni.slice(0, 7));
	let tanggalTerpilih = $state(appGuru.hariIni);
	let lembarTerbuka = $state(false);
	let umpanBalik = $state<Record<string, string>>({});

	// State mode edit langsung Amanah di dalam kalender (ala Ammu)
	let formAgendaBuka = $state(false);
	let agendaSedangEdit = $state<AgendaItem | null>(null);
	let konfirmasiHapusId = $state('');
	let panelKoreksiBuka = $state(false);
	let sedangSimpanKoreksi = $state(false);
	let toast = $state('');
	let timerToast: ReturnType<typeof setTimeout> | null = null;

	tutupDenganKembali(
		() => lembarTerbuka,
		() => (lembarTerbuka = false)
	);

	const KORCAM_BAWAAN = [
		'Waru',
		'Gedangan',
		'Buduran',
		'Sidoarjo',
		'Candi',
		'Taman',
		'Sukodono',
		'Krian & Balongbendo',
		'Prambon',
		'Tulangan',
		'Wonoayu',
		'Krembung & Porong',
		'Tanggulangin & Jabon',
		'Sedati',
		'Tarik'
	];

	const daftarKorcamResmi = $derived.by(() => {
		const dariProfil = situs.pengaturan.profil.korcam.map((k) => k.nama.trim()).filter(Boolean);
		return dariProfil.length > 0 ? dariProfil : KORCAM_BAWAAN;
	});

	function tampilToast(teks: string) {
		toast = teks;
		if (timerToast) clearTimeout(timerToast);
		timerToast = setTimeout(() => {
			toast = '';
		}, 2600);
	}

	function bukaTambahAgenda(tgl?: string) {
		if (tgl) tanggalTerpilih = tgl;
		agendaSedangEdit = null;
		konfirmasiHapusId = '';
		formAgendaBuka = true;
	}

	function bukaEditAgenda(item: AgendaItem) {
		agendaSedangEdit = item;
		konfirmasiHapusId = '';
		formAgendaBuka = true;
	}

	async function hapusAgendaAmanah(item: AgendaItem) {
		if (konfirmasiHapusId !== item.id) {
			konfirmasiHapusId = item.id;
			return;
		}
		konfirmasiHapusId = '';
		const res = await situs.hapusSatuAgenda(item.id);
		if (!res.ok && res.galat) {
			tampilToast(`Gagal menghapus: ${res.galat}`);
		} else {
			tampilToast(`Agenda dihapus${res.tersinkron ? ' dari Supabase' : ''}.`);
		}
	}

	async function ubahKoreksiHijriah(nilai: number) {
		if (sedangSimpanKoreksi) return;
		const bersih = Math.max(-2, Math.min(2, Math.trunc(nilai)));
		sedangSimpanKoreksi = true;
		try {
			const snap = structuredClone($state.snapshot(situs.pengaturan));
			snap.koreksi_hijriah = bersih;
			const res = await situs.simpanPengaturan(snap, 'Ubah koreksi Hijriah dari aplikasi');
			panelKoreksiBuka = false;
			tampilToast(
				!res.ok && res.galat
					? `Gagal sinkron koreksi Hijriah: ${res.galat}`
					: `Koreksi Hijriah diatur ke ${bersih > 0 ? `+${bersih}` : bersih} hari.`
			);
		} finally {
			sedangSimpanKoreksi = false;
		}
	}

	const koreksiHijriah = $derived(situs.pengaturan.koreksi_hijriah);
	const agendaSesuaiWilayah = $derived(
		saringAgendaWilayah(situs.agenda, appGuru.korcamAktif, appGuru.filterWilayahKalender)
	);
	const judulBulan = $derived(formatBulanTahun(bulanAktif));
	const rentangHijriah = $derived(labelRentangHijriahBulan(bulanAktif, koreksiHijriah));
	const mingguList = $derived(
		susunKisiBulan(bulanAktif, agendaSesuaiWilayah, hariIniIso, koreksiHijriah)
	);
	const daftarBulan = $derived(saringAgendaBulan(agendaSesuaiWilayah, bulanAktif, 'semua'));
	const agendaTanggalTerpilih = $derived(agendaPadaTanggal(agendaSesuaiWilayah, tanggalTerpilih));

	const infoHijriTerpilih = $derived(hitungHijriah(tanggalTerpilih, koreksiHijriah));
	const pasaranTerpilih = $derived(hitungPasaran(tanggalTerpilih));

	const lencanaWilayah = $derived.by(() => {
		if (appGuru.filterWilayahKalender === 'semua') return 'Semua Agenda Cabang & 15 Korcam';
		if (appGuru.korcamAktif) return `Agenda Umum & Korcam ${appGuru.korcamAktif}`;
		return 'Agenda Umum Cabang Sidoarjo';
	});

	function pindahBulan(ymBaru: string) {
		bulanAktif = ymBaru;
		if (ymBaru === bulanHariIni) {
			tanggalTerpilih = hariIniIso;
		} else {
			const daftarBaru = saringAgendaBulan(agendaSesuaiWilayah, ymBaru, 'semua');
			tanggalTerpilih = daftarBaru[0]?.mulai ?? `${ymBaru}-01`;
		}
	}

	function keHariIni() {
		bulanAktif = bulanHariIni;
		tanggalTerpilih = hariIniIso;
	}

	function pilihTanggal(iso: string) {
		tanggalTerpilih = iso;
		umpanBalik = {};
		lembarTerbuka = true;
	}

	function pilihAgenda(item: AgendaItem) {
		tanggalTerpilih = item.mulai;
		if (item.mulai.slice(0, 7) !== bulanAktif) {
			bulanAktif = item.mulai.slice(0, 7);
		}
		umpanBalik = {};
		lembarTerbuka = true;
	}

	function tautanWa(item: AgendaItem): string {
		const teks = buatTeksBagikanAgenda(item, idt.nama_situs, idt.domain);
		return `https://wa.me/?text=${encodeURIComponent(teks)}`;
	}

	async function salinTeks(item: AgendaItem) {
		const teks = buatTeksBagikanAgenda(item, idt.nama_situs, idt.domain);
		try {
			await navigator.clipboard.writeText(teks);
			umpanBalik = { ...umpanBalik, [item.id]: 'Teks agenda tersalin.' };
		} catch {
			umpanBalik = { ...umpanBalik, [item.id]: 'Silakan pakai tombol Bagikan ke WhatsApp.' };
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
		if (!browser) return;
		if (/^\d{4}-\d{2}-\d{2}$/.test(tanggalDiAlamat)) {
			tanggalTerpilih = tanggalDiAlamat;
			bulanAktif = tanggalDiAlamat.slice(0, 7);
		}
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				if (formAgendaBuka) formAgendaBuka = false;
				else if (lembarTerbuka) lembarTerbuka = false;
			}
		};
		window.addEventListener('keydown', onKey);
		return () => {
			window.removeEventListener('keydown', onKey);
			if (timerToast) clearTimeout(timerToast);
		};
	});
</script>

<svelte:head>
	<title>Kalender - {idt.nama_navbar || 'iQiraati'}</title>
</svelte:head>

<div class="w-full">
	<!-- Kepala Qahwa -->
	<header class="app-kanvas app-kepala">
		<div class="mx-auto w-full max-w-[680px] px-4 pb-3.5">
			<span
				class="inline-block rounded-[6px] px-2 py-0.5 text-[11px] font-bold"
				style="background-color: rgba(255, 255, 255, 0.14); color: #f0cfa9;"
			>
				{lencanaWilayah}
			</span>
			<h1 class="font-serif-judul m-0 mt-1.5 text-[22px] font-bold text-[#f7f2ea]">
				{judulBulan}
			</h1>
			<p class="angka m-0 mt-0.5 text-[13px] font-medium text-[#f0cfa9]">
				{rentangHijriah}
			</p>
		</div>
	</header>

	<div class="mx-auto w-full max-w-[680px] space-y-3 px-3.5 pt-3 pb-6">
		<!-- Navigasi bulan simetris ala Ammu -->
		<div
			class="rounded-[16px] px-3 py-2.5"
			style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
		>
			<div class="flex items-center justify-between gap-2">
				<button
					type="button"
					aria-label="Bulan sebelumnya"
					onclick={() => pindahBulan(geserBulanYm(bulanAktif, -1))}
					class="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full"
					style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line); color: var(--app-ink);"
				>
					<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="m15 18-6-6 6-6" />
					</svg>
				</button>

				<button
					type="button"
					onclick={keHariIni}
					class="min-h-[36px] rounded-full px-4.5 text-[12.5px] font-bold"
					style="background-color: var(--app-accent-soft); border: 1px solid var(--app-accent-border); color: var(--app-accent-teks);"
				>
					Hari Ini
				</button>

				<button
					type="button"
					aria-label="Bulan berikutnya"
					onclick={() => pindahBulan(geserBulanYm(bulanAktif, 1))}
					class="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full"
					style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line); color: var(--app-ink);"
				>
					<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="m9 18 6-6-6-6" />
					</svg>
				</button>
			</div>

			{#if amanahApp.aktif}
				<div
					class="mt-2.5 flex flex-wrap items-center gap-2 pt-2.5"
					style="border-top: 1px solid var(--app-line);"
				>
					<button
						type="button"
						onclick={() => bukaTambahAgenda(tanggalTerpilih)}
						class="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-bold"
						style="background-color: var(--app-accent); color: var(--app-accent-btn-ink);"
					>
						<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">
							<path d="M12 5v14M5 12h14" />
						</svg>
						<span>Tambah Agenda</span>
					</button>

					<button
						type="button"
						aria-expanded={panelKoreksiBuka}
						onclick={() => (panelKoreksiBuka = !panelKoreksiBuka)}
						class="angka inline-flex min-h-[38px] items-center justify-center gap-1 rounded-full px-3.5 text-[12px] font-bold"
						style="background-color: var(--app-accent-soft); border: 1px solid var(--app-accent-border); color: var(--app-accent-teks);"
					>
						Hijriah: {koreksiHijriah > 0 ? `+${koreksiHijriah}` : koreksiHijriah} hr
					</button>
				</div>

				{#if panelKoreksiBuka}
					<div
						class="mt-2.5 flex items-center justify-between gap-2 rounded-[12px] p-2"
						style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line);"
					>
						<span class="text-[11.5px] font-semibold" style="color: var(--app-muted);">
							Koreksi Hijriah
						</span>
						<div class="flex items-center gap-1">
							{#each [-2, -1, 0, 1, 2] as n (n)}
								<button
									type="button"
									disabled={sedangSimpanKoreksi}
									aria-pressed={koreksiHijriah === n}
									onclick={() => ubahKoreksiHijriah(n)}
									class="angka min-h-[34px] min-w-[36px] rounded-[8px] px-2 text-[12px] font-bold disabled:opacity-50"
									style="background-color: {koreksiHijriah === n
										? 'var(--app-accent)'
										: 'var(--app-surface)'}; color: {koreksiHijriah === n
										? 'var(--app-accent-btn-ink)'
										: 'var(--app-ink)'}; border: 1px solid var(--app-line);"
								>
									{n > 0 ? `+${n}` : n}
								</button>
							{/each}
						</div>
					</div>
				{/if}
			{/if}
		</div>

		<!-- Pita wilayah Korcam sesuai lokasi -->
		<div
			class="flex items-center justify-between gap-2 rounded-[12px] px-3 py-2 text-[12px]"
			style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-muted);"
		>
			<span class="min-w-0 truncate">
				Lokasi: <strong style="color: var(--app-ink);">{appGuru.labelLokasi}</strong>
			</span>
			<div
				role="group"
				aria-label="Filter wilayah agenda kalender"
				class="inline-flex shrink-0 rounded-full p-0.5"
				style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line);"
			>
				<button
					type="button"
					aria-pressed={appGuru.filterWilayahKalender === 'wilayah'}
					onclick={() => appGuru.setFilterWilayahKalender('wilayah')}
					class="min-h-[30px] rounded-full px-2.5 text-[11px] font-bold"
					style="background-color: {appGuru.filterWilayahKalender === 'wilayah'
						? 'var(--app-accent)'
						: 'transparent'}; color: {appGuru.filterWilayahKalender === 'wilayah'
						? 'var(--app-accent-btn-ink)'
						: 'var(--app-muted)'};"
				>
					Wilayah
				</button>
				<button
					type="button"
					aria-pressed={appGuru.filterWilayahKalender === 'semua'}
					onclick={() => appGuru.setFilterWilayahKalender('semua')}
					class="min-h-[30px] rounded-full px-2.5 text-[11px] font-bold"
					style="background-color: {appGuru.filterWilayahKalender === 'semua'
						? 'var(--app-accent)'
						: 'transparent'}; color: {appGuru.filterWilayahKalender === 'semua'
						? 'var(--app-accent-btn-ink)'
						: 'var(--app-muted)'};"
				>
					Semua
				</button>
			</div>
		</div>

		<!-- Kisi Kalender gaya Ammu -->
		<KisiKalenderGuru
			{mingguList}
			{tanggalTerpilih}
			onpilihTanggal={pilihTanggal}
			gayaAmmu={true}
		/>

		<!-- Daftar Agenda Bulan Berjalan -->
		<section aria-label="Agenda bulan berjalan" class="pt-1">
			<div class="mb-2.5 flex items-center justify-between gap-2">
				<h2 class="font-serif-judul m-0 inline-flex items-center gap-2 text-[17px] font-bold" style="color: var(--app-ink);">
					<span class="block h-[18px] w-[3.5px] rounded-full" style="background-color: var(--app-accent);" aria-hidden="true"></span>
					<span>Agenda {judulBulan}</span>
				</h2>
				<span class="angka text-[12px] font-semibold" style="color: var(--app-muted);">
					{#if daftarBulan.length > 0}
						{daftarBulan.length} jadwal
					{:else if situs.statusMuat.agenda === 'siap'}
						Kosong
					{/if}
				</span>
			</div>

			{#if daftarBulan.length === 0}
				<div
					class="rounded-[14px] p-4 text-[13px]"
					style="background-color: var(--app-surface); border: 1px dashed var(--app-line-strong); color: var(--app-muted);"
				>
					{situs.teksKosong(
						'agenda',
						`Belum ada agenda pada ${judulBulan} untuk pilihan wilayah ini. Ketuk tanggal mana saja di atas untuk melihat tanggal Hijriah dan pasaran Jawa.`
					)}
				</div>
			{:else}
				<div class="space-y-2.5">
					{#each daftarBulan as item (item.id)}
						<button
							type="button"
							onclick={() => pilihAgenda(item)}
							class="flex w-full items-start gap-2.5 rounded-[14px] p-3 text-left transition-opacity active:opacity-80"
							style="background-color: var(--app-surface); border: 1px solid {tanggalTerpilih === item.mulai
								? 'var(--app-accent)'
								: 'var(--app-line)'};"
						>
							<div
								class="w-[46px] shrink-0 rounded-[11px] px-0.5 py-1.5 text-center"
								style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line);"
							>
								<span class="block text-[10.4px] font-bold uppercase" style="color: var(--app-accent-teks);">
									{pecahKotakTanggal(item.mulai).bulan}
								</span>
								<span class="angka block text-[16.8px] leading-[1.15] font-extrabold" style="color: var(--app-ink);">
									{pecahKotakTanggal(item.mulai).hari}
								</span>
							</div>

							<div class="min-w-0 flex-1">
								<span
									class="mb-1 inline-block rounded-[6px] px-2 py-0.5 text-[10.5px] font-bold"
									style="background-color: {item.jenis === 'korcam' ? 'var(--app-lencana-alt-bg)' : 'var(--app-lencana-bg)'}; color: {item.jenis === 'korcam' ? 'var(--app-lencana-alt-ink)' : 'var(--app-lencana-ink)'};"
								>
									{labelJenisAgenda(item.jenis, item.korcam)}
								</span>
								<strong class="block text-[13.6px] leading-[1.32] font-bold" style="color: var(--app-ink);">
									{item.judul}
								</strong>
								<p class="angka m-0 mt-1 text-[11.7px]" style="color: var(--app-muted);">
									{formatRentangTanggal(item.mulai, item.akhir)}{item.jam ? ` · ${item.jam} WIB` : ''}
								</p>
								{#if hitungJumlahHari(item.mulai, item.akhir) > 1}
									<div class="mt-1.5 flex items-center gap-2">
										<span
											class="rentang w-[52px]"
											style="background-color: var(--app-accent-teks);"
											aria-hidden="true"
										></span>
										<span class="angka text-[11.2px] font-bold" style="color: var(--app-accent-teks);">
											{hitungJumlahHari(item.mulai, item.akhir)} hari
										</span>
									</div>
								{/if}
							</div>
						</button>
					{/each}
				</div>
			{/if}
		</section>
	</div>

	<!-- Lembar bawah rincian tanggal & agenda -->
	{#if lembarTerbuka}
		<div
			role="dialog"
			aria-modal="true"
			aria-label="Rincian tanggal dan agenda"
			tabindex="-1"
			class="app-lapis z-50 flex items-end justify-center"
		>
			<button
				type="button"
				aria-label="Tutup rincian"
				onclick={() => (lembarTerbuka = false)}
				class="absolute inset-0 border-0 p-0"
				style="background-color: var(--app-sheet-backdrop);"
			></button>

			<div
				class="relative z-10 max-h-[82dvh] w-full max-w-[540px] overflow-y-auto rounded-t-[24px] px-4 pt-2.5"
				style="background-color: var(--app-sheet-bg); border-top: 1px solid var(--app-accent-border); padding-bottom: calc(1.75rem + var(--aman-lembar));"
			>
				<div class="mx-auto mb-2.5 h-1 w-10 rounded-full" style="background-color: var(--app-line-strong);"></div>

				<div class="flex items-start justify-between gap-2 pb-3" style="border-bottom: 1px solid var(--app-line);">
					<div class="min-w-0">
						<h2 class="font-serif-judul m-0 text-[18px] font-bold" style="color: var(--app-ink);">
							{formatTanggalPanjang(tanggalTerpilih)}
						</h2>
						<p class="angka m-0 mt-1 text-[12.5px]" style="color: var(--app-accent-teks);">
							{infoHijriTerpilih.teks} (<span class="arab text-[15px]">{keAngkaArab(infoHijriTerpilih.tanggal)}</span>) · Pasaran {pasaranTerpilih}
						</p>
					</div>
					<button
						type="button"
						onclick={() => (lembarTerbuka = false)}
						aria-label="Tutup rincian tanggal"
						class="inline-flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full text-lg"
						style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-ink);"
					>
						&times;
					</button>
				</div>

				<div class="mt-3.5 space-y-4">
					{#if agendaTanggalTerpilih.length === 0}
						<p
							class="m-0 rounded-[14px] p-3.5 text-[13px] leading-relaxed"
							style="background-color: var(--app-surface); border: 1px dashed var(--app-line-strong); color: var(--app-muted);"
						>
							{situs.teksKosong(
								'agenda',
								'Tidak ada agenda pada tanggal ini. Ketuk tanggal bertitik tembaga untuk melihat rincian kegiatan.'
							)}
						</p>
					{:else}
						{#each agendaTanggalTerpilih as item (item.id)}
							<article class="space-y-2.5 pb-3.5 last:pb-0" style="border-bottom: 1px solid var(--app-line);">
								<span
									class="inline-block rounded-[6px] px-2 py-0.5 text-[11px] font-bold"
									style="background-color: {item.jenis === 'korcam' ? 'var(--app-lencana-alt-bg)' : 'var(--app-lencana-bg)'}; color: {item.jenis === 'korcam' ? 'var(--app-lencana-alt-ink)' : 'var(--app-lencana-ink)'};"
								>
									{labelJenisAgenda(item.jenis, item.korcam)}
								</span>
								<h3 class="font-serif-judul m-0 text-[16.5px] font-bold" style="color: var(--app-ink);">
									{item.judul}
								</h3>

								<dl class="m-0 space-y-1.5 text-[12.8px]">
									<div class="grid grid-cols-[72px_1fr] gap-2">
										<dt style="color: var(--app-muted);">Tanggal</dt>
										<dd class="angka m-0 font-semibold" style="color: var(--app-ink);">
											{formatRentangTanggal(item.mulai, item.akhir)}
										</dd>
									</div>
									{#if item.jam}
										<div class="grid grid-cols-[72px_1fr] gap-2">
											<dt style="color: var(--app-muted);">Jam</dt>
											<dd class="angka m-0" style="color: var(--app-ink);">{item.jam} WIB</dd>
										</div>
									{/if}
									{#if item.tempat}
										<div class="grid grid-cols-[72px_1fr] gap-2">
											<dt style="color: var(--app-muted);">Tempat</dt>
											<dd class="m-0" style="color: var(--app-ink);">{item.tempat}</dd>
										</div>
									{/if}
									{#if item.peserta}
										<div class="grid grid-cols-[72px_1fr] gap-2">
											<dt style="color: var(--app-muted);">Peserta</dt>
											<dd class="m-0" style="color: var(--app-ink);">{item.peserta}</dd>
										</div>
									{/if}
									{#if item.catatan}
										<div class="grid grid-cols-[72px_1fr] gap-2">
											<dt style="color: var(--app-muted);">Catatan</dt>
											<dd class="m-0 leading-relaxed" style="color: var(--app-ink);">{item.catatan}</dd>
										</div>
									{/if}
								</dl>

								<div class="flex flex-wrap gap-2 pt-1">
									<a
										href={tautanWa(item)}
										target="_blank"
										rel="noopener noreferrer"
										class="inline-flex min-h-[40px] flex-1 items-center justify-center rounded-[10px] px-3 text-[12.5px] font-bold no-underline"
										style="background-color: var(--app-accent); color: var(--app-accent-btn-ink);"
									>
										Bagikan WA
									</a>
									<button
										type="button"
										onclick={() => unduhIcs(item)}
										class="inline-flex min-h-[40px] flex-1 items-center justify-center rounded-[10px] px-3 text-[12.5px] font-bold"
										style="background-color: var(--app-accent-soft); border: 1px solid var(--app-accent-border); color: var(--app-accent-teks);"
									>
										Simpan Kalender
									</button>
									<button
										type="button"
										onclick={() => salinTeks(item)}
										class="inline-flex min-h-[40px] items-center justify-center rounded-[10px] px-3 text-[12.5px] font-bold"
										style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-ink);"
									>
										Salin
									</button>
								</div>

								{#if amanahApp.aktif}
									<div
										class="flex items-center gap-2 pt-1.5"
										style="border-top: 1px dashed var(--app-line);"
									>
										<button
											type="button"
											onclick={() => bukaEditAgenda(item)}
											class="inline-flex min-h-[38px] flex-1 items-center justify-center rounded-[10px] px-3 text-[12px] font-bold"
											style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
										>
											Edit
										</button>
										<button
											type="button"
											onclick={() => hapusAgendaAmanah(item)}
											class="inline-flex min-h-[38px] flex-1 items-center justify-center rounded-[10px] px-3 text-[12px] font-bold"
											style={konfirmasiHapusId === item.id
												? 'background-color: #be123c; color: #ffffff;'
												: 'background-color: rgba(225, 29, 72, 0.12); border: 1px solid rgba(225, 29, 72, 0.35); color: #f43f5e;'}
										>
											{konfirmasiHapusId === item.id ? 'Yakin Hapus?' : 'Hapus'}
										</button>
									</div>
								{/if}

								{#if umpanBalik[item.id]}
									<p role="status" class="m-0 text-[12px] font-bold" style="color: var(--app-jumat);">
										{umpanBalik[item.id]}
									</p>
								{/if}
							</article>
						{/each}
					{/if}

					{#if amanahApp.aktif}
						<button
							type="button"
							onclick={() => bukaTambahAgenda(tanggalTerpilih)}
							class="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[12px] text-[13px] font-bold"
							style="background-color: var(--app-accent); color: var(--app-accent-btn-ink);"
						>
							+ Tambah agenda di tanggal ini
						</button>
					{/if}
				</div>
			</div>
		</div>
	{/if}

	<LembarFormAgenda
		terbuka={formAgendaBuka}
		agendaEdit={agendaSedangEdit}
		tanggalBawaan={tanggalTerpilih}
		daftarKorcam={daftarKorcamResmi}
		onTutup={() => (formAgendaBuka = false)}
		onSelesai={(pesan) => {
			formAgendaBuka = false;
			tampilToast(pesan);
		}}
	/>

	{#if toast}
		<div
			role="status"
			aria-live="polite"
			class="fixed bottom-[calc(var(--app-dok)+14px)] left-1/2 z-[70] -translate-x-1/2 rounded-full bg-[#141c28] px-4 py-2 text-xs font-bold text-[#f7f2ea] shadow-xl"
			style="border: 1px solid rgba(229, 188, 145, 0.35);"
		>
			{toast}
		</div>
	{/if}
</div>
