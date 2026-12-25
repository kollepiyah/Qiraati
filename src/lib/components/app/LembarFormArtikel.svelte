<script lang="ts">
	// Layar overlay tulis & edit artikel langsung di dalam /app memakai Tiptap + InputGambar.
	import { onMount, untrack } from 'svelte';
	import type { ArtikelItem, ReferensiArtikel } from '#lib/data/konten';
	import { situs } from '#lib/stores/situs.svelte';
	import { appGuru } from '#lib/stores/appGuru.svelte';
	import { amanahApp } from '#lib/stores/amanahApp.svelte';
	import { tutupDenganKembali } from '#lib/stores/langkahKembali.svelte';
	import {
		artikelKeHtml,
		buatSlug,
		ekstrakRingkasanTeks,
		estimasiBacaMenit,
		normalisasiReferensi,
		sanitizeHtml
	} from '#lib/utils/artikel';
	import {
		bacaDrafArtikel,
		hapusDrafArtikel,
		labelWaktuDraf,
		simpanDrafArtikel,
		type DrafArtikel
	} from '#lib/utils/drafArtikel';
	import EditorArtikelTiptap from '#lib/components/admin/EditorArtikelTiptap.svelte';
	import InputGambar from '#lib/components/admin/InputGambar.svelte';

	interface Props {
		terbuka: boolean;
		artikelEdit: ArtikelItem | null;
		onTutup: (adaDraf: boolean) => void;
		onSelesai: (hasil: { artikel: ArtikelItem; pesan: string }) => void;
	}

	let { terbuka, artikelEdit, onTutup, onSelesai }: Props = $props();

	const KATEGORI_CEPAT = ['Kajian', 'Panduan', 'Pelatihan', 'Pengumuman', 'Literasi'] as const;

	let idItem = $state('');
	let slugAsli = $state('');
	let slugManual = $state(false);
	let judul = $state('');
	let slug = $state('');
	let kategori = $state('Kajian');
	let status = $state<'terbit' | 'draf'>('terbit');
	let tanggal = $state('');
	let penulis = $state('');
	let penulisKeterangan = $state('');
	let penulisFotoUrl = $state('');
	let unggulan = $state(false);
	let gambarUrl = $state('');
	let ringkasan = $state('');
	let isiHtml = $state('');
	let referensi = $state<ReferensiArtikel[]>([]);
	let ringkasTeks = $state('');
	let bukaTambahan = $state(false);
	let galat = $state('');
	let sedangSimpan = $state(false);

	let drafDilanjutkan = $state(''); // waktu draf yang dilanjutkan, '' bila form mulai dari versi tersimpan
	let infoDraf = $state('');
	let yakinBuang = $state(false);
	let isiAwal = '';
	let timerDraf: ReturnType<typeof setTimeout> | undefined;

	const isian = (): Omit<DrafArtikel, 'disimpanPada'> => ({
		id: idItem,
		judul,
		slug,
		kategori,
		penulis,
		penulisKeterangan,
		penulisFotoUrl,
		ringkasan,
		gambarUrl,
		isiHtml,
		referensi: $state.snapshot(referensi),
		status,
		tanggal,
		unggulan,
		ringkasDaftar: ringkasTeks
			.split('\n')
			.map((s) => s.trim())
			.filter(Boolean)
	});

	// Diisi ulang hanya saat lembar dibuka: muat ulang data di latar tidak boleh menimpa ketikan
	$effect(() => {
		if (terbuka) untrack(bukaForm);
	});

	$effect(() => {
		const isi = JSON.stringify(isian());
		if (!terbuka || isi === isiAwal) return;
		timerDraf = setTimeout(simpanDraf, 600);
		return () => clearTimeout(timerDraf);
	});

	// Halaman bisa ditinggalkan tanpa lewat "Tutup", mis. lewat tombol Maju atau alamat lain
	onMount(() => () => simpanDraf());

	// Tombol Kembali HP mudah tertekan tanpa sengaja: kalau drafnya gagal disimpan, formulir tetap terbuka
	tutupDenganKembali(
		() => terbuka,
		() => {
			const draf = simpanDraf();
			if (draf === 'gagal') {
				galat =
					'Tulisan ini tidak bisa disimpan sebagai draf di perangkat ini. Ketuk Simpan dulu, atau Tutup untuk meninggalkannya.';
				return;
			}
			onTutup(draf === 'tersimpan');
		}
	);

	function bukaForm() {
		galat = '';
		sedangSimpan = false;
		yakinBuang = false;
		infoDraf = '';
		isiDariTersimpan();
		isiAwal = JSON.stringify(isian());
		const draf = bacaDrafArtikel(idItem);
		drafDilanjutkan = draf ? labelWaktuDraf(draf.disimpanPada) : '';
		if (draf) pasangDraf(draf);
	}

	/** 'gagal' berarti ada tulisan baru yang ditolak penyimpanan perangkat, jadi masih bisa hilang. */
	function simpanDraf(): 'tidak-berubah' | 'tersimpan' | 'gagal' {
		clearTimeout(timerDraf);
		if (!terbuka) return 'tidak-berubah';
		const isi = isian();
		if (JSON.stringify(isi) === isiAwal) {
			hapusDrafArtikel(idItem);
			infoDraf = '';
			return 'tidak-berubah';
		}
		const waktu = simpanDrafArtikel(isi);
		infoDraf = waktu
			? `Draf tersimpan ${labelWaktuDraf(waktu)}`
			: 'Draf tidak bisa disimpan di perangkat ini';
		return waktu ? 'tersimpan' : 'gagal';
	}

	function tutup() {
		onTutup(simpanDraf() === 'tersimpan');
	}

	function buangDraf() {
		if (!yakinBuang) {
			yakinBuang = true;
			return;
		}
		hapusDrafArtikel(idItem);
		bukaForm();
	}

	function pasangDraf(d: DrafArtikel) {
		judul = d.judul || '';
		slug = d.slug || '';
		slugManual = Boolean(d.slug);
		kategori = d.kategori || 'Kajian';
		status = d.status === 'draf' ? 'draf' : 'terbit';
		tanggal = d.tanggal || appGuru.hariIni;
		penulis = d.penulis || '';
		penulisKeterangan = d.penulisKeterangan || '';
		penulisFotoUrl = d.penulisFotoUrl || '';
		unggulan = Boolean(d.unggulan);
		gambarUrl = d.gambarUrl || '';
		ringkasan = d.ringkasan || '';
		isiHtml = d.isiHtml || '';
		referensi = normalisasiReferensi(d.referensi);
		ringkasTeks = (d.ringkasDaftar ?? []).join('\n');
		bukaTambahan = referensi.length > 0 || ringkasTeks !== '' || penulisKeterangan !== '';
	}

	function isiDariTersimpan() {
		if (artikelEdit) {
			idItem = artikelEdit.id || artikelEdit.slug;
			slugAsli = artikelEdit.slug;
			slugManual = true;
			judul = artikelEdit.judul;
			slug = artikelEdit.slug;
			kategori = artikelEdit.kategori || 'Kajian';
			status = artikelEdit.status === 'draf' ? 'draf' : 'terbit';
			tanggal = artikelEdit.tanggal || appGuru.hariIni;
			penulis = artikelEdit.penulis || amanahApp.username || 'Amanah Cabang Qiraati Sidoarjo';
			penulisKeterangan = artikelEdit.penulisKeterangan || '';
			penulisFotoUrl = artikelEdit.penulisFotoUrl || '';
			unggulan = Boolean(artikelEdit.unggulan);
			gambarUrl = artikelEdit.gambarUrl || '';
			ringkasan = artikelEdit.ringkasan || '';
			isiHtml = artikelKeHtml(artikelEdit);
			referensi = normalisasiReferensi(artikelEdit.referensi);
			ringkasTeks = (artikelEdit.ringkasDaftar || []).join('\n');
			bukaTambahan = referensi.length > 0 || (artikelEdit.ringkasDaftar?.length ?? 0) > 0;
		} else {
			idItem = '';
			slugAsli = '';
			slugManual = false;
			judul = '';
			slug = '';
			kategori = 'Kajian';
			status = 'terbit';
			tanggal = appGuru.hariIni;
			penulis = amanahApp.username || 'Amanah Cabang Qiraati Sidoarjo';
			penulisKeterangan = '';
			penulisFotoUrl = '';
			unggulan = false;
			gambarUrl = '';
			ringkasan = '';
			isiHtml = '';
			referensi = [];
			ringkasTeks = '';
			bukaTambahan = false;
		}
	}

	function perbaruiSlugOtomatis() {
		if (slugManual) return;
		slug = buatSlug(judul);
	}

	function tambahReferensi() {
		referensi = [...referensi, { judul: '', url: '' }];
	}

	function hapusReferensi(idx: number) {
		referensi = referensi.filter((_, i) => i !== idx);
	}

	async function simpan(e?: SubmitEvent) {
		e?.preventDefault();
		galat = '';
		const judulBersih = judul.trim();
		if (!judulBersih) {
			galat = 'Judul artikel wajib diisi.';
			return;
		}
		const slugBersih = buatSlug(slug.trim() || judulBersih);
		if (!slugBersih) {
			galat = 'Alamat tautan (slug) tidak sah. Gunakan huruf atau angka.';
			return;
		}
		const isiAman = sanitizeHtml(isiHtml);
		if (!isiAman) {
			galat = 'Isi artikel masih kosong. Tuliskan minimal satu paragraf.';
			return;
		}

		const daftarLama = $state.snapshot(situs.artikel);
		const bentrok = daftarLama.find(
			(a) => a.slug === slugBersih && (a.id || a.slug) !== idItem && a.slug !== slugAsli
		);
		if (bentrok) {
			galat = `Alamat "/artikel/${slugBersih}" sudah dipakai artikel lain.`;
			return;
		}

		const menit = estimasiBacaMenit(isiAman);
		const ringkasanAkhir = ringkasan.trim() || ekstrakRingkasanTeks(isiAman);

		const itemBaru: ArtikelItem = {
			id: idItem || `art-${Date.now()}`,
			slug: slugBersih,
			judul: judulBersih,
			kategori: kategori.trim() || 'Kajian',
			tanggal: tanggal || appGuru.hariIni,
			waktuBaca: `${menit} menit baca`,
			ringkasan: ringkasanAkhir,
			isi: [ringkasanAkhir],
			isiHtml: isiAman,
			penulis: penulis.trim() || 'Amanah Cabang Qiraati Sidoarjo',
			penulisKeterangan: penulisKeterangan.trim() || undefined,
			penulisFotoUrl: penulisFotoUrl || undefined,
			gambarUrl: gambarUrl.trim() || undefined,
			unggulan,
			referensi: normalisasiReferensi(referensi),
			ringkasDaftar: isian().ringkasDaftar ?? [],
			tautanTerkait: artikelEdit?.tautanTerkait,
			status
		};

		sedangSimpan = true;
		try {
			const res = await situs.simpanSatuArtikel(itemBaru, slugAsli);
			if (!res.ok && res.galat) {
				galat = res.galat;
				return;
			}
			hapusDrafArtikel(idItem);
			isiAwal = JSON.stringify(isian());
			const pesan = artikelEdit
				? `Artikel diperbarui${res.tersinkron ? ' ke Supabase' : ''}.`
				: `Artikel disimpan${res.tersinkron ? ' ke Supabase' : ''}.`;
			onSelesai({ artikel: itemBaru, pesan });
		} finally {
			sedangSimpan = false;
		}
	}
</script>

{#if terbuka}
	<div
		role="dialog"
		aria-modal="true"
		aria-label={artikelEdit ? 'Edit artikel' : 'Tulis artikel baru'}
		tabindex="-1"
		class="fixed inset-0 z-[60] flex flex-col"
		style="background-color: var(--app-bg); color: var(--app-ink);"
	>
		<!-- Bilah atas sticky -->
		<div aria-hidden="true" class="app-kanvas shrink-0" style="height: env(safe-area-inset-top, 0px);"></div>
		<header
			class="shrink-0"
			style="background-color: var(--app-surface); border-bottom: 1px solid var(--app-line);"
		>
			<div class="mx-auto flex h-[54px] max-w-[720px] items-center justify-between gap-2 px-3">
				<button
					type="button"
					onclick={tutup}
					class="min-h-[40px] rounded-[10px] px-2.5 text-[13px] font-bold"
					style="color: var(--app-muted);"
				>
					Tutup
				</button>

				<div class="min-w-0 text-center">
					<h2 class="font-serif-judul m-0 truncate text-[16px] font-bold" style="color: var(--app-ink);">
						{artikelEdit ? 'Edit Artikel' : 'Tulis Artikel'}
					</h2>
					{#if infoDraf}
						<p class="angka m-0 truncate text-[11px]" style="color: var(--app-muted);">{infoDraf}</p>
					{/if}
				</div>

				<button
					type="button"
					disabled={sedangSimpan}
					onclick={() => simpan()}
					class="min-h-[38px] rounded-full px-4 text-[12.5px] font-bold disabled:opacity-50"
					style="background-color: var(--app-accent); color: var(--app-accent-btn-ink);"
				>
					{sedangSimpan ? 'Simpan…' : 'Simpan'}
				</button>
			</div>
		</header>

		<!-- Di luar daerah gulir: tombol Simpan selalu terlihat, jadi sebab gagalnya juga harus terlihat -->
		{#if galat}
			<div class="shrink-0 px-3.5 pt-3">
				<p
					role="alert"
					class="m-0 mx-auto max-w-[720px] rounded-[12px] px-3.5 py-2.5 text-[12.5px] font-semibold text-rose-500"
					style="background-color: rgba(225, 29, 72, 0.12); border: 1px solid rgba(225, 29, 72, 0.3);"
				>
					{galat}
				</p>
			</div>
		{/if}

		<form
			onsubmit={simpan}
			class="flex-1 overflow-y-auto px-3.5 py-4"
			style="padding-bottom: max(2rem, env(safe-area-inset-bottom, 0px));"
		>
			<div class="mx-auto max-w-[720px] space-y-4">
				{#if drafDilanjutkan}
					<div
						class="flex flex-wrap items-center justify-between gap-2 rounded-[12px] px-3.5 py-2.5"
						style="background-color: var(--app-surface); border: 1px solid var(--app-accent-border);"
					>
						<span class="text-[12.5px]" style="color: var(--app-ink);">
							Melanjutkan draf yang belum disimpan ({drafDilanjutkan}).
						</span>
						<button
							type="button"
							onclick={buangDraf}
							class="min-h-[34px] rounded-[9px] px-3 text-[12px] font-bold"
							style={yakinBuang
								? 'background-color: #be123c; color: #ffffff;'
								: 'background-color: rgba(225, 29, 72, 0.12); border: 1px solid rgba(225, 29, 72, 0.32); color: #f43f5e;'}
						>
							{yakinBuang ? 'Yakin Buang?' : 'Buang Draf'}
						</button>
					</div>
				{/if}

				<!-- Status Terbit / Draf -->
				<div
					role="group"
					aria-label="Status artikel"
					class="grid grid-cols-2 gap-1.5 rounded-[12px] p-1"
					style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
				>
					<button
						type="button"
						aria-pressed={status === 'terbit'}
						onclick={() => (status = 'terbit')}
						class="min-h-[38px] rounded-[9px] text-[12.5px] font-bold"
						style="background-color: {status === 'terbit'
							? 'var(--app-accent)'
							: 'transparent'}; color: {status === 'terbit'
							? 'var(--app-accent-btn-ink)'
							: 'var(--app-muted)'};"
					>
						Terbit
					</button>
					<button
						type="button"
						aria-pressed={status === 'draf'}
						onclick={() => (status = 'draf')}
						class="min-h-[38px] rounded-[9px] text-[12.5px] font-bold"
						style="background-color: {status === 'draf'
							? 'var(--app-accent)'
							: 'transparent'}; color: {status === 'draf'
							? 'var(--app-accent-btn-ink)'
							: 'var(--app-muted)'};"
					>
						Draf
					</button>
				</div>

				<!-- Judul & Slug -->
				<label class="block space-y-1">
					<span class="text-[12px] font-bold" style="color: var(--app-muted);">Judul artikel</span>
					<input
						type="text"
						required
						bind:value={judul}
						oninput={perbaruiSlugOtomatis}
						placeholder="Tuliskan judul artikel..."
						class="min-h-[44px] w-full rounded-[12px] px-3.5 text-[14.5px] font-semibold outline-none"
						style="background-color: var(--app-surface); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
					/>
				</label>

				<label class="block space-y-1">
					<span class="text-[12px] font-bold" style="color: var(--app-muted);">Tautan (slug)</span>
					<input
						type="text"
						bind:value={slug}
						oninput={() => (slugManual = true)}
						placeholder="otomatis-dari-judul"
						class="min-h-[40px] w-full rounded-[11px] px-3 text-[12.5px] outline-none"
						style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-ink);"
					/>
				</label>

				<!-- Kategori cepat -->
				<div class="space-y-2">
					<span class="block text-[12px] font-bold" style="color: var(--app-muted);">Kategori</span>
					<div class="flex flex-wrap gap-1.5">
						{#each KATEGORI_CEPAT as kat (kat)}
							<button
								type="button"
								onclick={() => (kategori = kat)}
								class="min-h-[34px] rounded-full px-3 text-[12px] font-bold"
								style="background-color: {kategori === kat
									? 'var(--app-accent)'
									: 'var(--app-surface)'}; color: {kategori === kat
									? 'var(--app-accent-btn-ink)'
									: 'var(--app-muted)'}; border: 1px solid {kategori === kat
									? 'var(--app-accent)'
									: 'var(--app-line)'};"
							>
								{kat}
							</button>
						{/each}
					</div>
				</div>

				<!-- Tanggal & Penulis -->
				<div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
					<label class="block space-y-1">
						<span class="text-[12px] font-bold" style="color: var(--app-muted);">Tanggal</span>
						<input
							type="date"
							bind:value={tanggal}
							class="angka min-h-[42px] w-full rounded-[11px] px-3 text-[13px] outline-none"
							style="background-color: var(--app-surface); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
						/>
					</label>
					<label class="block space-y-1">
						<span class="text-[12px] font-bold" style="color: var(--app-muted);">Penulis</span>
						<input
							type="text"
							bind:value={penulis}
							placeholder="Nama penulis"
							class="min-h-[42px] w-full rounded-[11px] px-3 text-[13px] outline-none"
							style="background-color: var(--app-surface); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
						/>
					</label>
				</div>

				<!-- Foto Sampul (kontainer terang agar kontrol InputGambar tetap kontras di mode gelap) -->
				<div class="text-[#1a2332]">
					<InputGambar
						label="Foto sampul (opsional)"
						folder="artikel"
						value={gambarUrl}
						onchange={(v) => (gambarUrl = v)}
					/>
				</div>

				<!-- Ringkasan singkat -->
				<label class="block space-y-1">
					<span class="text-[12px] font-bold" style="color: var(--app-muted);">
						Ringkasan singkat (opsional)
					</span>
					<textarea
						rows="2"
						bind:value={ringkasan}
						placeholder="Kosongkan untuk mengambil otomatis dari paragraf awal..."
						class="w-full rounded-[11px] p-3 text-[13px] outline-none"
						style="background-color: var(--app-surface); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
					></textarea>
				</label>

				<!-- Isi Artikel (Tiptap dalam wadah teks gelap-di-kertas agar tajam di mode gelap/terang) -->
				<div class="space-y-1.5">
					<span class="block text-[12px] font-bold" style="color: var(--app-muted);">
						Isi artikel
					</span>
					<div class="text-[#1a2332]">
						<EditorArtikelTiptap value={isiHtml} onchange={(html) => (isiHtml = html)} />
					</div>
				</div>

				<!-- Bagian Opsional: Keterangan Penulis, Referensi & Ringkasan Langkah -->
				<div
					class="overflow-hidden rounded-[14px]"
					style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
				>
					<button
						type="button"
						aria-expanded={bukaTambahan}
						onclick={() => (bukaTambahan = !bukaTambahan)}
						class="flex min-h-[46px] w-full items-center justify-between px-3.5 text-[13px] font-bold"
						style="color: var(--app-ink);"
					>
						<span>Referensi &amp; Keterangan Tambahan</span>
						<span class="text-[11px]" style="color: var(--app-muted);">
							{bukaTambahan ? 'Tutup' : 'Buka'}
						</span>
					</button>

					{#if bukaTambahan}
						<div class="space-y-3 px-3.5 pb-4" style="border-top: 1px solid var(--app-line);">
							<label class="block space-y-1 pt-3">
								<span class="text-[12px] font-bold" style="color: var(--app-muted);">
									Keterangan penulis (opsional)
								</span>
								<input
									type="text"
									bind:value={penulisKeterangan}
									placeholder="Contoh: Amanah Metodologi / Guru Bersyahadah"
									class="min-h-[40px] w-full rounded-[10px] px-3 text-[13px] outline-none"
									style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
								/>
							</label>

							<div class="space-y-2">
								<div class="flex items-center justify-between gap-2">
									<span class="text-[12px] font-bold" style="color: var(--app-muted);">
										Sumber &amp; Referensi
									</span>
									<button
										type="button"
										onclick={tambahReferensi}
										class="min-h-[32px] rounded-lg px-2.5 text-[11.5px] font-bold"
										style="background-color: var(--app-accent-soft); color: var(--app-accent-teks);"
									>
										+ Tambah
									</button>
								</div>
								{#each referensi as refItem, idx (idx)}
									<div
										class="space-y-1.5 rounded-[10px] p-2.5"
										style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line);"
									>
										<input
											type="text"
											bind:value={refItem.judul}
											placeholder="Judul kitab / rujukan"
											class="min-h-[36px] w-full rounded-[8px] px-2.5 text-[12.5px] outline-none"
											style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-ink);"
										/>
										<div class="flex gap-1.5">
											<input
												type="url"
												bind:value={refItem.url}
												placeholder="https://... (opsional)"
												class="min-h-[36px] flex-1 rounded-[8px] px-2.5 text-[12px] outline-none"
												style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-ink);"
											/>
											<button
												type="button"
												onclick={() => hapusReferensi(idx)}
												class="min-h-[36px] rounded-[8px] px-2.5 text-[11.5px] font-bold text-rose-500"
												style="background-color: rgba(225, 29, 72, 0.12);"
											>
												Hapus
											</button>
										</div>
									</div>
								{/each}
							</div>

							<label class="block space-y-1">
								<span class="text-[12px] font-bold" style="color: var(--app-muted);">
									Ringkasan langkah (satu poin per baris, opsional)
								</span>
								<textarea
									rows="3"
									bind:value={ringkasTeks}
									placeholder="Poin 1&#10;Poin 2"
									class="w-full rounded-[10px] p-2.5 text-[12.5px] outline-none"
									style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
								></textarea>
							</label>
						</div>
					{/if}
				</div>

				<div class="pt-1">
					<button
						type="submit"
						disabled={sedangSimpan}
						class="min-h-[46px] w-full rounded-[12px] text-[14px] font-bold disabled:opacity-50"
						style="background-color: var(--app-accent); color: var(--app-accent-btn-ink);"
					>
						{sedangSimpan ? 'Menyimpan…' : artikelEdit ? 'Simpan Perubahan' : 'Simpan Artikel'}
					</button>
				</div>
			</div>
		</form>
	</div>
{/if}
