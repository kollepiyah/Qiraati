<script lang="ts">
	import { browser } from '$app/env';
	import {
		DAFTAR_JENIS_WAQAF,
		HALAMAN_PILIHAN_CEPAT,
		JENIS_TANDA_WAQAF,
		type JenisWaqaf,
		type TandaWaqaf
	} from '#lib/data/waqafBawaan';
	import {
		normalisasiHalaman,
		perkiraanJuz,
		ringkasTeksDiff,
		susunGarisWaqaf,
		urlGambarMushaf,
		type GarisWaqaf
	} from '#lib/utils/waqafAdmin';
	import { pesanTerbit, terbitTuntas } from '#lib/utils/pesanWaqaf';
	import { waqafAdmin } from './waqafState.svelte';

	interface Props {
		namaPengurus: string;
		onPesan: (teks: string, gagal?: boolean) => void;
	}

	let { namaPengurus, onPesan }: Props = $props();

	let tabAktif = $state<'sunting' | 'riwayat'>('sunting');
	let inputHalaman = $state<string>(String(waqafAdmin.halaman));
	let gambarGagal = $state<boolean>(false);
	let gambarMemuat = $state<boolean>(true);
	let gambarMuatUlang = $state<number>(0);

	// Pilihan rentang baru (ketuk atau seret di kanvas mushaf)
	let pratinjauBaru = $state<{ x1: number; x2: number; y: number } | null>(null);
	let sedangSeret = $state<boolean>(false);
	let titikAwalSeret = $state<{ x: number; y: number } | null>(null);

	// Tanda terpasang yang sedang dipilih untuk diubah / digeser / dihapus
	let tandaTerpilihIds = $state<string[]>([]);

	// Dialog konfirmasi terbit & buang draf
	let dialogTerbitTerbuka = $state<boolean>(false);
	let catatanTerbit = $state<string>('');
	let galatTerbit = $state('');
	let sedangTerbit = $state(false);
	let dialogBuangTerbuka = $state<boolean>(false);

	let kanvasEl = $state<HTMLElement | null>(null);

	const halaman = $derived(waqafAdmin.halaman);
	const juzKini = $derived(perkiraanJuz(halaman));
	const urlGambar = $derived(
		gambarMuatUlang > 0
			? `${urlGambarMushaf(halaman)}&r=${gambarMuatUlang}`
			: urlGambarMushaf(halaman)
	);
	const daftarTanda = $derived(waqafAdmin.ambilDaftarDraf(halaman));
	const daftarGaris = $derived(susunGarisWaqaf(daftarTanda));
	const diffHalaman = $derived(waqafAdmin.diffHalaman(halaman));
	const ringkasanSemua = $derived(waqafAdmin.ringkasanSemuaDraf());
	const bisaUndo = $derived(waqafAdmin.bisaUndo(halaman));
	const bisaRedo = $derived(waqafAdmin.bisaRedo(halaman));
	const daftarRiwayat = $derived(
		waqafAdmin.riwayat.filter(
			(r) => waqafAdmin.saringRiwayat === null || r.halaman === waqafAdmin.saringRiwayat
		)
	);

	const daftarTandaTerpilih = $derived(
		tandaTerpilihIds
			.map((id) => daftarTanda.find((t) => t.id === id))
			.filter((t): t is TandaWaqaf => Boolean(t))
	);

	// Daftar opsi halaman cepat: gabungan halaman contoh + halaman yang punya tanda
	const opsiHalamanCepat = $derived.by(() => {
		const peta = new Map<number, string>();
		for (const item of HALAMAN_PILIHAN_CEPAT) peta.set(item.halaman, item.label);
		for (const k of Object.keys(waqafAdmin.draf)) {
			const no = Number(k);
			if (no >= 1 && no <= 604 && !peta.has(no)) peta.set(no, `Juz ${perkiraanJuz(no)}`);
		}
		if (!peta.has(halaman)) peta.set(halaman, `Juz ${perkiraanJuz(halaman)}`);
		return Array.from(peta.entries())
			.sort((a, b) => a[0] - b[0])
			.map(([no, label]) => ({
				no,
				label,
				jumlah: waqafAdmin.ambilDaftarDraf(no).length
			}));
	});

	$effect(() => {
		waqafAdmin.muatDariPeramban();
	});

	$effect(() => {
		inputHalaman = String(halaman);
		gambarGagal = false;
		gambarMemuat = true;
	});

	$effect(() => {
		if (!browser) return;
		const onKey = (e: KeyboardEvent) => {
			if (tabAktif !== 'sunting' || dialogTerbitTerbuka || dialogBuangTerbuka) return;
			const tag = (e.target as HTMLElement | null)?.tagName || '';
			if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;
			if (e.key === 'Escape') {
				pratinjauBaru = null;
				tandaTerpilihIds = [];
				return;
			}
			if (e.ctrlKey || e.metaKey) {
				const k = e.key.toLowerCase();
				if (k === 'z' && !e.shiftKey) {
					e.preventDefault();
					jalankanUndo();
				} else if (k === 'y' || (k === 'z' && e.shiftKey)) {
					e.preventDefault();
					jalankanRedo();
				}
			}
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	});

	function pindahHalaman(halBaru: number) {
		const target = normalisasiHalaman(halBaru);
		waqafAdmin.halaman = target;
		pratinjauBaru = null;
		tandaTerpilihIds = [];
	}

	function bukaDariInput(e: SubmitEvent) {
		e.preventDefault();
		const angka = Number(inputHalaman);
		if (!Number.isFinite(angka) || angka < 1 || angka > 604) {
			onPesan('Masukkan nomor halaman antara 1 sampai 604.', true);
			return;
		}
		pindahHalaman(angka);
	}

	function koordinatPersenDariEvent(e: PointerEvent): { x: number; y: number } | null {
		if (!kanvasEl) return null;
		const rect = kanvasEl.getBoundingClientRect();
		if (rect.width <= 0 || rect.height <= 0) return null;
		const x = Math.min(99, Math.max(1, ((e.clientX - rect.left) / rect.width) * 100));
		const y = Math.min(99, Math.max(2, ((e.clientY - rect.top) / rect.height) * 100));
		return {
			x: Math.round(x * 100) / 100,
			y: Math.round(y * 100) / 100
		};
	}

	function mulaiPointerKanvas(e: PointerEvent) {
		// Abaikan jika yang ditekan adalah garis tanda terpasang
		if ((e.target as HTMLElement | null)?.closest('[data-garis-waqaf]')) return;
		const pt = koordinatPersenDariEvent(e);
		if (!pt) return;
		tandaTerpilihIds = [];
		sedangSeret = true;
		titikAwalSeret = pt;
		pratinjauBaru = {
			x1: Math.max(1, Math.round((pt.x - 6) * 100) / 100),
			x2: Math.min(99, Math.round((pt.x + 6) * 100) / 100),
			y: pt.y
		};
		(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
	}

	function gerakPointerKanvas(e: PointerEvent) {
		if (!sedangSeret || !titikAwalSeret) return;
		const pt = koordinatPersenDariEvent(e);
		if (!pt) return;
		const jarakX = Math.abs(pt.x - titikAwalSeret.x);
		if (jarakX >= 2.2) {
			pratinjauBaru = {
				x1: Math.round(Math.min(titikAwalSeret.x, pt.x) * 100) / 100,
				x2: Math.round(Math.max(titikAwalSeret.x, pt.x) * 100) / 100,
				y: titikAwalSeret.y
			};
		}
	}

	function selesaiPointerKanvas(e: PointerEvent) {
		if (!sedangSeret) return;
		sedangSeret = false;
		titikAwalSeret = null;
		(e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
	}

	function pasangJenisBaru(jenis: JenisWaqaf) {
		if (!pratinjauBaru) return;
		waqafAdmin.tambahTanda(halaman, {
			jenis,
			x1: pratinjauBaru.x1,
			x2: pratinjauBaru.x2,
			y: pratinjauBaru.y
		});
		pratinjauBaru = null;
	}

	function pilihGarisTerpasang(garis: GarisWaqaf) {
		pratinjauBaru = null;
		const sama =
			tandaTerpilihIds.length === garis.ids.length &&
			garis.ids.every((id) => tandaTerpilihIds.includes(id));
		tandaTerpilihIds = sama ? [] : [...garis.ids];
	}

	function geserPratinjau(sumbu: 'x1' | 'x2' | 'y', nilai: number) {
		if (!pratinjauBaru) return;
		const berikut = { ...pratinjauBaru, [sumbu]: Math.round(nilai * 100) / 100 };
		if (berikut.x1 > berikut.x2 - 2) {
			if (sumbu === 'x1') berikut.x1 = Math.max(0, berikut.x2 - 2);
			else berikut.x2 = Math.min(100, berikut.x1 + 2);
		}
		pratinjauBaru = berikut;
	}

	function geserTandaTerpilih(idTanda: string, sumbu: 'x1' | 'x2' | 'y', nilai: number) {
		const target = daftarTanda.find((t) => t.id === idTanda);
		if (!target) return;
		const next = { ...target, [sumbu]: Math.round(nilai * 100) / 100 };
		if (next.x1 > next.x2 - 2) {
			if (sumbu === 'x1') next.x1 = Math.max(0, next.x2 - 2);
			else next.x2 = Math.min(100, next.x1 + 2);
		}
		waqafAdmin.ubahTanda(halaman, idTanda, { x1: next.x1, x2: next.x2, y: next.y });
	}

	function ubahJenisTanda(idTanda: string, jenisBaru: JenisWaqaf) {
		waqafAdmin.ubahTanda(halaman, idTanda, { jenis: jenisBaru });
	}

	function hapusTandaTerpilih(idTanda: string) {
		waqafAdmin.hapusTanda(halaman, idTanda);
		tandaTerpilihIds = tandaTerpilihIds.filter((id) => id !== idTanda);
	}

	function jalankanUndo() {
		if (waqafAdmin.undo(halaman)) {
			pratinjauBaru = null;
			tandaTerpilihIds = [];
		}
	}

	function jalankanRedo() {
		if (waqafAdmin.redo(halaman)) {
			pratinjauBaru = null;
			tandaTerpilihIds = [];
		}
	}

	async function konfirmasiTerbitkan(e: SubmitEvent) {
		e.preventDefault();
		if (sedangTerbit) return;
		galatTerbit = '';
		sedangTerbit = true;
		const hasil = await waqafAdmin.terbitkanSemuaDraf(namaPengurus, catatanTerbit);
		sedangTerbit = false;
		const pesan = pesanTerbit(hasil, namaPengurus);
		if (!terbitTuntas(hasil)) {
			// Dialog dibiarkan terbuka: drafnya utuh, tinggal ditekan lagi
			galatTerbit = pesan;
			return;
		}
		dialogTerbitTerbuka = false;
		catatanTerbit = '';
		pratinjauBaru = null;
		tandaTerpilihIds = [];
		if (pesan) onPesan(pesan);
	}

	function bukaDialogTerbit() {
		galatTerbit = '';
		dialogTerbitTerbuka = true;
	}

	function bukaRiwayat() {
		tabAktif = 'riwayat';
		// Saringan "halaman ini saja" mengikuti halaman yang sedang disunting
		void waqafAdmin.muatDariSupabase(true, waqafAdmin.saringRiwayat === null ? null : halaman);
	}

	function konfirmasiBuangDraf() {
		waqafAdmin.buangSemuaDraf();
		dialogBuangTerbuka = false;
		pratinjauBaru = null;
		tandaTerpilihIds = [];
		onPesan('Semua draf tanda waqaf dibuang dan dikembalikan ke versi yang terakhir diterbitkan.');
	}

	function kembalikanDariRiwayat(idRiwayat: string) {
		const res = waqafAdmin.pulihkanVersiSebagaiDraf(idRiwayat);
		if (!res) return;
		tabAktif = 'sunting';
		pratinjauBaru = null;
		tandaTerpilihIds = [];
		onPesan(
			`Versi "${res.ringkas}" dimuat sebagai draf baru di halaman ${res.halaman}. Periksa dahulu, lalu tekan Terbitkan bila sudah sesuai.`
		);
	}

	function warnaKiriGaris(g: GarisWaqaf): string {
		return g.belah ? JENIS_TANDA_WAQAF[g.belah.kiri].warna : JENIS_TANDA_WAQAF[g.jenis].warna;
	}

	function warnaKananGaris(g: GarisWaqaf): string {
		return g.belah ? JENIS_TANDA_WAQAF[g.belah.kanan].warna : JENIS_TANDA_WAQAF[g.jenis].warna;
	}
</script>

<section class="space-y-5 {tabAktif === 'sunting' ? 'pb-52 lg:pb-6' : ''}">
	<!-- Kepala layar tanpa garis bertitik hiasan -->
	<div class="flex flex-wrap items-end justify-between gap-3 rounded-3xl border border-[#e4dbc9] bg-white p-5">
		<div class="max-w-2xl">
			<div class="flex flex-wrap items-center gap-2">
				<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332] sm:text-2xl">
					Al-Qur'an Waqaf Ibtida'
				</h2>
				{#if ringkasanSemua.totalPerubahan > 0}
					<span class="rounded-full border border-[#c58f5c] bg-[#f2e5d3] px-2.5 py-0.5 text-xs font-bold text-[#7d4e21]">
						Draf: {ringkasanSemua.totalPerubahan} perubahan
					</span>
				{/if}
			</div>
			<p class="mt-1 text-xs leading-relaxed text-[#4f5b6d] sm:text-sm">
				Perubahan disimpan sebagai draf dulu. Setelah diterbitkan, guru menerimanya begitu membuka aplikasi dengan internet. Ammu belum tersambung, jadi tanda di sana belum ikut berubah.
			</p>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<button
				type="button"
				onclick={() => (tabAktif = 'sunting')}
				aria-pressed={tabAktif === 'sunting'}
				class="btn btn-sm btn-kotak {tabAktif === 'sunting' ? 'btn-gelap' : 'btn-garis'}"
			>
				Sunting Halaman
			</button>
			<button
				type="button"
				onclick={bukaRiwayat}
				aria-pressed={tabAktif === 'riwayat'}
				class="btn btn-sm btn-kotak {tabAktif === 'riwayat' ? 'btn-gelap' : 'btn-garis'}"
			>
				Riwayat Terbitan
			</button>
		</div>
	</div>

	{#if tabAktif === 'sunting'}
		<div class="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(320px,460px)_1fr]">
			<!-- Kolom Kiri: Pemilih Halaman + Kanvas Mushaf -->
			<div class="space-y-3">
				<!-- Pemilih halaman 1..604 -->
				<div class="space-y-2.5 rounded-2xl border border-[#e4dbc9] bg-white p-3.5">
					<div class="grid grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2">
						<button
							type="button"
							aria-label="Halaman sebelumnya"
							disabled={halaman <= 1}
							onclick={() => pindahHalaman(halaman - 1)}
							class="btn btn-ikon btn-garis"
						>
							<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<polyline points="15 18 9 12 15 6" />
							</svg>
						</button>

						<select
							aria-label="Pilih halaman cepat"
							value={halaman}
							onchange={(e) => pindahHalaman(Number((e.currentTarget as HTMLSelectElement).value))}
							class="min-h-[44px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-xs font-bold text-[#1a2332] sm:text-sm"
						>
							{#each opsiHalamanCepat as op (op.no)}
								<option value={op.no}>
									Hal. {op.no}, {op.label} ({op.jumlah > 0 ? `${op.jumlah} tanda` : 'kosong'})
								</option>
							{/each}
						</select>

						<button
							type="button"
							aria-label="Halaman berikutnya"
							disabled={halaman >= 604}
							onclick={() => pindahHalaman(halaman + 1)}
							class="btn btn-ikon btn-garis"
						>
							<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<polyline points="9 18 15 12 9 6" />
							</svg>
						</button>
					</div>

					<form onsubmit={bukaDariInput} class="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4f5b6d]">
						<span class="angka font-semibold">Juz {juzKini}, Hal. {halaman} dari 604</span>
						<div class="flex items-center gap-1.5">
							<label for="lompat-hal-waqaf" class="font-semibold">Ke hal.</label>
							<input
								id="lompat-hal-waqaf"
								type="number"
								min="1"
								max="604"
								bind:value={inputHalaman}
								class="angka min-h-[38px] w-20 rounded-xl border border-[#b9ae9c] bg-white px-2.5 text-xs font-bold text-[#1a2332]"
							/>
							<button type="submit" class="btn btn-sm btn-garis btn-kotak !min-h-[38px] !px-3">
								Buka
							</button>
						</div>
					</form>
				</div>

				<!-- Bingkai Kertas Krem Mushaf (gambar menyatu pakai mix-blend-mode: multiply) -->
				<div class="rounded-2xl border border-[#e4dbc9] bg-[#fcf9f2] p-3 pb-5 shadow-sm">
					<div class="mb-2 flex items-center justify-between border-b border-[#e4dbc9] pb-2 text-xs text-[#4f5b6d]">
						<span class="angka font-bold text-[#1a2332]">Halaman {halaman} ({daftarTanda.length} tanda)</span>
						<span>Ketuk atau seret mendatar di atas mushaf</span>
					</div>

					<!-- Kanvas Mushaf rasio 720 / 1355 persis Ammu -->
					<div
						bind:this={kanvasEl}
						role="application"
						aria-label="Kanvas tanda waqaf halaman {halaman}"
						onpointerdown={mulaiPointerKanvas}
						onpointermove={gerakPointerKanvas}
						onpointerup={selesaiPointerKanvas}
						onpointercancel={selesaiPointerKanvas}
						class="relative mx-auto aspect-[720/1355] w-full touch-none select-none bg-[#fcf9f2]"
					>
						{#if gambarGagal}
							<div class="flex h-full w-full flex-col items-center justify-center rounded-xl border border-dashed border-[#b9ae9c] bg-[#f7f2ea]/80 p-6 text-center">
								<p class="font-serif-judul text-base font-semibold text-[#1a2332]">
									Gambar halaman {halaman} belum dapat dimuat
								</p>
								<p class="mt-1 max-w-xs text-xs leading-relaxed text-[#4f5b6d]">
									Pastikan sambungan internet aktif untuk menampilkan lembaran mushaf. Tanda yang sudah terpasang tetap tampil di posisinya.
								</p>
								<button
									type="button"
									onclick={() => {
										gambarGagal = false;
										gambarMuatUlang += 1;
									}}
									class="btn btn-sm btn-garis btn-kotak mt-4"
								>
									Muat Ulang Halaman
								</button>
							</div>
						{:else}
							<img
								src={urlGambar}
								alt="Halaman {halaman} mushaf Al-Qur'an 15 baris"
								width="720"
								height="1355"
								draggable="false"
								onload={() => (gambarMemuat = false)}
								onerror={() => {
									gambarMemuat = false;
									gambarGagal = true;
								}}
								class="block h-full w-full select-none object-contain"
								style="mix-blend-mode: multiply;"
							/>
							{#if gambarMemuat}
								<div class="pointer-events-none absolute inset-0 flex items-center justify-center text-xs font-semibold text-[#4f5b6d]">
									Memuat halaman mushaf...
								</div>
							{/if}
						{/if}

						<!-- Lapisan Garis Tanda Waqaf (mendukung garis belah 2 warna) -->
						{#each daftarGaris as g (g.id)}
							<button
								type="button"
								data-garis-waqaf={g.id}
								onclick={(e) => {
									e.stopPropagation();
									pilihGarisTerpasang(g);
								}}
								aria-label="Tanda {g.belah
									? `${JENIS_TANDA_WAQAF[g.belah.kiri].tombol} dan Ibtida'`
									: JENIS_TANDA_WAQAF[g.jenis].tombol}, tekan untuk ubah atau hapus"
								class="garis-waqaf-item absolute z-20 flex h-[22px] -translate-y-1/2 items-center border-0 bg-transparent p-0 {g.ids.some(
									(id) => tandaTerpilihIds.includes(id)
								)
									? 'rounded bg-[#1a2332]/10 outline-2 outline-dashed outline-[#1a2332]'
									: ''}"
								style="left:{g.x1}%;width:{Math.max(2, g.x2 - g.x1)}%;top:{g.y}%;"
							>
								<span
									aria-hidden="true"
									class="h-[5px] w-[5px] shrink-0 rounded-full"
									style="background:{warnaKiriGaris(g)};"
								></span>
								<i
									aria-hidden="true"
									class="block h-[2px] flex-1"
									style="background:linear-gradient(90deg, {warnaKiriGaris(g)} 0 50%, {warnaKananGaris(g)} 50% 100%);"
								></i>
								<span
									aria-hidden="true"
									class="h-[5px] w-[5px] shrink-0 rounded-full"
									style="background:{warnaKananGaris(g)};"
								></span>

								{#if g.belah}
									<span
										aria-hidden="true"
										class="pointer-events-none absolute top-[13px] right-[calc(50%+3px)] whitespace-nowrap text-[7.5px] font-bold italic leading-none text-[#1a2332]"
									>
										{JENIS_TANDA_WAQAF[g.belah.kiri].label}
									</span>
									<span
										aria-hidden="true"
										class="pointer-events-none absolute top-[13px] left-[calc(50%+3px)] whitespace-nowrap text-[7.5px] font-bold italic leading-none text-[#1a2332]"
									>
										Ibtida'
									</span>
								{:else}
									<span
										aria-hidden="true"
										class="pointer-events-none absolute top-[13px] whitespace-nowrap text-[7.5px] font-bold italic leading-none text-[#1a2332] {JENIS_TANDA_WAQAF[g.jenis].rata === 'left'
											? 'left-0'
											: 'right-0'}"
									>
										{JENIS_TANDA_WAQAF[g.jenis].label}
									</span>
								{/if}
							</button>
						{/each}

						<!-- Pratinjau Rentang Baru Sebelum Memilih Warna Sakral -->
						{#if pratinjauBaru}
							<div
								aria-hidden="true"
								class="pointer-events-none absolute z-30 flex h-[10px] -translate-y-1/2 items-center"
								style="left:{pratinjauBaru.x1}%;width:{Math.max(2, pratinjauBaru.x2 - pratinjauBaru.x1)}%;top:{pratinjauBaru.y}%;"
							>
								<span class="h-[7px] w-[7px] shrink-0 rounded-full bg-[#1a2332]"></span>
								<i class="block h-[2.5px] flex-1 bg-[#1a2332]"></i>
								<span class="h-[7px] w-[7px] shrink-0 rounded-full bg-[#1a2332]"></span>
							</div>
						{/if}
					</div>
				</div>
			</div>

			<!-- Kolom Kanan (Desktop Sticky): Alat Editor, Status Draf, Keterangan 4 Warna Sakral -->
			<aside class="hidden space-y-4 lg:sticky lg:top-20 lg:block">
				<!-- Kotak Alat Sunting -->
				<div class="space-y-4 rounded-2xl border border-[#e4dbc9] bg-white p-5">
					<div class="flex items-center justify-between gap-2">
						<h3 class="font-serif-judul text-base font-semibold text-[#1a2332]">
							{pratinjauBaru
								? 'Pilih jenis tanda untuk dipasang'
								: daftarTandaTerpilih.length > 0
									? 'Ubah atau hapus tanda terpilih'
									: `Alat Sunting Hal. ${halaman}`}
						</h3>
						<div class="flex items-center gap-1.5">
							<button
								type="button"
								disabled={!bisaUndo}
								onclick={jalankanUndo}
								aria-label="Urungkan"
								title="Urungkan (Ctrl+Z)"
								class="btn btn-ikon btn-garis !h-10 !min-h-[40px] !w-10"
							>
								<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
									<path d="M3 7v6h6" />
									<path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
								</svg>
							</button>
							<button
								type="button"
								disabled={!bisaRedo}
								onclick={jalankanRedo}
								aria-label="Ulangi"
								title="Ulangi (Ctrl+Y)"
								class="btn btn-ikon btn-garis !h-10 !min-h-[40px] !w-10"
							>
								<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
									<path d="M21 7v6h-6" />
									<path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13" />
								</svg>
							</button>
						</div>
					</div>

					{#if pratinjauBaru}
						<div class="space-y-3">
							<div class="grid grid-cols-2 gap-2">
								{#each DAFTAR_JENIS_WAQAF as j (j.key)}
									<button
										type="button"
										onclick={() => pasangJenisBaru(j.key)}
										class="flex min-h-[46px] items-center gap-2 rounded-xl border border-[#b9ae9c] bg-white px-3 py-2 text-left text-xs font-bold text-[#1a2332] transition hover:bg-[#f7f2ea]"
										style="border-bottom: 4px solid {j.warna};"
									>
										<span
											aria-hidden="true"
											class="h-3 w-3 shrink-0 rounded-full border border-black/20"
											style="background:{j.warna};"
										></span>
										<span>{j.tombol}</span>
									</button>
								{/each}
							</div>

							<!-- Penggeser halus posisi X1 / X2 / Y -->
							<div class="space-y-2 rounded-xl border border-[#e4dbc9] bg-[#fdfcfa] p-3 text-xs">
								<div class="font-bold text-[#1a2332]">Geser posisi halus</div>
								<label class="grid grid-cols-[54px_1fr_42px] items-center gap-2">
									<span class="text-[#4f5b6d]">Kiri X1</span>
									<input
										type="range"
										min="0"
										max="96"
										step="0.2"
										value={pratinjauBaru.x1}
										oninput={(e) => geserPratinjau('x1', Number((e.currentTarget as HTMLInputElement).value))}
										class="accent-[#c58f5c]"
									/>
									<span class="angka text-right font-semibold">{pratinjauBaru.x1}%</span>
								</label>
								<label class="grid grid-cols-[54px_1fr_42px] items-center gap-2">
									<span class="text-[#4f5b6d]">Kanan X2</span>
									<input
										type="range"
										min="4"
										max="100"
										step="0.2"
										value={pratinjauBaru.x2}
										oninput={(e) => geserPratinjau('x2', Number((e.currentTarget as HTMLInputElement).value))}
										class="accent-[#c58f5c]"
									/>
									<span class="angka text-right font-semibold">{pratinjauBaru.x2}%</span>
								</label>
								<label class="grid grid-cols-[54px_1fr_42px] items-center gap-2">
									<span class="text-[#4f5b6d]">Tinggi Y</span>
									<input
										type="range"
										min="2"
										max="99"
										step="0.2"
										value={pratinjauBaru.y}
										oninput={(e) => geserPratinjau('y', Number((e.currentTarget as HTMLInputElement).value))}
										class="accent-[#c58f5c]"
									/>
									<span class="angka text-right font-semibold">{pratinjauBaru.y}%</span>
								</label>
							</div>

							<button
								type="button"
								onclick={() => (pratinjauBaru = null)}
								class="btn btn-sm btn-garis btn-kotak"
							>
								Batal Pilih
							</button>
						</div>
					{:else if daftarTandaTerpilih.length > 0}
						<div class="space-y-4">
							{#each daftarTandaTerpilih as t (t.id)}
								<div class="space-y-3 rounded-xl border border-[#e4dbc9] bg-[#fdfcfa] p-3.5">
									<div class="flex items-center justify-between gap-2">
										<span class="inline-flex items-center gap-2 text-xs font-bold text-[#1a2332]">
											<span
												aria-hidden="true"
												class="h-3 w-3 rounded-full"
												style="background:{JENIS_TANDA_WAQAF[t.jenis].warna};"
											></span>
											Terpasang: {JENIS_TANDA_WAQAF[t.jenis].tombol}
										</span>
										<button
											type="button"
											onclick={() => hapusTandaTerpilih(t.id)}
											class="btn btn-sm btn-garis btn-kotak !min-h-[34px] !px-3 !text-xs !text-[#b42318]"
										>
											Hapus
										</button>
									</div>

									<div class="grid grid-cols-2 gap-1.5">
										{#each DAFTAR_JENIS_WAQAF.filter((j) => j.key !== t.jenis) as j (j.key)}
											<button
												type="button"
												onclick={() => ubahJenisTanda(t.id, j.key)}
												class="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#b9ae9c] bg-white px-2.5 text-left text-[11px] font-bold text-[#1a2332] hover:bg-[#f7f2ea]"
												style="border-bottom: 3px solid {j.warna};"
											>
												<span
													aria-hidden="true"
													class="h-2.5 w-2.5 shrink-0 rounded-full"
													style="background:{j.warna};"
												></span>
												<span class="truncate">Ke {j.tombol}</span>
											</button>
										{/each}
									</div>

									<div class="space-y-1.5 pt-1 text-xs">
										<label class="grid grid-cols-[54px_1fr_42px] items-center gap-2">
											<span class="text-[#4f5b6d]">Kiri X1</span>
											<input
												type="range"
												min="0"
												max="96"
												step="0.2"
												value={t.x1}
												oninput={(e) => geserTandaTerpilih(t.id, 'x1', Number((e.currentTarget as HTMLInputElement).value))}
												class="accent-[#c58f5c]"
											/>
											<span class="angka text-right">{t.x1}%</span>
										</label>
										<label class="grid grid-cols-[54px_1fr_42px] items-center gap-2">
											<span class="text-[#4f5b6d]">Kanan X2</span>
											<input
												type="range"
												min="4"
												max="100"
												step="0.2"
												value={t.x2}
												oninput={(e) => geserTandaTerpilih(t.id, 'x2', Number((e.currentTarget as HTMLInputElement).value))}
												class="accent-[#c58f5c]"
											/>
											<span class="angka text-right">{t.x2}%</span>
										</label>
										<label class="grid grid-cols-[54px_1fr_42px] items-center gap-2">
											<span class="text-[#4f5b6d]">Tinggi Y</span>
											<input
												type="range"
												min="2"
												max="99"
												step="0.2"
												value={t.y}
												oninput={(e) => geserTandaTerpilih(t.id, 'y', Number((e.currentTarget as HTMLInputElement).value))}
												class="accent-[#c58f5c]"
											/>
											<span class="angka text-right">{t.y}%</span>
										</label>
									</div>
								</div>
							{/each}

							<button
								type="button"
								onclick={() => (tandaTerpilihIds = [])}
								class="btn btn-sm btn-garis btn-kotak"
							>
								Selesai Memilih
							</button>
						</div>
					{:else}
						<p class="text-xs leading-relaxed text-[#4f5b6d]">
							Ketuk atau seret mendatar di bawah kata pada gambar mushaf untuk memasang tanda baru. Ketuk garis tanda yang sudah terpasang untuk mengganti jenis, menggeser posisi, atau menghapus.
						</p>
					{/if}
				</div>

				<!-- Status Terbitan & Aksi Terbitkan -->
				<div
					class="space-y-3 rounded-2xl border p-5 {ringkasanSemua.totalPerubahan > 0
						? 'border-[#c58f5c] bg-[#f2e5d3]/60'
						: 'border-[#e4dbc9] bg-white'}"
				>
					<h3 class="font-serif-judul text-base font-semibold text-[#1a2332]">
						{ringkasanSemua.totalPerubahan > 0
							? `Draf belum terbit (${ringkasanSemua.totalPerubahan} perubahan)`
							: 'Status Terbitan'}
					</h3>

					{#if ringkasanSemua.totalPerubahan > 0}
						<p class="text-xs text-[#1a2332]">
							Ringkasan halaman {halaman}:
							<strong>{ringkasTeksDiff(diffHalaman) || 'perubahan berada di halaman lain'}</strong>.
						</p>
						<p class="text-xs leading-relaxed text-[#4f5b6d]">
							Guru baru menerimanya setelah draf ini diterbitkan.
						</p>
						<div class="flex flex-wrap gap-2">
							<button
								type="button"
								onclick={bukaDialogTerbit}
								class="btn btn-sm btn-gelap btn-kotak"
							>
								Terbitkan Perubahan
							</button>
							<button
								type="button"
								onclick={() => (dialogBuangTerbuka = true)}
								class="btn btn-sm btn-garis btn-kotak !text-[#b42318]"
							>
								Buang Draf
							</button>
						</div>
					{:else}
						<p class="text-xs leading-relaxed text-[#4f5b6d]">
							Halaman ini sudah sesuai terbitan cabang yang tampil di aplikasi guru.
						</p>
					{/if}
				</div>

				<!-- Keterangan 4 Warna Sakral -->
				<div class="space-y-2.5 rounded-2xl border border-[#e4dbc9] bg-white p-5">
					<h3 class="font-serif-judul text-base font-semibold text-[#1a2332]">
						Empat Warna Tanda Waqaf
					</h3>
					<div class="space-y-2 text-xs text-[#4f5b6d]">
						{#each DAFTAR_JENIS_WAQAF as j (j.key)}
							<div class="flex items-center gap-2.5">
								<span class="relative block h-[3px] w-7 shrink-0 rounded" style="background:{j.warna};" aria-hidden="true">
									<span class="absolute left-0 top-1/2 h-[6px] w-[6px] -translate-y-1/2 rounded-full" style="background:{j.warna};"></span>
									<span class="absolute right-0 top-1/2 h-[6px] w-[6px] -translate-y-1/2 rounded-full" style="background:{j.warna};"></span>
								</span>
								<span><strong class="text-[#1a2332]">{j.tombol}:</strong> {j.ket}</span>
							</div>
						{/each}
					</div>
				</div>
			</aside>
		</div>

		<!-- Bilah Alat Bawah Khusus HP (menggantikan navigasi bawah agar layar mushaf leluasa) -->
		<div
			aria-label="Alat penyunting tanda waqaf di ponsel"
			class="fixed inset-x-0 bottom-0 z-40 space-y-2.5 border-t-2 border-[#1a2332] bg-white px-3.5 py-2.5 shadow-[0_-10px_28px_-12px_rgba(26,35,50,0.28)] lg:hidden"
		>
			<div class="flex items-center justify-between gap-2">
				<span class="truncate text-xs font-bold text-[#1a2332]">
					{pratinjauBaru
						? 'Pilih jenis tanda'
						: daftarTandaTerpilih.length > 0
							? 'Ubah / hapus tanda'
							: `Hal. ${halaman} (${daftarTanda.length} tanda)`}
				</span>

				<div class="flex items-center gap-1.5">
					<button
						type="button"
						disabled={!bisaUndo}
						onclick={jalankanUndo}
						aria-label="Urungkan"
						class="btn btn-ikon btn-garis !h-9 !min-h-[36px] !w-9"
					>
						<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d="M3 7v6h6" />
							<path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
						</svg>
					</button>
					<button
						type="button"
						disabled={!bisaRedo}
						onclick={jalankanRedo}
						aria-label="Ulangi"
						class="btn btn-ikon btn-garis !h-9 !min-h-[36px] !w-9"
					>
						<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d="M21 7v6h-6" />
							<path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13" />
						</svg>
					</button>
					{#if pratinjauBaru || daftarTandaTerpilih.length > 0}
						<button
							type="button"
							onclick={() => {
								pratinjauBaru = null;
								tandaTerpilihIds = [];
							}}
							class="btn btn-sm btn-garis btn-kotak !min-h-[36px] !px-2.5 !text-xs"
						>
							Batal
						</button>
					{/if}
				</div>
			</div>

			{#if pratinjauBaru}
				<div class="grid grid-cols-2 gap-1.5">
					{#each DAFTAR_JENIS_WAQAF as j (j.key)}
						<button
							type="button"
							onclick={() => pasangJenisBaru(j.key)}
							class="flex min-h-[42px] items-center gap-2 rounded-xl border border-[#b9ae9c] bg-white px-2.5 text-left text-xs font-bold text-[#1a2332]"
							style="border-bottom: 4px solid {j.warna};"
						>
							<span class="h-2.5 w-2.5 shrink-0 rounded-full" style="background:{j.warna};" aria-hidden="true"></span>
							<span class="truncate">{j.tombol}</span>
						</button>
					{/each}
				</div>
				<div class="flex items-center justify-between gap-2 text-[11px] text-[#4f5b6d]">
					<span class="angka">X1 {pratinjauBaru.x1}% s.d. X2 {pratinjauBaru.x2}%</span>
					<div class="flex items-center gap-1">
						<button
							type="button"
							onclick={() => geserPratinjau('y', Math.max(2, pratinjauBaru!.y - 0.3))}
							class="btn btn-sm btn-garis btn-kotak !min-h-[32px] !px-2.5 !text-[11px]"
						>
							Naik
						</button>
						<button
							type="button"
							onclick={() => geserPratinjau('y', Math.min(99, pratinjauBaru!.y + 0.3))}
							class="btn btn-sm btn-garis btn-kotak !min-h-[32px] !px-2.5 !text-[11px]"
						>
							Turun
						</button>
					</div>
				</div>
			{:else if daftarTandaTerpilih.length > 0}
				{#each daftarTandaTerpilih as t (t.id)}
					<div class="space-y-1.5">
						<div class="flex items-center justify-between gap-2 text-xs">
							<span class="inline-flex items-center gap-1.5 font-bold text-[#1a2332]">
								<span class="h-2.5 w-2.5 rounded-full" style="background:{JENIS_TANDA_WAQAF[t.jenis].warna};"></span>
								{JENIS_TANDA_WAQAF[t.jenis].tombol}
							</span>
							<div class="flex items-center gap-1">
								<button
									type="button"
									onclick={() => geserTandaTerpilih(t.id, 'y', Math.max(2, t.y - 0.3))}
									class="btn btn-sm btn-garis btn-kotak !min-h-[32px] !px-2 !text-[11px]"
								>
									Naik
								</button>
								<button
									type="button"
									onclick={() => geserTandaTerpilih(t.id, 'y', Math.min(99, t.y + 0.3))}
									class="btn btn-sm btn-garis btn-kotak !min-h-[32px] !px-2 !text-[11px]"
								>
									Turun
								</button>
								<button
									type="button"
									onclick={() => hapusTandaTerpilih(t.id)}
									class="btn btn-sm btn-garis btn-kotak !min-h-[32px] !px-2.5 !text-[11px] !text-[#b42318]"
								>
									Hapus
								</button>
							</div>
						</div>
						<div class="grid grid-cols-3 gap-1">
							{#each DAFTAR_JENIS_WAQAF.filter((j) => j.key !== t.jenis) as j (j.key)}
								<button
									type="button"
									onclick={() => ubahJenisTanda(t.id, j.key)}
									class="truncate rounded-lg border border-[#b9ae9c] bg-white px-2 py-1.5 text-[11px] font-bold text-[#1a2332]"
									style="border-bottom: 3px solid {j.warna};"
								>
									{j.tombol}
								</button>
							{/each}
						</div>
					</div>
				{/each}
			{:else if ringkasanSemua.totalPerubahan > 0}
				<div class="flex items-center justify-between gap-2 border-t border-[#e4dbc9] pt-2">
					<span class="truncate text-xs text-[#4f5b6d]">
						<strong class="text-[#1a2332]">Draf:</strong>
						{ringkasTeksDiff(diffHalaman) || `${ringkasanSemua.totalPerubahan} perubahan`}
					</span>
					<div class="flex shrink-0 items-center gap-1.5">
						<button
							type="button"
							onclick={() => (dialogBuangTerbuka = true)}
							class="btn btn-sm btn-garis btn-kotak !min-h-[36px] !px-2.5 !text-xs !text-[#b42318]"
						>
							Buang
						</button>
						<button
							type="button"
							onclick={bukaDialogTerbit}
							class="btn btn-sm btn-gelap btn-kotak !min-h-[36px] !px-3 !text-xs"
						>
							Terbitkan
						</button>
					</div>
				</div>
			{:else}
				<p class="text-[11px] leading-snug text-[#4f5b6d]">
					Ketuk atau seret mendatar di mushaf untuk menambah tanda. Ketuk garis terpasang untuk ubah atau hapus.
				</p>
			{/if}
		</div>
	{:else}
		<!-- TAB RIWAYAT TERBITAN & ROLLBACK -->
		<div class="space-y-4">
			<div class="rounded-2xl border border-[#e4dbc9] bg-[#f2e5d3]/55 px-4 py-3 text-xs leading-relaxed text-[#1a2332]">
				Suntingan dari panel maupun dari layar baca tercatat di sini. Mengembalikan versi lama akan memuatnya sebagai <strong>draf baru</strong> agar bisa diperiksa dulu; guru baru menerimanya setelah draf itu diterbitkan.
			</div>

			<div class="flex flex-wrap items-center gap-2">
				<button
					type="button"
					onclick={() => waqafAdmin.muatRiwayat(null)}
					aria-pressed={waqafAdmin.saringRiwayat === null}
					class="btn btn-sm btn-kotak {waqafAdmin.saringRiwayat === null ? 'btn-gelap' : 'btn-garis'}"
				>
					Semua halaman
				</button>
				<button
					type="button"
					onclick={() => waqafAdmin.muatRiwayat(halaman)}
					aria-pressed={waqafAdmin.saringRiwayat !== null}
					class="btn btn-sm btn-kotak {waqafAdmin.saringRiwayat !== null ? 'btn-gelap' : 'btn-garis'}"
				>
					Halaman {waqafAdmin.saringRiwayat ?? halaman} saja
				</button>
			</div>

			{#if waqafAdmin.statusRiwayat === 'galat'}
				<div role="alert" class="flex flex-wrap items-center gap-2 text-xs font-bold text-[#b42318]">
					<span>Riwayat belum terbaca. Periksa sambungan internet.</span>
					<button
						type="button"
						onclick={() => waqafAdmin.muatRiwayat(waqafAdmin.saringRiwayat)}
						class="btn btn-sm btn-garis btn-kotak"
					>
						Coba lagi
					</button>
				</div>
			{/if}

			{#if daftarRiwayat.length > 0}
				<div class="divide-y divide-[#e4dbc9] overflow-hidden rounded-2xl border border-[#e4dbc9] bg-white">
					{#each daftarRiwayat as r (r.id)}
						<div class="flex flex-wrap items-start justify-between gap-3 p-4">
							<div class="min-w-0 flex-1 space-y-1">
								<div class="text-sm font-bold text-[#1a2332]">
									Halaman {r.halaman}, {r.ringkas}
								</div>
								<div class="angka flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-[#4f5b6d]">
									<span>Oleh {r.oleh}</span>
									<span>{r.waktu}</span>
									<span>{r.snapshot.length} tanda tersimpan</span>
								</div>
								{#if r.catatan}
									<p class="text-xs text-[#4f5b6d]">{r.catatan}</p>
								{/if}
							</div>

							<div class="shrink-0">
								{#if r.aktif}
									<span class="inline-flex min-h-[34px] items-center rounded-full bg-[#ecfdf5] px-3 text-xs font-bold text-[#1d6b43]">
										Versi terbit saat ini
									</span>
								{:else}
									<button
										type="button"
										onclick={() => kembalikanDariRiwayat(r.id)}
										class="btn btn-sm btn-garis btn-kotak !min-h-[36px] !text-xs"
									>
										Kembalikan versi ini
									</button>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			{:else if waqafAdmin.statusRiwayat !== 'galat'}
				<p role="status" class="text-xs text-[#4f5b6d]">
					{waqafAdmin.statusRiwayat === 'memuat' ? 'Memuat riwayat…' : 'Belum ada riwayat.'}
				</p>
			{/if}
		</div>
	{/if}
</section>

<!-- Dialog Konfirmasi Terbitkan Perubahan -->
{#if dialogTerbitTerbuka}
	<div
		role="dialog"
		aria-modal="true"
		aria-labelledby="judul-dialog-terbit"
		class="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4"
	>
		<button
			type="button"
			aria-label="Tutup dialog terbitkan"
			onclick={() => (dialogTerbitTerbuka = false)}
			class="fixed inset-0 border-0 bg-[#0b1019]/60 p-0"
		></button>
		<form
			onsubmit={konfirmasiTerbitkan}
			class="relative z-10 w-full max-w-lg space-y-4 rounded-t-3xl border border-[#e4dbc9] bg-white p-5 pb-7 shadow-2xl sm:rounded-3xl sm:p-6"
		>
			<div class="flex items-start justify-between gap-3">
				<h3 id="judul-dialog-terbit" class="font-serif-judul text-lg font-semibold text-[#1a2332]">
					Terbitkan Perubahan Tanda Waqaf
				</h3>
				<button
					type="button"
					aria-label="Tutup"
					onclick={() => (dialogTerbitTerbuka = false)}
					class="btn btn-ikon btn-garis !h-9 !min-h-[36px] !w-9"
				>
					<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
						<line x1="6" y1="6" x2="18" y2="18" />
						<line x1="18" y1="6" x2="6" y2="18" />
					</svg>
				</button>
			</div>

			<div class="rounded-2xl border border-[#c58f5c]/50 bg-[#f2e5d3]/55 p-3.5 text-xs leading-relaxed text-[#1a2332]">
				Guru menerimanya <strong>begitu membuka aplikasi dengan internet</strong>. Ammu belum tersambung, jadi tanda di sana belum ikut berubah.
			</div>

			<div class="space-y-1.5 text-xs text-[#4f5b6d]">
				<div class="font-bold text-[#1a2332]">
					Ringkasan perubahan ({ringkasanSemua.totalPerubahan} tanda di {ringkasanSemua.halamanBerubah.length} halaman):
				</div>
				<ul class="m-0 list-disc space-y-1 pl-5">
					{#each ringkasanSemua.halamanBerubah as halNo (halNo)}
						<li>
							Halaman {halNo}: {ringkasTeksDiff(ringkasanSemua.rincianPerHalaman[String(halNo)]!)}
						</li>
					{/each}
				</ul>
			</div>

			<label class="block space-y-1">
				<span class="text-xs font-bold text-[#1a2332]">Catatan riwayat (opsional)</span>
				<input
					type="text"
					bind:value={catatanTerbit}
					placeholder="Contoh: Penyesuaian hasil MMQ dan tashih cabang"
					class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm text-[#1a2332]"
				/>
			</label>

			{#if galatTerbit}
				<p role="alert" class="text-xs font-bold text-[#b42318]">{galatTerbit}</p>
			{/if}

			<div class="flex flex-wrap justify-end gap-2 pt-2">
				<button
					type="button"
					onclick={() => (dialogTerbitTerbuka = false)}
					class="btn btn-sm btn-garis btn-kotak"
				>
					Batal
				</button>
				<button type="submit" disabled={sedangTerbit} class="btn btn-sm btn-gelap btn-kotak">
					{sedangTerbit ? 'Menerbitkan…' : 'Terbitkan Sekarang'}
				</button>
			</div>
		</form>
	</div>
{/if}

<!-- Dialog Konfirmasi Buang Draf -->
{#if dialogBuangTerbuka}
	<div
		role="dialog"
		aria-modal="true"
		aria-labelledby="judul-dialog-buang"
		class="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4"
	>
		<button
			type="button"
			aria-label="Tutup dialog buang draf"
			onclick={() => (dialogBuangTerbuka = false)}
			class="fixed inset-0 border-0 bg-[#0b1019]/60 p-0"
		></button>
		<div class="relative z-10 w-full max-w-md space-y-4 rounded-t-3xl border border-[#e4dbc9] bg-white p-5 pb-7 shadow-2xl sm:rounded-3xl sm:p-6">
			<h3 id="judul-dialog-buang" class="font-serif-judul text-lg font-semibold text-[#1a2332]">
				Buang semua draf tanda waqaf?
			</h3>
			<p class="text-xs leading-relaxed text-[#4f5b6d] sm:text-sm">
				{ringkasanSemua.totalPerubahan} perubahan yang belum diterbitkan akan dibuang dan dikembalikan ke versi yang terakhir terbit.
			</p>
			<div class="flex flex-wrap justify-end gap-2">
				<button
					type="button"
					onclick={() => (dialogBuangTerbuka = false)}
					class="btn btn-sm btn-garis btn-kotak"
				>
					Batal
				</button>
				<button
					type="button"
					onclick={konfirmasiBuangDraf}
					class="btn btn-sm btn-garis btn-kotak !border-[#b42318] !text-[#b42318]"
				>
					Buang Draf
				</button>
			</div>
		</div>
	</div>
{/if}
