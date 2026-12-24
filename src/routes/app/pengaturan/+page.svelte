<script lang="ts">
	// Layar Pengaturan aplikasi /app i-Qiraati (gaya PengaturanIbadah Ammu + tema Qahwa).
	// Mengatur lokasi otomatis/manual (untuk jadwal sholat & filter Korcam kalender),
	// metode hisab (tanpa notifikasi adzan), tema Gelap/Terang/Otomatis, simpanan Al-Qur'an,
	// serta tautan ke Situs Informasi Cabang dan Akses Amanah Cabang.
	import { browser } from '$app/env';
	import { situs } from '#lib/stores/situs.svelte';
	import { appGuru, type PilihanTemaApp } from '#lib/stores/appGuru.svelte';
	import {
		DAFTAR_KOTA,
		METODE,
		type MetodeSholatKey
	} from '#lib/utils/waktuSholat';
	import {
		cekStatusOfflineQuran,
		type StatusSimpananQuran
	} from '#lib/quran/layanan';

	const idt = $derived(situs.pengaturan.identitas);
	const metodeList = Object.values(METODE);

	let statusSimpanan = $state<StatusSimpananQuran>({
		siap: false,
		jumlahJuz: 0,
		jumlahGambar: 0,
		total: 604,
		juzTersimpan: []
	});
	let cekSelesai = $state(false);
	let pesanLokasi = $state('');

	const kotaTerpilihNama = $derived.by(() => {
		const cocok = DAFTAR_KOTA.find(
			(k) =>
				k.nama === appGuru.lokasi.nama ||
				(k.kecamatan && k.kecamatan === appGuru.lokasi.kecamatan)
		);
		return cocok?.nama || DAFTAR_KOTA[0]!.nama;
	});

	async function perbaruiSekarang() {
		pesanLokasi = '';
		const ok = await appGuru.perbaruiLokasi({ paksa: true });
		if (ok) {
			pesanLokasi = 'Lokasi berhasil diperbarui dari perangkat Anda.';
		}
	}

	async function toggleOtomatis() {
		pesanLokasi = '';
		const target = !appGuru.lokasiOtomatis;
		const ok = await appGuru.setLokasiOtomatis(target);
		if (target && ok) {
			pesanLokasi = 'Lokasi otomatis aktif dan berhasil diperbarui.';
		}
	}

	function gantiKotaManual(namaKota: string) {
		const kota = DAFTAR_KOTA.find((k) => k.nama === namaKota);
		if (!kota) return;
		appGuru.pilihKota(kota);
		pesanLokasi = `Lokasi diatur ke ${kota.nama}.`;
	}

	$effect(() => {
		if (!browser) return;
		cekStatusOfflineQuran()
			.then((st) => {
				statusSimpanan = st;
			})
			.catch(() => {})
			.finally(() => {
				cekSelesai = true;
			});
	});
</script>

<svelte:head>
	<title>Pengaturan - {idt.nama_navbar || 'i-Qiraati'}</title>
</svelte:head>

<div class="mx-auto w-full max-w-[680px]">
	<header
		class="px-4 pb-3.5 text-[#f7f2ea]"
		style="padding-top: calc(env(safe-area-inset-top, 0px) + 16px); background: linear-gradient(180deg, var(--app-kanvas-1) 0%, var(--app-kanvas-2) 100%); border-bottom: 1px solid var(--app-accent-border);"
	>
		<span
			class="inline-block rounded-[6px] px-2 py-0.5 text-[11px] font-bold"
			style="background-color: rgba(255, 255, 255, 0.14); color: #f0cfa9;"
		>
			Tanpa Login
		</span>
		<h1 class="font-serif-judul m-0 mt-1.5 text-[22px] font-bold text-[#f7f2ea]">
			Pengaturan
		</h1>
		<p class="m-0 mt-0.5 text-[12.5px] text-[#f7f2ea]/80">
			Lokasi jadwal sholat, tampilan tema Qahwa, dan simpanan Al-Qur'an.
		</p>
	</header>

	<div class="space-y-4 px-3.5 py-4 pb-8">
		<!-- 1. Tampilan Tema Qahwa -->
		<section
			aria-label="Tampilan aplikasi"
			class="overflow-hidden rounded-[16px]"
			style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
		>
			<div class="px-4 py-3.5" style="border-bottom: 1px solid var(--app-line);">
				<h2 class="font-serif-judul m-0 text-[16px] font-bold" style="color: var(--app-ink);">
					Tampilan Tema Qahwa
				</h2>
				<p class="m-0 mt-0.5 text-[12px]" style="color: var(--app-muted);">
					Pilih tampilan gelap, terang, atau mengikuti setelan ponsel.
				</p>
			</div>

			<div class="p-3.5">
				<div
					role="group"
					aria-label="Pilihan tema tampilan"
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

		<!-- 2. Lokasi & Jadwal Sholat (gaya PengaturanIbadah Ammu, tanpa notif adzan) -->
		<section
			id="lokasi-sholat"
			aria-label="Lokasi dan jadwal sholat"
			class="overflow-hidden rounded-[16px]"
			style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
		>
			<div class="px-4 py-3.5" style="border-bottom: 1px solid var(--app-line);">
				<h2 class="font-serif-judul m-0 text-[16px] font-bold" style="color: var(--app-ink);">
					Lokasi &amp; Jadwal Sholat
				</h2>
				<p class="m-0 mt-0.5 text-[12px]" style="color: var(--app-muted);">
					Menentukan jadwal sholat dan menyaring agenda Korcam di kalender. Jadwal sholat saja, tanpa notifikasi adzan.
				</p>
			</div>

			<!-- Status lokasi aktif -->
			<div class="flex items-center justify-between gap-3 px-4 py-3" style="border-bottom: 1px solid var(--app-line);">
				<div class="min-w-0">
					<strong class="block text-[13.5px]" style="color: var(--app-ink);">
						{appGuru.labelLokasi}
					</strong>
					<small class="block text-[12px]" style="color: var(--app-muted);">
						{#if appGuru.korcamAktif}
							Kalender menampilkan Agenda Umum &amp; Korcam {appGuru.korcamAktif}
						{:else}
							Di luar Sidoarjo · Kalender menampilkan Agenda Umum Cabang
						{/if}
					</small>
				</div>
				<span
					class="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold"
					style="background-color: var(--app-lencana-bg); color: var(--app-lencana-ink);"
				>
					{appGuru.lokasi.sumber === 'gps'
						? 'Lokasi HP'
						: appGuru.lokasi.sumber === 'kota'
							? 'Manual'
							: 'Bawaan'}
				</span>
			</div>

			<!-- Sakelar lokasi otomatis -->
			<div class="flex items-center justify-between gap-3 px-4 py-3" style="border-bottom: 1px solid var(--app-line);">
				<div class="min-w-0">
					<strong class="block text-[13.5px]" style="color: var(--app-ink);">Lokasi otomatis</strong>
					<small class="block text-[12px]" style="color: var(--app-muted);">
						Gunakan GPS ponsel agar jadwal &amp; Korcam menyesuaikan tempat Anda berada.
					</small>
				</div>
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
						{appGuru.memuatLokasi ? 'Membaca lokasi perangkat...' : 'Perbarui lokasi sekarang'}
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
						Atau pilih kecamatan / kota secara manual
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

		<!-- 3. Simpanan Al-Qur'an Tanpa Internet -->
		<section
			aria-label="Simpanan Al-Qur'an di perangkat"
			class="overflow-hidden rounded-[16px]"
			style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
		>
			<div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
				<div class="min-w-0 flex-1">
					<h2 class="font-serif-judul m-0 text-[16px] font-bold" style="color: var(--app-ink);">
						Simpanan Al-Qur'an di Ponsel
					</h2>
					<p class="m-0 mt-1 text-[12.5px] leading-snug" style="color: var(--app-muted);">
						{#if !cekSelesai}
							Memeriksa berkas mushaf yang tersimpan...
						{:else if statusSimpanan.siap}
							Seluruh 604 halaman Al-Qur'an Waqaf Ibtida' sudah tersimpan dan siap dibuka tanpa internet.
						{:else if statusSimpanan.jumlahGambar > 0}
							<span class="angka font-bold" style="color: var(--app-ink);">{statusSimpanan.jumlahGambar}</span> dari 604 halaman tersimpan ({statusSimpanan.juzTersimpan.length} juz lengkap).
						{:else}
							Belum ada halaman mushaf yang disimpan penuh di perangkat.
						{/if}
					</p>
				</div>
				<a
					href="/app/quran#simpan-tanpa-internet"
					class="inline-flex min-h-[40px] shrink-0 items-center rounded-full px-4 text-[12.5px] font-bold no-underline"
					style="background-color: var(--app-accent); color: var(--app-accent-btn-ink);"
				>
					Kelola Simpanan
				</a>
			</div>
		</section>

		<!-- 4. Tentang i-Qiraati & Tautan Cabang -->
		<section
			aria-label="Tentang i-Qiraati"
			class="overflow-hidden rounded-[16px]"
			style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
		>
			<div class="flex items-center gap-3 px-4 py-3.5" style="border-bottom: 1px solid var(--app-line);">
				<img
					src={idt.logo_url || '/img/logo-192.png'}
					alt="Logo Qiraati Cabang Sidoarjo"
					width="42"
					height="42"
					class="h-[42px] w-[42px] shrink-0 object-contain"
				/>
				<div class="min-w-0">
					<strong class="font-serif-judul block text-[15.5px]" style="color: var(--app-ink);">
						{idt.nama_navbar || 'i-Qiraati'} · {idt.cabang}
					</strong>
					<small class="angka block text-[12px]" style="color: var(--app-muted);">
						Kode Cabang 01.04 · Terbuka tanpa akun untuk guru &amp; wali santri
					</small>
				</div>
			</div>

			<a
				href="/"
				class="flex min-h-[48px] items-center justify-between px-4 text-[13.5px] font-semibold no-underline"
				style="border-bottom: 1px solid var(--app-line); color: var(--app-ink);"
			>
				<span>Buka Situs Informasi Cabang</span>
				<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--app-muted);" aria-hidden="true">
					<path d="m9 6 6 6-6 6" />
				</svg>
			</a>

			<a
				href="/admin"
				class="flex min-h-[48px] items-center justify-between px-4 text-[13.5px] font-semibold no-underline"
				style="color: var(--app-ink);"
			>
				<span>Akses Amanah Cabang</span>
				<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--app-muted);" aria-hidden="true">
					<path d="m9 6 6 6-6 6" />
				</svg>
			</a>
		</section>
	</div>
</div>
