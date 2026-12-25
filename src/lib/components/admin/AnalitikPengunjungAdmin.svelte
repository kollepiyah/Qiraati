<script lang="ts">
	import { formatAngkaId, type RingkasanInsight } from '#lib/utils/kunjungan';
	import { ambilSesiAmanah } from '#lib/supabase/client';

	let memuat = $state(true);
	let galat = $state('');
	let sumberData = $state<'memori_lokal' | 'supabase'>('memori_lokal');
	let ringkasan = $state<RingkasanInsight | null>(null);

	const maksTren = $derived.by(() => {
		if (!ringkasan) return 1;
		return Math.max(1, ...ringkasan.trenHarian.map((t) => t.unik));
	});

	const totalSumber = $derived.by(() => {
		if (!ringkasan) return 1;
		return Math.max(
			1,
			ringkasan.sumberTeratas.reduce((acc, s) => acc + s.tayangan, 0)
		);
	});

	function tinggiBatang(nilai: number): string {
		if (nilai <= 0) return '6%';
		return `${Math.max(12, Math.round((nilai / maksTren) * 100))}%`;
	}

	function persenSumber(tayangan: number): string {
		return `${Math.max(6, Math.round((tayangan / totalSumber) * 100))}%`;
	}

	async function muatAnalitik() {
		memuat = true;
		galat = '';
		try {
			const sesi = await ambilSesiAmanah();
			const headers: Record<string, string> = {};
			if (sesi?.access_token) {
				headers.Authorization = `Bearer ${sesi.access_token}`;
			}
			const res = await fetch('/api/kunjungan?rinci=1', { headers });
			if (!res.ok) throw new Error('Gagal mengambil data analitik.');
			const j = (await res.json()) as {
				ok?: boolean;
				sumberData?: 'memori_lokal' | 'supabase';
				ringkasan?: RingkasanInsight;
			};
			if (!j.ok || !j.ringkasan) throw new Error('Data analitik belum tersedia.');
			sumberData = j.sumberData ?? 'memori_lokal';
			ringkasan = j.ringkasan;
		} catch (err) {
			galat = err instanceof Error ? err.message : 'Gagal memuat statistik pengunjung.';
		} finally {
			memuat = false;
		}
	}

	$effect(() => {
		void muatAnalitik();
	});
</script>

<div class="space-y-5">
	<!-- Kepala -->
	<div class="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#e4dbc9] bg-white p-5 sm:p-6">
		<div>
			<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">Analitik Pengunjung</h2>
			<p class="mt-0.5 text-xs text-[#4f5b6d]">
				Statistik pengunjung manusia asli (anti-bot, 1 pengunjung unik per hari WIB, sesi admin otomatis diabaikan).
			</p>
		</div>
		<button
			type="button"
			disabled={memuat}
			onclick={muatAnalitik}
			class="btn btn-sm btn-garis"
		>
			{memuat ? 'Memuat...' : 'Segarkan Data'}
		</button>
	</div>

	{#if sumberData === 'memori_lokal'}
		<div class="rounded-2xl border border-[#e5bc91] bg-[#fcf9f2] px-4 py-3 text-xs leading-relaxed text-[#7d4e21]">
			<strong>Mode pratinjau lokal:</strong> Data saat ini masih dibaca dari memori sementara (host lokal atau migrasi SQL belum dijalankan). Setelah migrasi <code>supabase/migrations/20261224234500_skema_awal_iqiraati.sql</code> dipasang di Supabase dan Anda masuk memakai akun Amanah Cabang, riwayat pengunjung tersimpan permanen lintas hari.
		</div>
	{/if}

	{#if galat}
		<div class="rounded-2xl border border-[#fca5a5] bg-[#fff5f5] px-4 py-3 text-xs font-semibold text-[#b42318]">
			{galat}
		</div>
	{/if}

	{#if memuat && !ringkasan}
		<div class="rounded-3xl border border-[#e4dbc9] bg-white p-10 text-center text-xs text-[#4f5b6d]">
			Memuat ringkasan pengunjung situs...
		</div>
	{:else if ringkasan}
		<section class="space-y-5 rounded-3xl border border-[#e4dbc9] bg-white p-5 sm:p-6">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<div class="flex items-center gap-2.5">
					<span class="grid h-8 w-8 place-items-center rounded-xl border border-[#e4dbc9] bg-[#f7f2ea] text-[#7d4e21]">
						<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
							<circle cx="9" cy="7" r="4" />
							<path d="M22 21v-2a4 4 0 0 0-3-3.87" />
							<path d="M16 3.13a4 4 0 0 1 0 7.75" />
						</svg>
					</span>
					<h3 class="font-serif-judul text-base font-semibold text-[#1a2332]">Pengunjung Situs</h3>
				</div>
				<span class="angka text-[11px] font-semibold text-[#4f5b6d]">
					Anti-bot · 1 unik/hari · {ringkasan.persenHp}% HP · {ringkasan.persenDesktop}% Desktop
				</span>
			</div>

			<!-- 4 KPI Utama -->
			<div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
				<div class="rounded-2xl border border-[#e5bc91]/60 bg-[#fcf9f2] p-4">
					<div class="font-serif-judul angka text-2xl font-bold text-[#7d4e21] sm:text-3xl">
						{formatAngkaId(ringkasan.hariIniUnik)}
					</div>
					<div class="mt-1 text-xs font-bold text-[#1a2332]">Hari ini</div>
					<div class="angka mt-0.5 text-[11px] text-[#4f5b6d]">
						{formatAngkaId(ringkasan.hariIniTayangan)} tayangan
					</div>
				</div>

				<div class="rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] p-4">
					<div class="font-serif-judul angka text-2xl font-bold text-[#1a2332] sm:text-3xl">
						{formatAngkaId(ringkasan.pekanUnik)}
					</div>
					<div class="mt-1 text-xs font-bold text-[#1a2332]">7 hari terakhir</div>
					<div class="angka mt-0.5 text-[11px] text-[#4f5b6d]">
						{formatAngkaId(ringkasan.pekanTayangan)} tayangan
					</div>
				</div>

				<div class="rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] p-4">
					<div class="font-serif-judul angka text-2xl font-bold text-[#1a2332] sm:text-3xl">
						{formatAngkaId(ringkasan.bulanUnik)}
					</div>
					<div class="mt-1 text-xs font-bold text-[#1a2332]">30 hari terakhir</div>
					<div class="angka mt-0.5 text-[11px] text-[#4f5b6d]">
						{formatAngkaId(ringkasan.bulanTayangan)} tayangan
					</div>
				</div>

				<div class="rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] p-4">
					<div class="font-serif-judul angka text-2xl font-bold text-[#1a2332] sm:text-3xl">
						{formatAngkaId(ringkasan.totalUnik)}
					</div>
					<div class="mt-1 text-xs font-bold text-[#1a2332]">Total keseluruhan</div>
					<div class="angka mt-0.5 text-[11px] text-[#4f5b6d]">
						{formatAngkaId(ringkasan.totalTayangan)} tayangan
					</div>
				</div>
			</div>

			<!-- Tren 14 Hari Terakhir + Proporsi Perangkat -->
			<div class="grid grid-cols-1 gap-5 border-t border-[#e4dbc9] pt-4 lg:grid-cols-12">
				<div class="space-y-2.5 lg:col-span-8">
					<div class="flex items-center justify-between text-xs">
						<span class="font-bold text-[#1a2332]">Tren 14 Hari Terakhir (Pengunjung Unik)</span>
						<span class="text-[11px] text-[#4f5b6d]">Arahkan kursor pada batang untuk rincian</span>
					</div>
					<div class="flex h-32 items-end gap-1.5 rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] px-3 pt-4 pb-2">
						{#each ringkasan.trenHarian as item (item.tanggal)}
							<div
								class="group flex h-full flex-1 flex-col items-center justify-end"
								title="{item.label}: {formatAngkaId(item.unik)} pengunjung unik ({formatAngkaId(item.tayangan)} tayangan)"
							>
								<div class="flex w-full flex-1 items-end justify-center">
									<div
										class="w-full max-w-[26px] rounded-t-md bg-[#c58f5c] transition-all group-hover:bg-[#7d4e21]"
										style="height: {tinggiBatang(item.unik)}"
									></div>
								</div>
								<span class="angka mt-1.5 max-w-full truncate text-[9px] font-semibold text-[#4f5b6d]">
									{item.label.split(' ')[0]}
								</span>
							</div>
						{/each}
					</div>
				</div>

				<div class="flex flex-col justify-between space-y-3 rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] p-4 lg:col-span-4">
					<div>
						<div class="text-xs font-bold text-[#1a2332]">Perangkat Pengunjung (30 hari)</div>
						<div class="mt-0.5 text-[11px] text-[#4f5b6d]">Berdasarkan pengunjung unik harian</div>
					</div>
					<div class="space-y-3">
						<div>
							<div class="mb-1 flex justify-between text-xs font-bold text-[#1a2332]">
								<span>HP / Seluler</span>
								<span class="angka text-[#7d4e21]">{ringkasan.persenHp}% ({formatAngkaId(ringkasan.hp30)})</span>
							</div>
							<div class="h-2.5 overflow-hidden rounded-full bg-[#efe6d8]">
								<div class="h-full rounded-full bg-[#c58f5c]" style="width: {ringkasan.persenHp}%"></div>
							</div>
						</div>
						<div>
							<div class="mb-1 flex justify-between text-xs font-bold text-[#1a2332]">
								<span>PC / Laptop</span>
								<span class="angka text-[#4f5b6d]">{ringkasan.persenDesktop}% ({formatAngkaId(ringkasan.desktop30)})</span>
							</div>
							<div class="h-2.5 overflow-hidden rounded-full bg-[#efe6d8]">
								<div class="h-full rounded-full bg-[#1a2332]" style="width: {ringkasan.persenDesktop}%"></div>
							</div>
						</div>
					</div>
				</div>
			</div>

			<!-- Halaman Terpopuler & Sumber Kunjungan (30 hari) -->
			<div class="grid grid-cols-1 gap-5 border-t border-[#e4dbc9] pt-4 text-xs md:grid-cols-2">
				<div class="space-y-2.5">
					<h4 class="font-bold text-[#1a2332]">Halaman Terpopuler (30 hari)</h4>
					{#if ringkasan.halamanTeratas.length === 0}
						<div class="text-[#4f5b6d]">Belum ada data tayangan halaman.</div>
					{:else}
						<ul class="m-0 list-none space-y-2 p-0">
							{#each ringkasan.halamanTeratas as h (h.jalur)}
								<li class="flex items-center justify-between gap-3 border-b border-[#e4dbc9]/70 py-1.5 last:border-0">
									<a
										href={h.jalur}
										target="_blank"
										class="truncate font-mono text-[11.5px] text-[#1a2332] no-underline hover:text-[#7d4e21]"
									>
										{h.jalur}
									</a>
									<span class="angka shrink-0 font-bold text-[#1a2332]">{formatAngkaId(h.tayangan)}×</span>
								</li>
							{/each}
						</ul>
					{/if}
				</div>

				<div class="space-y-2.5">
					<h4 class="font-bold text-[#1a2332]">Sumber Kunjungan (30 hari)</h4>
					{#if ringkasan.sumberTeratas.length === 0}
						<div class="text-[#4f5b6d]">Belum ada data sumber kunjungan.</div>
					{:else}
						<ul class="m-0 list-none space-y-2 p-0">
							{#each ringkasan.sumberTeratas as s (s.sumber)}
								<li class="space-y-1">
									<div class="flex items-center justify-between gap-2">
										<span class="truncate font-semibold text-[#1a2332]">{s.sumber}</span>
										<span class="angka shrink-0 font-bold text-[#1a2332]">{formatAngkaId(s.tayangan)}×</span>
									</div>
									<div class="h-1.5 overflow-hidden rounded-full bg-[#efe6d8]">
										<div class="h-full rounded-full bg-[#c58f5c]" style="width: {persenSumber(s.tayangan)}"></div>
									</div>
								</li>
							{/each}
						</ul>
					{/if}
				</div>
			</div>
		</section>
	{/if}
</div>
