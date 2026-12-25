<script lang="ts">
	// Layar overlay tambah & edit album dokumentasi beserta unggah banyak foto ke Supabase Storage.
	import { untrack } from 'svelte';
	import type { AlbumDokumentasi, FotoAlbum } from '#lib/data/konten';
	import { situs } from '#lib/stores/situs.svelte';
	import { appGuru } from '#lib/stores/appGuru.svelte';
	import { tutupDenganKembali } from '#lib/stores/langkahKembali.svelte';
	import { unggahMediaQiraati } from '#lib/supabase/client';
	import { slugUnik } from '#lib/utils/artikel';
	import InputGambar from '#lib/components/admin/InputGambar.svelte';

	interface Props {
		terbuka: boolean;
		albumEdit: AlbumDokumentasi | null;
		onTutup: () => void;
		onSelesai: (pesan: string) => void;
	}

	let { terbuka, albumEdit, onTutup, onSelesai }: Props = $props();

	tutupDenganKembali(
		() => terbuka,
		() => onTutup()
	);

	const KATEGORI_LIST: AlbumDokumentasi['kategori'][] = [
		'Pembinaan',
		'Tashih',
		'Pelatihan',
		'Rapat'
	];

	let judul = $state('');
	let kategori = $state<AlbumDokumentasi['kategori']>('Pembinaan');
	let tanggalMulai = $state('');
	let tanggalAkhir = $state('');
	let tempat = $state('');
	let ringkasan = $state('');
	let sampulUrl = $state('');
	let daftarFoto = $state<FotoAlbum[]>([]);
	let sedangUnggahFoto = $state(false);
	let infoUnggahFoto = $state('');
	let galat = $state('');
	let sedangSimpan = $state(false);

	// Diisi ulang hanya saat lembar dibuka: muat ulang data di latar tidak boleh menimpa ketikan
	$effect(() => {
		if (terbuka) untrack(isiForm);
	});

	function isiForm() {
		galat = '';
		infoUnggahFoto = '';
		sedangSimpan = false;
		sedangUnggahFoto = false;
		if (albumEdit) {
			judul = albumEdit.judul;
			kategori = albumEdit.kategori;
			tanggalMulai = albumEdit.tanggalMulai || appGuru.hariIni;
			tanggalAkhir = albumEdit.tanggalAkhir || albumEdit.tanggalMulai || appGuru.hariIni;
			tempat = albumEdit.tempat || '';
			ringkasan = albumEdit.ringkasan || '';
			sampulUrl = albumEdit.sampulUrl || '';
			daftarFoto = structuredClone($state.snapshot(albumEdit.foto || []));
		} else {
			judul = '';
			kategori = 'Pembinaan';
			tanggalMulai = appGuru.hariIni;
			tanggalAkhir = appGuru.hariIni;
			tempat = '';
			ringkasan = '';
			sampulUrl = '';
			daftarFoto = [];
		}
	}

	function ubahMulai(tgl: string) {
		tanggalMulai = tgl;
		if (!tanggalAkhir || tanggalAkhir < tgl) tanggalAkhir = tgl;
	}

	async function unggahBanyakFoto(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const files = Array.from(input.files || []);
		input.value = '';
		if (!files.length) return;

		galat = '';
		infoUnggahFoto = '';
		sedangUnggahFoto = true;
		let berhasil = 0;
		const pesanGalat: string[] = [];

		try {
			for (const file of files) {
				const res = await unggahMediaQiraati(file, 'album');
				if (res.galat || !res.url) {
					pesanGalat.push(`${file.name}: ${res.galat || 'gagal diunggah'}`);
					continue;
				}
				const namaKet = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
				const itemBaru: FotoAlbum = {
					id: `ft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
					url: res.url,
					warnaContoh: 'tembaga',
					rasio: '16-10',
					keterangan: namaKet || judul.trim() || 'Dokumentasi kegiatan'
				};
				daftarFoto = [...daftarFoto, itemBaru];
				if (!sampulUrl) sampulUrl = res.url;
				berhasil += 1;
			}
			if (berhasil > 0) {
				infoUnggahFoto = `${berhasil} foto berhasil ditambahkan ke album.`;
			}
			if (pesanGalat.length > 0) {
				galat = pesanGalat.join(' · ');
			}
		} finally {
			sedangUnggahFoto = false;
		}
	}

	function hapusFoto(idFoto: string) {
		daftarFoto = daftarFoto.filter((f) => f.id !== idFoto);
	}

	function geserFoto(idx: number, arah: -1 | 1) {
		const target = idx + arah;
		if (target < 0 || target >= daftarFoto.length) return;
		const salinan = [...daftarFoto];
		const tmp = salinan[idx]!;
		salinan[idx] = salinan[target]!;
		salinan[target] = tmp;
		daftarFoto = salinan;
	}

	async function simpan(e?: SubmitEvent) {
		e?.preventDefault();
		galat = '';
		const judulBersih = judul.trim();
		if (!judulBersih) {
			galat = 'Judul album wajib diisi.';
			return;
		}
		const mulaiFinal = tanggalMulai || appGuru.hariIni;
		const akhirFinal = tanggalAkhir || mulaiFinal;
		if (akhirFinal < mulaiFinal) {
			galat = 'Tanggal selesai tidak boleh sebelum tanggal mulai.';
			return;
		}

		// Pertahankan slug asli saat edit agar upsert Supabase memperbarui baris yang sama
		const slugFinal = albumEdit
			? albumEdit.slug
			: slugUnik(
					judulBersih,
					situs.album.map((a) => a.slug),
					'album'
				);
		const fotoBersih = daftarFoto.map((f) => ({
			...f,
			keterangan: f.keterangan.trim() || judulBersih
		}));

		let sampulFinal = sampulUrl.trim();
		if (!sampulFinal) {
			const fotoPertama = fotoBersih.find((f) => Boolean(f.url));
			if (fotoPertama) sampulFinal = fotoPertama.url;
		}
		if (fotoBersih.length === 0 && sampulFinal) {
			fotoBersih.push({
				id: `ft-${Date.now()}`,
				url: sampulFinal,
				warnaContoh: 'tembaga',
				rasio: '16-10',
				lebar: true,
				keterangan: judulBersih
			});
		}

		const albumBaru: AlbumDokumentasi = {
			slug: slugFinal,
			judul: judulBersih,
			kategori,
			tanggalMulai: mulaiFinal,
			tanggalAkhir: akhirFinal,
			tempat: tempat.trim() || 'Sidoarjo',
			ringkasan: ringkasan.trim(),
			sampulUrl: sampulFinal,
			warnaSampul: albumEdit?.warnaSampul || 'tembaga',
			foto: fotoBersih
		};

		sedangSimpan = true;
		try {
			const res = await situs.simpanSatuAlbum(albumBaru);
			if (!res.ok && res.galat) {
				galat = res.galat;
				return;
			}
			const pesan = albumEdit
				? `Album diperbarui${res.tersinkron ? ' ke Supabase' : ''}.`
				: `Album disimpan${res.tersinkron ? ' ke Supabase' : ''}.`;
			onSelesai(pesan);
		} finally {
			sedangSimpan = false;
		}
	}
</script>

{#if terbuka}
	<div
		role="dialog"
		aria-modal="true"
		aria-label={albumEdit ? 'Edit album dokumentasi' : 'Tambah album dokumentasi'}
		tabindex="-1"
		class="fixed inset-0 z-[60] flex flex-col"
		style="background-color: var(--app-bg); color: var(--app-ink);"
	>
		<div aria-hidden="true" class="app-kanvas shrink-0" style="height: env(safe-area-inset-top, 0px);"></div>
		<header
			class="shrink-0"
			style="background-color: var(--app-surface); border-bottom: 1px solid var(--app-line);"
		>
			<div class="mx-auto flex h-[54px] max-w-[720px] items-center justify-between gap-2 px-3">
				<button
					type="button"
					onclick={onTutup}
					class="min-h-[40px] rounded-[10px] px-2.5 text-[13px] font-bold"
					style="color: var(--app-muted);"
				>
					Tutup
				</button>

				<h2 class="font-serif-judul m-0 truncate text-[16px] font-bold" style="color: var(--app-ink);">
					{albumEdit ? 'Edit Album' : 'Tambah Album'}
				</h2>

				<button
					type="button"
					disabled={sedangSimpan || sedangUnggahFoto}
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
				<label class="block space-y-1">
					<span class="text-[12px] font-bold" style="color: var(--app-muted);">Judul album</span>
					<input
						type="text"
						required
						bind:value={judul}
						placeholder="Contoh: MMQ Guru Qiraati Cabang Sidoarjo"
						class="min-h-[44px] w-full rounded-[12px] px-3.5 text-[14px] font-semibold outline-none"
						style="background-color: var(--app-surface); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
					/>
				</label>

				<div class="space-y-1.5">
					<span class="block text-[12px] font-bold" style="color: var(--app-muted);">Kategori</span>
					<div class="flex flex-wrap gap-1.5">
						{#each KATEGORI_LIST as kat (kat)}
							<button
								type="button"
								aria-pressed={kategori === kat}
								onclick={() => (kategori = kat)}
								class="min-h-[36px] rounded-full px-3.5 text-[12.5px] font-bold"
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

				<div class="grid grid-cols-2 gap-2.5">
					<label class="block space-y-1">
						<span class="text-[12px] font-bold" style="color: var(--app-muted);">Tanggal mulai</span>
						<input
							type="date"
							value={tanggalMulai}
							oninput={(e) => ubahMulai((e.currentTarget as HTMLInputElement).value)}
							class="angka min-h-[42px] w-full rounded-[11px] px-2.5 text-[13px] outline-none"
							style="background-color: var(--app-surface); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
						/>
					</label>
					<label class="block space-y-1">
						<span class="text-[12px] font-bold" style="color: var(--app-muted);">Tanggal selesai</span>
						<input
							type="date"
							min={tanggalMulai}
							bind:value={tanggalAkhir}
							class="angka min-h-[42px] w-full rounded-[11px] px-2.5 text-[13px] outline-none"
							style="background-color: var(--app-surface); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
						/>
					</label>
				</div>

				<label class="block space-y-1">
					<span class="text-[12px] font-bold" style="color: var(--app-muted);">Tempat</span>
					<input
						type="text"
						bind:value={tempat}
						placeholder="Lokasi kegiatan"
						class="min-h-[42px] w-full rounded-[11px] px-3 text-[13.5px] outline-none"
						style="background-color: var(--app-surface); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
					/>
				</label>

				<label class="block space-y-1">
					<span class="text-[12px] font-bold" style="color: var(--app-muted);">Keterangan ringkas</span>
					<textarea
						rows="2"
						bind:value={ringkasan}
						placeholder="Ringkasan kegiatan..."
						class="w-full rounded-[11px] p-3 text-[13.5px] outline-none"
						style="background-color: var(--app-surface); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
					></textarea>
				</label>

				<!-- Sampul Album -->
				<div class="text-[#1a2332]">
					<InputGambar
						label="Foto sampul album (opsional)"
						folder="album"
						value={sampulUrl}
						onchange={(v) => (sampulUrl = v)}
					/>
				</div>

				<!-- Foto-foto di dalam Album -->
				<section
					aria-label="Foto di dalam album"
					class="space-y-3 rounded-[16px] p-3.5"
					style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
				>
					<div class="flex flex-wrap items-center justify-between gap-2">
						<div>
							<strong class="block text-[13.5px]" style="color: var(--app-ink);">
								Foto Kegiatan (<span class="angka">{daftarFoto.length}</span>)
							</strong>
							<small class="block text-[11.5px]" style="color: var(--app-muted);">
								Bisa memilih banyak foto sekaligus
							</small>
						</div>
						<label
							class="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[12px] font-bold"
							style="background-color: var(--app-accent); color: var(--app-accent-btn-ink);"
						>
							<span>{sedangUnggahFoto ? 'Mengunggah…' : '+ Unggah Foto'}</span>
							<input
								type="file"
								multiple
								accept="image/png,image/jpeg,image/webp,image/gif"
								disabled={sedangUnggahFoto}
								onchange={unggahBanyakFoto}
								class="sr-only"
							/>
						</label>
					</div>

					{#if infoUnggahFoto}
						<p role="status" class="m-0 text-[12px] font-semibold" style="color: var(--app-jumat);">
							{infoUnggahFoto}
						</p>
					{/if}

					{#if daftarFoto.length === 0}
						<p
							class="m-0 rounded-[12px] p-3 text-center text-[12.5px]"
							style="background-color: var(--app-surface-alt); border: 1px dashed var(--app-line-strong); color: var(--app-muted);"
						>
							Belum ada foto di album ini.
						</p>
					{:else}
						<div class="space-y-2.5">
							{#each daftarFoto as f, idx (f.id)}
								<div
									class="space-y-2 rounded-[12px] p-2.5"
									style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line);"
								>
									<div class="flex items-start gap-2.5">
										<div
											class="flex h-[62px] w-[78px] shrink-0 items-center justify-center overflow-hidden rounded-[9px]"
											style="background-color: var(--app-surface); border: 1px solid var(--app-line);"
										>
											{#if f.url}
												<img src={f.url} alt="" class="h-full w-full object-cover" loading="lazy" />
											{:else}
												<span class="text-[10px]" style="color: var(--app-muted);">Kosong</span>
											{/if}
										</div>

										<div class="min-w-0 flex-1 space-y-1.5">
											<input
												type="text"
												bind:value={f.keterangan}
												placeholder="Keterangan foto"
												class="min-h-[36px] w-full rounded-[8px] px-2.5 text-[12.5px] outline-none"
												style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-ink);"
											/>
											<div class="flex flex-wrap items-center gap-1.5">
												{#if f.url}
													<button
														type="button"
														onclick={() => (sampulUrl = f.url)}
														class="min-h-[30px] rounded-[8px] px-2 text-[11px] font-bold"
														style="background-color: {sampulUrl === f.url
															? 'var(--app-accent-soft)'
															: 'var(--app-surface)'}; color: {sampulUrl === f.url
															? 'var(--app-accent-teks)'
															: 'var(--app-muted)'}; border: 1px solid var(--app-line);"
													>
														{sampulUrl === f.url ? 'Sampul Aktif' : 'Jadikan Sampul'}
													</button>
												{/if}
												{#if idx > 0}
													<button
														type="button"
														aria-label="Geser ke atas"
														onclick={() => geserFoto(idx, -1)}
														class="min-h-[30px] rounded-[8px] px-2 text-[11px] font-bold"
														style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-ink);"
													>
														&uarr;
													</button>
												{/if}
												{#if idx < daftarFoto.length - 1}
													<button
														type="button"
														aria-label="Geser ke bawah"
														onclick={() => geserFoto(idx, 1)}
														class="min-h-[30px] rounded-[8px] px-2 text-[11px] font-bold"
														style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-ink);"
													>
														&darr;
													</button>
												{/if}
												<button
													type="button"
													onclick={() => hapusFoto(f.id)}
													class="min-h-[30px] rounded-[8px] px-2.5 text-[11px] font-bold text-rose-500"
													style="background-color: rgba(225, 29, 72, 0.12);"
												>
													Hapus
												</button>
											</div>
										</div>
									</div>
								</div>
							{/each}
						</div>
					{/if}
				</section>

				<button
					type="submit"
					disabled={sedangSimpan || sedangUnggahFoto}
					class="min-h-[46px] w-full rounded-[12px] text-[14px] font-bold disabled:opacity-50"
					style="background-color: var(--app-accent); color: var(--app-accent-btn-ink);"
				>
					{sedangSimpan ? 'Menyimpan…' : albumEdit ? 'Simpan Perubahan' : 'Simpan Album'}
				</button>
			</div>
		</form>
	</div>
{/if}
