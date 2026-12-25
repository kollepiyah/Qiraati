<script lang="ts">
	// Layar Pengaturan /app iQiraati (ringkas & disamakan dengan PengaturanQuran + Ibadah Ammu).
	import { browser } from '$app/env';
	import { situs } from '#lib/stores/situs.svelte';
	import { appGuru, type PilihanTemaApp } from '#lib/stores/appGuru.svelte';
	import { amanahApp } from '#lib/stores/amanahApp.svelte';
	import {
		DAFTAR_KOTA,
		METODE,
		type MetodeSholatKey
	} from '#lib/utils/waktuSholat';
	import { VERSI_APLIKASI } from '#lib/utils/versi';
	import { qariTerpakai, type QariItem } from '#lib/quran/waqaf';
	import {
		bacaDaftarQariAktif,
		bacaPrefsQuran,
		cekStatusOfflineQuran,
		simpanPrefsQuran,
		unduhSemuaDataQuran,
		type PengaturanBacaQuran,
		type StatusSimpananQuran
	} from '#lib/quran/layanan';

	const idt = $derived(situs.pengaturan.identitas);
	const metodeList = Object.values(METODE);

	const LATAR_MUSHAF = [
		{ v: 'auto', l: 'Ikuti Tema' },
		{ v: 'kertas', l: 'Kertas' },
		{ v: 'gelap', l: 'Gelap' }
	] as const;

	let prefsQuran = $state<PengaturanBacaQuran>({
		tampilWaqaf: true,
		qari: 'Alafasy_128kbps',
		temaKertas: 'auto',
		layarMenyala: false
	});
	let daftarQari = $state<QariItem[]>([]);
	let statusSimpanan = $state<StatusSimpananQuran>({
		siap: false,
		jumlahJuz: 0,
		jumlahGambar: 0,
		total: 604,
		juzTersimpan: []
	});
	let cekSelesai = $state(false);
	let sedangUnduh = $state(false);
	let persenUnduh = $state(0);
	let galatUnduh = $state('');
	let pesanLokasi = $state('');

	// Modal login Amanah Cabang langsung di dalam app (ringkas, tanpa pindah ke /admin)
	let modalMasukBuka = $state(false);
	let inputUsername = $state('');
	let inputSandi = $state('');
	let galatMasuk = $state('');
	let sedangMasuk = $state(false);

	function bukaModalMasuk() {
		galatMasuk = '';
		inputSandi = '';
		modalMasukBuka = true;
	}

	async function prosesMasukAmanah(e: SubmitEvent) {
		e.preventDefault();
		galatMasuk = '';
		sedangMasuk = true;
		try {
			const res = await amanahApp.masuk(inputUsername, inputSandi);
			if (!res.ok) {
				galatMasuk = res.galat || 'Username atau kata sandi belum sesuai.';
				return;
			}
			inputSandi = '';
			modalMasukBuka = false;
		} finally {
			sedangMasuk = false;
		}
	}

	async function prosesKeluarAmanah() {
		await amanahApp.keluar();
	}

	const kotaTerpilihNama = $derived.by(() => {
		const cocok = DAFTAR_KOTA.find(
			(k) =>
				k.nama === appGuru.lokasi.nama ||
				(k.kecamatan && k.kecamatan === appGuru.lokasi.kecamatan)
		);
		return cocok?.nama || DAFTAR_KOTA[0]!.nama;
	});

	function ubahPrefsQuran(patch: Partial<PengaturanBacaQuran>) {
		prefsQuran = simpanPrefsQuran(patch);
	}

	async function unduhMushaf() {
		if (sedangUnduh) return;
		sedangUnduh = true;
		persenUnduh = 0;
		galatUnduh = '';
		try {
			statusSimpanan = await unduhSemuaDataQuran(
				(p) => {
					persenUnduh = p.persen;
				},
				{ paksa: statusSimpanan.siap }
			);
		} catch (e) {
			galatUnduh = e instanceof Error ? e.message : 'Gagal mengunduh data offline.';
		} finally {
			sedangUnduh = false;
		}
	}

	async function perbaruiSekarang() {
		pesanLokasi = '';
		const ok = await appGuru.perbaruiLokasi({ paksa: true });
		if (ok) pesanLokasi = 'Lokasi berhasil diperbarui.';
	}

	async function toggleOtomatis() {
		pesanLokasi = '';
		const target = !appGuru.lokasiOtomatis;
		const ok = await appGuru.setLokasiOtomatis(target);
		if (target && ok) pesanLokasi = 'Lokasi otomatis aktif.';
	}

	function gantiKotaManual(namaKota: string) {
		const kota = DAFTAR_KOTA.find((k) => k.nama === namaKota);
		if (!kota) return;
		appGuru.pilihKota(kota);
		pesanLokasi = `Lokasi diatur ke ${kota.nama}.`;
	}

	$effect(() => {
		if (!browser) return;
		prefsQuran = bacaPrefsQuran();
		cekStatusOfflineQuran()
			.then((st) => {
				statusSimpanan = st;
			})
			.catch(() => {})
			.finally(() => {
				cekSelesai = true;
			});
	});

	// Daftar cabang bisa tiba dari database sesudah halaman terbuka
	$effect(() => {
		void situs.versiQari;
		daftarQari = bacaDaftarQariAktif();
	});
</script>

<svelte:head>
	<title>Pengaturan - {idt.nama_navbar || 'iQiraati'}</title>
</svelte:head>

<div class="w-full">
	<header class="app-kanvas app-kepala">
		<div class="mx-auto w-full max-w-[680px] px-4 pb-3.5">
			<h1 class="font-serif-judul m-0 text-[22px] font-bold text-[#f7f2ea]">Pengaturan</h1>
		</div>
	</header>

	<div class="mx-auto w-full max-w-[680px] space-y-4 px-3.5 py-4 pb-8">
		<!-- 1. Tampilan -->
		<section
			aria-label="Tampilan"
			class="overflow-hidden rounded-[16px]"
			style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
		>
			<div class="px-4 py-3" style="border-bottom: 1px solid var(--app-line);">
				<h2 class="font-serif-judul m-0 text-[15.5px] font-bold" style="color: var(--app-ink);">
					Tampilan
				</h2>
			</div>

			<div class="p-3.5">
				<div
					role="group"
					aria-label="Pilihan tampilan"
					class="grid grid-cols-3 gap-1.5 rounded-[12px] p-1"
					style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line);"
				>
					{#each [
						{ id: 'gelap', label: 'Gelap' },
						{ id: 'terang', label: 'Terang' },
						{ id: 'otomatis', label: 'Otomatis' }
					] as pilihan (pilihan.id)}
						<button
							type="button"
							aria-pressed={appGuru.tema === pilihan.id}
							onclick={() => appGuru.setTema(pilihan.id as PilihanTemaApp)}
							class="min-h-[40px] rounded-[9px] text-[13px] font-bold transition-colors"
							style="background-color: {appGuru.tema === pilihan.id
								? 'var(--app-accent)'
								: 'transparent'}; color: {appGuru.tema === pilihan.id
								? 'var(--app-accent-btn-ink)'
								: 'var(--app-muted)'};"
						>
							{pilihan.label}
						</button>
					{/each}
				</div>
			</div>
		</section>

		<!-- 2. Al-Qur'an (disamakan dengan PengaturanQuran Ammu) -->
		<section
			aria-label="Pengaturan Al-Qur'an"
			class="overflow-hidden rounded-[16px]"
			style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
		>
			<div class="px-4 py-3" style="border-bottom: 1px solid var(--app-line);">
				<h2 class="font-serif-judul m-0 text-[15.5px] font-bold" style="color: var(--app-ink);">
					Al-Qur'an
				</h2>
			</div>

			<!-- Latar Mushaf -->
			<div class="px-4 py-3" style="border-bottom: 1px solid var(--app-line);">
				<p class="m-0 mb-2 text-[13px] font-semibold" style="color: var(--app-ink);">
					Latar Mushaf
				</p>
				<div class="grid grid-cols-3 gap-1.5">
					{#each LATAR_MUSHAF as o (o.v)}
						<button
							type="button"
							aria-pressed={prefsQuran.temaKertas === o.v}
							onclick={() => ubahPrefsQuran({ temaKertas: o.v })}
							class="min-h-[38px] rounded-[10px] text-[12.5px] font-bold transition-colors"
							style="background-color: {prefsQuran.temaKertas === o.v
								? 'var(--app-accent)'
								: 'transparent'}; color: {prefsQuran.temaKertas === o.v
								? 'var(--app-accent-btn-ink)'
								: 'var(--app-muted)'}; border: 1px solid {prefsQuran.temaKertas === o.v
								? 'var(--app-accent)'
								: 'var(--app-line-strong)'};"
						>
							{o.l}
						</button>
					{/each}
				</div>
			</div>

			<!-- Qari Murottal -->
			<label
				class="flex min-h-[52px] items-center justify-between gap-3 px-4 py-2.5"
				style="border-bottom: 1px solid var(--app-line);"
			>
				<span class="text-[13.5px] font-semibold" style="color: var(--app-ink);">Qari Murottal</span>
				<select
					value={qariTerpakai(daftarQari, prefsQuran.qari)}
					onchange={(e) => ubahPrefsQuran({ qari: (e.currentTarget as HTMLSelectElement).value })}
					class="max-w-[58%] min-h-[36px] rounded-[10px] px-2.5 text-[12.5px] font-semibold outline-none"
					style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
				>
					{#each daftarQari as q (q.id)}
						<option value={q.id} style="background-color: #1b2433; color: #f7f2ea;">
							{q.nama}
						</option>
					{/each}
				</select>
			</label>

			<!-- Tanda Waqaf -->
			<div
				class="flex min-h-[50px] items-center justify-between gap-3 px-4 py-2.5"
				style="border-bottom: 1px solid var(--app-line);"
			>
				<span class="text-[13.5px] font-semibold" style="color: var(--app-ink);">Tampilkan tanda waqaf</span>
				<button
					type="button"
					role="switch"
					aria-checked={prefsQuran.tampilWaqaf}
					aria-label="Tampilkan tanda waqaf"
					onclick={() => ubahPrefsQuran({ tampilWaqaf: !prefsQuran.tampilWaqaf })}
					class="relative h-[28px] w-[48px] shrink-0 rounded-full transition-colors"
					style="background-color: {prefsQuran.tampilWaqaf ? 'var(--app-accent)' : 'rgba(128,128,128,0.34)'};"
				>
					<span
						aria-hidden="true"
						class="absolute top-[3px] left-[3px] block h-[22px] w-[22px] rounded-full bg-white shadow transition-transform"
						style="transform: translateX({prefsQuran.tampilWaqaf ? '20px' : '0px'});"
					></span>
				</button>
			</div>

			<!-- Layar tetap menyala -->
			<div
				class="flex min-h-[50px] items-center justify-between gap-3 px-4 py-2.5"
				style="border-bottom: 1px solid var(--app-line);"
			>
				<span class="text-[13.5px] font-semibold" style="color: var(--app-ink);">Layar tetap menyala</span>
				<button
					type="button"
					role="switch"
					aria-checked={prefsQuran.layarMenyala}
					aria-label="Layar tetap menyala saat membaca"
					onclick={() => ubahPrefsQuran({ layarMenyala: !prefsQuran.layarMenyala })}
					class="relative h-[28px] w-[48px] shrink-0 rounded-full transition-colors"
					style="background-color: {prefsQuran.layarMenyala ? 'var(--app-accent)' : 'rgba(128,128,128,0.34)'};"
				>
					<span
						aria-hidden="true"
						class="absolute top-[3px] left-[3px] block h-[22px] w-[22px] rounded-full bg-white shadow transition-transform"
						style="transform: translateX({prefsQuran.layarMenyala ? '20px' : '0px'});"
					></span>
				</button>
			</div>

			<!-- Data Offline 604 halaman -->
			<div
				class="flex items-center justify-between gap-3 px-4 py-3"
				style="border-bottom: 1px solid var(--app-line);"
			>
				<div class="min-w-0 flex-1">
					<strong class="block text-[13.5px]" style="color: var(--app-ink);">
						604 halaman mushaf
					</strong>
					<small class="block text-[12px]" style="color: var(--app-muted);">
						{#if sedangUnduh}
							Mengunduh… <span class="angka">{persenUnduh}%</span>
						{:else if !cekSelesai}
							Memeriksa…
						{:else if statusSimpanan.siap}
							Tersimpan di HP, bisa dibaca tanpa internet
						{:else if statusSimpanan.jumlahGambar > 0}
							<span class="angka">{statusSimpanan.jumlahGambar}</span> / 604 halaman tersimpan
						{:else}
							Belum diunduh ke HP
						{/if}
					</small>
					{#if galatUnduh}
						<small class="block text-[11.5px] font-semibold" style="color: var(--app-ahad);">
							{galatUnduh}
						</small>
					{/if}
				</div>
				<button
					type="button"
					disabled={sedangUnduh}
					onclick={unduhMushaf}
					class="min-h-[36px] shrink-0 rounded-[10px] px-3.5 text-[12.5px] font-bold disabled:opacity-50"
					style="background-color: var(--app-accent-soft); color: var(--app-accent-teks);"
				>
					{statusSimpanan.siap ? 'Perbarui' : 'Unduh'}
				</button>
			</div>

			<!-- Daftar Penanda Ayat -->
			<a
				href="/app/quran?tab=bookmark"
				class="flex min-h-[48px] items-center justify-between px-4 text-[13.5px] font-semibold no-underline"
				style="color: var(--app-ink);"
			>
				<span>Daftar Penanda Ayat</span>
				<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--app-muted);" aria-hidden="true">
					<path d="m9 6 6 6-6 6" />
				</svg>
			</a>
		</section>

		<!-- 3. Lokasi & Jadwal Sholat -->
		<section
			id="lokasi-sholat"
			aria-label="Lokasi dan jadwal sholat"
			class="overflow-hidden rounded-[16px]"
			style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
		>
			<div class="px-4 py-3" style="border-bottom: 1px solid var(--app-line);">
				<h2 class="font-serif-judul m-0 text-[15.5px] font-bold" style="color: var(--app-ink);">
					Lokasi &amp; Jadwal Sholat
				</h2>
			</div>

			<!-- Status lokasi aktif -->
			<div class="flex items-center justify-between gap-3 px-4 py-3" style="border-bottom: 1px solid var(--app-line);">
				<div class="min-w-0">
					<strong class="block text-[13.5px]" style="color: var(--app-ink);">
						{appGuru.labelLokasi}
					</strong>
					<small class="block text-[12px]" style="color: var(--app-muted);">
						{#if appGuru.korcamAktif}
							Korcam {appGuru.korcamAktif}
						{:else}
							Agenda Umum Cabang
						{/if}
					</small>
				</div>
				<span
					class="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold"
					style="background-color: var(--app-lencana-bg); color: var(--app-lencana-ink);"
				>
					{appGuru.lokasi.sumber === 'gps'
						? 'GPS'
						: appGuru.lokasi.sumber === 'kota'
							? 'Manual'
							: 'Bawaan'}
				</span>
			</div>

			<!-- Sakelar lokasi otomatis -->
			<div class="flex min-h-[50px] items-center justify-between gap-3 px-4 py-2.5" style="border-bottom: 1px solid var(--app-line);">
				<strong class="text-[13.5px]" style="color: var(--app-ink);">Lokasi otomatis</strong>
				<button
					type="button"
					role="switch"
					aria-checked={appGuru.lokasiOtomatis}
					aria-label="Aktifkan lokasi otomatis"
					onclick={toggleOtomatis}
					class="relative h-[28px] w-[48px] shrink-0 rounded-full transition-colors"
					style="background-color: {appGuru.lokasiOtomatis ? 'var(--app-accent)' : 'rgba(128,128,128,0.34)'};"
				>
					<span
						aria-hidden="true"
						class="absolute top-[3px] left-[3px] block h-[22px] w-[22px] rounded-full bg-white shadow transition-transform"
						style="transform: translateX({appGuru.lokasiOtomatis ? '20px' : '0px'});"
					></span>
				</button>
			</div>

			<!-- Tombol perbarui lokasi GPS + pilih kota manual -->
			<div class="space-y-3 px-4 py-3.5" style="border-bottom: 1px solid var(--app-line);">
				{#if appGuru.geolokasiTersedia()}
					<button
						type="button"
						disabled={appGuru.memuatLokasi}
						onclick={perbaruiSekarang}
						class="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-[11px] px-3 text-[13px] font-bold"
						style="background-color: var(--app-accent-soft); border: 1px solid var(--app-accent-border); color: var(--app-accent-teks);"
					>
						{appGuru.memuatLokasi ? 'Membaca lokasi...' : 'Perbarui lokasi sekarang'}
					</button>
				{/if}

				{#if appGuru.galatLokasi}
					<p role="alert" class="m-0 text-[12px] font-semibold" style="color: var(--app-ahad);">
						{appGuru.galatLokasi}
					</p>
				{:else if pesanLokasi}
					<p role="status" class="m-0 text-[12px] font-semibold" style="color: var(--app-jumat);">
						{pesanLokasi}
					</p>
				{/if}

				<div>
					<label
						for="pilih-kota-manual"
						class="mb-1.5 block text-[12.5px] font-semibold"
						style="color: var(--app-muted);"
					>
						Pilih kecamatan / kota
					</label>
					<select
						id="pilih-kota-manual"
						value={kotaTerpilihNama}
						onchange={(e) => gantiKotaManual((e.currentTarget as HTMLSelectElement).value)}
						class="min-h-[42px] w-full rounded-[11px] px-3 text-[13.5px] font-semibold outline-none"
						style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
					>
						{#each DAFTAR_KOTA as kota (kota.nama)}
							<option value={kota.nama} style="background-color: #1b2433; color: #f7f2ea;">
								{kota.nama}
							</option>
						{/each}
					</select>
				</div>
			</div>

			<!-- Metode Hisab -->
			<div class="px-4 py-3.5">
				<p class="m-0 mb-2.5 text-[13px] font-bold" style="color: var(--app-ink);">
					Metode Perhitungan Sholat
				</p>
				<div class="space-y-2">
					{#each metodeList as m (m.kunci)}
						<button
							type="button"
							aria-pressed={appGuru.metode === m.kunci}
							onclick={() => appGuru.setMetode(m.kunci as MetodeSholatKey)}
							class="flex w-full items-center justify-between gap-3 rounded-[12px] px-3.5 py-2.5 text-left"
							style="background-color: {appGuru.metode === m.kunci
								? 'var(--app-accent-soft)'
								: 'var(--app-surface-alt)'}; border: 1px solid {appGuru.metode === m.kunci
								? 'var(--app-accent)'
								: 'var(--app-line)'};"
						>
							<div class="min-w-0">
								<strong
									class="block text-[13.5px]"
									style="color: {appGuru.metode === m.kunci ? 'var(--app-accent-teks)' : 'var(--app-ink)'};"
								>
									{m.label}
								</strong>
								<small class="block text-[11.8px]" style="color: var(--app-muted);">
									{m.keterangan}
								</small>
							</div>
							<span
								class="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
								style="border: 2px solid {appGuru.metode === m.kunci
									? 'var(--app-accent)'
									: 'var(--app-line-strong)'};"
								aria-hidden="true"
							>
								{#if appGuru.metode === m.kunci}
									<span class="h-2.5 w-2.5 rounded-full" style="background-color: var(--app-accent);"></span>
								{/if}
							</span>
						</button>
					{/each}
				</div>
			</div>
		</section>

		<!-- 4. Amanah Cabang (login opsional langsung di dalam app untuk mode edit) -->
		<section
			aria-label="Amanah Cabang"
			class="overflow-hidden rounded-[16px]"
			style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
		>
			<div class="flex items-center justify-between gap-2 px-4 py-3" style="border-bottom: 1px solid var(--app-line);">
				<h2 class="font-serif-judul m-0 text-[15.5px] font-bold" style="color: var(--app-ink);">
					Amanah Cabang
				</h2>
				{#if amanahApp.aktif}
					<span
						class="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
						style="background-color: rgba(16, 185, 129, 0.16); color: var(--app-jumat);"
					>
						Aktif
					</span>
				{/if}
			</div>

			{#if amanahApp.aktif}
				<div class="space-y-3 p-3.5">
					<div
						class="flex items-center justify-between gap-2 rounded-[12px] px-3 py-2.5"
						style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line);"
					>
						<div class="min-w-0">
							<strong class="block truncate text-[13.5px]" style="color: var(--app-ink);">
								@{amanahApp.username}
							</strong>
							<small class="block text-[11.5px]" style="color: var(--app-muted);">
								Mode edit aktif
							</small>
						</div>
						<button
							type="button"
							onclick={prosesKeluarAmanah}
							class="min-h-[34px] shrink-0 rounded-[9px] px-3 text-[12px] font-bold text-rose-500"
							style="background-color: rgba(225, 29, 72, 0.12); border: 1px solid rgba(225, 29, 72, 0.3);"
						>
							Keluar
						</button>
					</div>

					<div class="grid grid-cols-2 gap-2">
						<a
							href="/app/quran"
							class="flex min-h-[44px] items-center justify-center rounded-[11px] px-3 text-center text-[12.5px] font-bold no-underline"
							style="background-color: var(--app-accent-soft); border: 1px solid var(--app-accent-border); color: var(--app-accent-teks);"
						>
							Waqaf Al-Qur'an
						</a>
						<a
							href="/app/kalender"
							class="flex min-h-[44px] items-center justify-center rounded-[11px] px-3 text-center text-[12.5px] font-bold no-underline"
							style="background-color: var(--app-accent-soft); border: 1px solid var(--app-accent-border); color: var(--app-accent-teks);"
						>
							Kalender
						</a>
						<a
							href="/app/artikel"
							class="flex min-h-[44px] items-center justify-center rounded-[11px] px-3 text-center text-[12.5px] font-bold no-underline"
							style="background-color: var(--app-accent-soft); border: 1px solid var(--app-accent-border); color: var(--app-accent-teks);"
						>
							Artikel
						</a>
						<a
							href="/app/dokumentasi"
							class="flex min-h-[44px] items-center justify-center rounded-[11px] px-3 text-center text-[12.5px] font-bold no-underline"
							style="background-color: var(--app-accent-soft); border: 1px solid var(--app-accent-border); color: var(--app-accent-teks);"
						>
							Dokumentasi
						</a>
					</div>

					<a
						href="/admin"
						class="flex min-h-[44px] items-center justify-between rounded-[11px] px-3.5 text-[13px] font-semibold no-underline"
						style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line); color: var(--app-ink);"
					>
						<span>Pengaturan Web</span>
						<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--app-muted);" aria-hidden="true">
							<path d="m9 6 6 6-6 6" />
						</svg>
					</a>
				</div>
			{:else}
				<button
					type="button"
					onclick={bukaModalMasuk}
					class="flex min-h-[50px] w-full items-center justify-between px-4 text-left text-[13.5px] font-semibold"
					style="color: var(--app-ink);"
				>
					<span>Masuk Amanah Cabang</span>
					<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--app-muted);" aria-hidden="true">
						<path d="m9 6 6 6-6 6" />
					</svg>
				</button>
			{/if}
		</section>

		<!-- 5. Tentang iQiraati -->
		<section
			aria-label="Tentang iQiraati"
			class="overflow-hidden rounded-[16px]"
			style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
		>
			<div class="flex items-center gap-3 px-4 py-3.5" style="border-bottom: 1px solid var(--app-line);">
				<img
					src={idt.logo_url || '/img/logo-192.png'}
					alt="Logo Qiraati Cabang Sidoarjo"
					width="40"
					height="40"
					class="h-[40px] w-[40px] shrink-0 object-contain"
				/>
				<div class="min-w-0">
					<strong class="font-serif-judul block text-[15px]" style="color: var(--app-ink);">
						{idt.nama_navbar || 'iQiraati'}
					</strong>
					<small class="block text-[12px]" style="color: var(--app-muted);">
						{idt.cabang}
					</small>
				</div>
				<small class="ml-auto shrink-0 text-[12px]" style="color: var(--app-muted);">
					{VERSI_APLIKASI}
				</small>
			</div>

			<a
				href="/app/dokumentasi"
				class="flex min-h-[48px] items-center justify-between px-4 text-[13.5px] font-semibold no-underline"
				style="border-bottom: 1px solid var(--app-line); color: var(--app-ink);"
			>
				<span>Dokumentasi Kegiatan</span>
				<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--app-muted);" aria-hidden="true">
					<path d="m9 6 6 6-6 6" />
				</svg>
			</a>

			<a
				href="/"
				class="flex min-h-[48px] items-center justify-between px-4 text-[13.5px] font-semibold no-underline"
				style="color: var(--app-ink);"
			>
				<span>Situs Informasi Cabang</span>
				<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--app-muted);" aria-hidden="true">
					<path d="m9 6 6 6-6 6" />
				</svg>
			</a>
		</section>
	</div>

	<!-- Modal Login Ringkas Amanah Cabang -->
	{#if modalMasukBuka}
		<div
			role="dialog"
			aria-modal="true"
			aria-label="Masuk Amanah Cabang"
			tabindex="-1"
			class="app-lapis app-lapis-tengah z-[60] flex items-end justify-center sm:items-center sm:p-4"
		>
			<button
				type="button"
				aria-label="Tutup jendela masuk"
				onclick={() => (modalMasukBuka = false)}
				class="absolute inset-0 border-0 p-0"
				style="background-color: var(--app-sheet-backdrop);"
			></button>

			<div
				class="relative z-10 w-full max-w-[420px] rounded-t-[24px] p-5 sm:rounded-[24px]"
				style="background-color: var(--app-sheet-bg); border: 1px solid var(--app-accent-border); padding-bottom: calc(1.5rem + var(--aman-lembar));"
			>
				<div class="flex items-center justify-between gap-2 pb-3" style="border-bottom: 1px solid var(--app-line);">
					<h2 class="font-serif-judul m-0 text-[18px] font-bold" style="color: var(--app-ink);">
						Amanah Cabang
					</h2>
					<button
						type="button"
						aria-label="Tutup"
						onclick={() => (modalMasukBuka = false)}
						class="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full text-lg"
						style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-ink);"
					>
						&times;
					</button>
				</div>

				<form onsubmit={prosesMasukAmanah} class="mt-4 space-y-3">
					<label class="block space-y-1">
						<span class="text-[12px] font-bold" style="color: var(--app-muted);">Username</span>
						<input
							type="text"
							required
							autocomplete="username"
							autocapitalize="none"
							spellcheck={false}
							bind:value={inputUsername}
							placeholder="Username"
							class="min-h-[44px] w-full rounded-[11px] px-3.5 text-[14px] outline-none"
							style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
						/>
					</label>

					<label class="block space-y-1">
						<span class="text-[12px] font-bold" style="color: var(--app-muted);">Kata sandi</span>
						<input
							type="password"
							required
							autocomplete="current-password"
							bind:value={inputSandi}
							placeholder="Kata sandi"
							class="min-h-[44px] w-full rounded-[11px] px-3.5 text-[14px] outline-none"
							style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
						/>
					</label>

					{#if galatMasuk}
						<p role="alert" class="m-0 text-[12.5px] font-semibold text-rose-500">
							{galatMasuk}
						</p>
					{/if}

					<button
						type="submit"
						disabled={sedangMasuk}
						class="min-h-[46px] w-full rounded-[12px] text-[14px] font-bold disabled:opacity-50"
						style="background-color: var(--app-accent); color: var(--app-accent-btn-ink);"
					>
						{sedangMasuk ? 'Masuk…' : 'Masuk'}
					</button>
				</form>
			</div>
		</div>
	{/if}
</div>
