<script lang="ts">
	import { situs } from '#lib/stores/situs.svelte';
	import type { PengaturanWeb } from '#lib/data/pengaturan';
	import type { AgendaItem, AlbumDokumentasi, ArtikelItem } from '#lib/data/konten';
	import { HARI_REFERENSI } from '#lib/data/konten';
	import { hitungHijriah, hitungPasaran } from '#lib/utils/tanggal';
	import InputGambar from '#lib/components/admin/InputGambar.svelte';

	type MenuAdmin =
		| 'identitas'
		| 'hero'
		| 'profil'
		| 'bagian'
		| 'kalender'
		| 'artikel'
		| 'dokumentasi';

	let sudahMasuk = $state(false);
	let emailMasuk = $state('pengurus@qiraatisidoarjo.com');
	let sandiMasuk = $state('');
	let galatMasuk = $state('');

	let menuAktif = $state<MenuAdmin>('hero');
	let menuHpTerbuka = $state(false);
	let tampilRiwayat = $state(false);
	let pesanSimpan = $state('');

	// Salinan kerja form pengaturan agar tidak langsung menimpa sebelum tombol Simpan ditekan
	let form = $state<PengaturanWeb>(structuredClone($state.snapshot(situs.pengaturan)));
	let adaPerubahan = $state(false);

	// Form tambah/edit agenda
	let agendaBaru = $state<AgendaItem>({
		id: '',
		judul: '',
		mulai: '2026-12-27',
		akhir: '2026-12-27',
		jam: '08.00-12.00',
		tempat: '',
		peserta: '',
		catatan: '',
		jenis: 'kegiatan'
	});
	let galatAgenda = $state('');

	// Form tambah artikel ringkas
	let artikelBaru = $state({
		judul: '',
		kategori: 'Panduan' as ArtikelItem['kategori'],
		ringkasan: '',
		isiParagraf: '',
		status: 'terbit' as ArtikelItem['status']
	});

	// Form tambah album ringkas
	let albumBaru = $state({
		judul: '',
		kategori: 'Pembinaan' as AlbumDokumentasi['kategori'],
		tanggalMulai: '2026-12-20',
		tempat: '',
		ringkasan: '',
		sampulUrl: ''
	});

	const pratinjauHijri = $derived(hitungHijriah(HARI_REFERENSI, form.koreksi_hijriah));
	const pasaranRef = $derived(hitungPasaran(HARI_REFERENSI));

	$effect(() => {
		situs.muatDariPeramban();
		if (situs.sudahMuatLokal && !adaPerubahan) {
			form = structuredClone($state.snapshot(situs.pengaturan));
		}
	});

	function tandaiUbah() {
		adaPerubahan = true;
		pesanSimpan = '';
	}

	function prosesMasuk(e: SubmitEvent) {
		e.preventDefault();
		galatMasuk = '';
		if (!emailMasuk.trim()) {
			galatMasuk = 'Isi surel pengurus terlebih dahulu.';
			return;
		}
		if (sandiMasuk.trim() !== 'contoh') {
			galatMasuk = 'Sandi pratinjau lokal adalah "contoh".';
			return;
		}
		sudahMasuk = true;
		form = structuredClone($state.snapshot(situs.pengaturan));
		adaPerubahan = false;
	}

	function simpanSemua() {
		situs.simpanPengaturan(
			structuredClone($state.snapshot(form)),
			`Disimpan dari menu ${menuAktif}`
		);
		adaPerubahan = false;
		pesanSimpan = 'Semua perubahan pengaturan web berhasil disimpan dan langsung aktif di Web Publik.';
	}

	function pulihkanVersi(data: PengaturanWeb) {
		form = structuredClone($state.snapshot(data));
		adaPerubahan = true;
		tampilRiwayat = false;
		pesanSimpan = 'Versi cadangan dimuat ke form. Tekan "Simpan Semua Perubahan" untuk menerapkan.';
	}

	function simpanAgendaBaru(e: SubmitEvent) {
		e.preventDefault();
		galatAgenda = '';
		if (!agendaBaru.judul.trim()) {
			galatAgenda = 'Judul kegiatan wajib diisi.';
			return;
		}
		if (agendaBaru.akhir && agendaBaru.akhir < agendaBaru.mulai) {
			galatAgenda = 'Tanggal selesai tidak boleh sebelum tanggal mulai.';
			return;
		}
		const baru: AgendaItem = {
			...agendaBaru,
			id: `${agendaBaru.jenis === 'libur' ? 'l' : 'k'}-${Date.now()}`,
			akhir: agendaBaru.akhir || agendaBaru.mulai
		};
		situs.simpanAgenda([baru, ...$state.snapshot(situs.agenda)]);
		agendaBaru = {
			id: '',
			judul: '',
			mulai: '2026-12-27',
			akhir: '2026-12-27',
			jam: '08.00-12.00',
			tempat: '',
			peserta: '',
			catatan: '',
			jenis: 'kegiatan'
		};
		pesanSimpan = 'Jadwal kegiatan berhasil ditambahkan dan langsung tampil di Web Publik.';
	}

	function hapusAgenda(id: string) {
		situs.simpanAgenda($state.snapshot(situs.agenda).filter((a) => a.id !== id));
		pesanSimpan = 'Kegiatan dihapus dari daftar.';
	}

	function tambahArtikel(e: SubmitEvent) {
		e.preventDefault();
		if (!artikelBaru.judul.trim() || !artikelBaru.isiParagraf.trim()) return;
		const slug =
			artikelBaru.judul
				.toLowerCase()
				.replace(/[^a-z0-9]+/g, '-')
				.replace(/^-|-$/g, '') || `artikel-${Date.now()}`;
		const paragraf = artikelBaru.isiParagraf
			.split(/\n+/)
			.map((p) => p.trim())
			.filter(Boolean);
		const item: ArtikelItem = {
			slug,
			judul: artikelBaru.judul.trim(),
			kategori: artikelBaru.kategori,
			tanggal: HARI_REFERENSI,
			waktuBaca: `${Math.max(2, Math.ceil(paragraf.join(' ').split(/\s+/).length / 160))} menit baca`,
			ringkasan: artikelBaru.ringkasan.trim() || paragraf[0] || '',
			isi: paragraf,
			ringkasDaftar: [],
			status: artikelBaru.status
		};
		situs.simpanArtikel([item, ...$state.snapshot(situs.artikel)]);
		artikelBaru = { judul: '', kategori: 'Panduan', ringkasan: '', isiParagraf: '', status: 'terbit' };
		pesanSimpan = 'Artikel tersimpan.';
	}

	function toggleStatusArtikel(slug: string) {
		situs.simpanArtikel(
			$state.snapshot(situs.artikel).map((a) =>
				a.slug === slug ? { ...a, status: a.status === 'terbit' ? 'draf' : 'terbit' } : a
			)
		);
	}

	function hapusArtikel(slug: string) {
		situs.simpanArtikel($state.snapshot(situs.artikel).filter((a) => a.slug !== slug));
	}

	function tambahAlbum(e: SubmitEvent) {
		e.preventDefault();
		if (!albumBaru.judul.trim()) return;
		const slug =
			albumBaru.judul
				.toLowerCase()
				.replace(/[^a-z0-9]+/g, '-')
				.replace(/^-|-$/g, '') || `album-${Date.now()}`;
		const baru: AlbumDokumentasi = {
			slug,
			judul: albumBaru.judul.trim(),
			kategori: albumBaru.kategori,
			tanggalMulai: albumBaru.tanggalMulai,
			tanggalAkhir: albumBaru.tanggalMulai,
			tempat: albumBaru.tempat.trim() || 'Sidoarjo',
			ringkasan: albumBaru.ringkasan.trim(),
			sampulUrl: albumBaru.sampulUrl,
			warnaSampul: 'tembaga',
			foto: albumBaru.sampulUrl
				? [
						{
							id: `ft-${Date.now()}`,
							url: albumBaru.sampulUrl,
							warnaContoh: 'tembaga',
							rasio: '16-10',
							lebar: true,
							keterangan: albumBaru.judul.trim()
						}
					]
				: []
		};
		situs.simpanAlbum([baru, ...$state.snapshot(situs.album)]);
		albumBaru = { judul: '', kategori: 'Pembinaan', tanggalMulai: '2026-12-20', tempat: '', ringkasan: '', sampulUrl: '' };
		pesanSimpan = 'Album dokumentasi berhasil ditambahkan.';
	}

	function hapusAlbum(slug: string) {
		situs.simpanAlbum($state.snapshot(situs.album).filter((a) => a.slug !== slug));
	}

	const KELOMPOK_MENU: { judul: string; item: { id: MenuAdmin; label: string }[] }[] = [
		{
			judul: 'Pengaturan Isi Web',
			item: [
				{ id: 'hero', label: 'Hero, Foto & Pita Berjalan' },
				{ id: 'identitas', label: 'Identitas, Logo & Kontak' },
				{ id: 'profil', label: 'Profil, Pengurus & Sambutan' },
				{ id: 'bagian', label: 'Judul Seksi, Sakelar, FAQ & Aplikasi' }
			]
		},
		{
			judul: 'Konten Rutin Cabang',
			item: [
				{ id: 'kalender', label: 'Kalender & Koreksi Hijriah' },
				{ id: 'artikel', label: 'Artikel & Panduan' },
				{ id: 'dokumentasi', label: 'Dokumentasi Album' }
			]
		}
	];
</script>

<svelte:head>
	<title>Pengelolaan Situs - {situs.pengaturan.identitas.nama_situs}</title>
</svelte:head>

{#if !sudahMasuk}
	<div class="flex min-h-dvh items-center justify-center bg-[#f7f2ea] px-4 py-10">
		<div class="w-full max-w-md rounded-[24px] border border-[#e4dbc9] bg-white p-6 shadow-xl sm:p-8">
			<div class="flex items-center gap-3">
				<img src="/img/logo-sm.png" alt="Logo Qiraati" width="44" height="44" class="h-11 w-11 object-contain" />
				<div>
					<h1 class="font-serif-judul text-xl font-semibold text-[#1a2332]">Pengelolaan Situs Cabang</h1>
					<p class="text-xs text-[#4f5b6d]">Qiraati - Informasi Qiraati Cabang Sidoarjo</p>
				</div>
			</div>

			<div class="mt-4 rounded-xl border border-[#e4dbc9] bg-[#f7f2ea] p-3 text-xs text-[#4f5b6d]">
				Mode pratinjau lokal: ketik sandi <strong class="text-[#1a2332]">contoh</strong> (atau pakai tombol masuk cepat di bawah). Data disimpan sementara di perangkat ini, bukan data resmi cabang.
			</div>

			<form onsubmit={prosesMasuk} class="mt-5 space-y-4">
				<label class="block space-y-1.5">
					<span class="text-xs font-bold text-[#1a2332]">Surel pengurus</span>
					<input
						type="email"
						bind:value={emailMasuk}
						required
						class="min-h-[44px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3.5 text-sm text-[#1a2332]"
					/>
				</label>

				<label class="block space-y-1.5">
					<span class="text-xs font-bold text-[#1a2332]">Kata sandi</span>
					<input
						type="password"
						bind:value={sandiMasuk}
						placeholder="contoh"
						required
						class="min-h-[44px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3.5 text-sm text-[#1a2332]"
					/>
				</label>

				{#if galatMasuk}
					<p class="text-xs font-bold text-[#b42318]">{galatMasuk}</p>
				{/if}

				<div class="flex flex-col gap-2 pt-1">
					<button type="submit" class="btn btn-md btn-gelap btn-kotak w-full">Masuk Pengelolaan</button>
					<button
						type="button"
						onclick={() => {
							sudahMasuk = true;
							form = structuredClone($state.snapshot(situs.pengaturan));
						}}
						class="btn btn-md btn-garis btn-kotak w-full"
					>
						Buka Pratinjau Pengaturan Langsung
					</button>
					<a href="/" class="mt-1 text-center text-xs font-semibold text-[#7d4e21] underline">
						Kembali ke Web Publik
					</a>
				</div>
			</form>
		</div>
	</div>
{:else}
	<div class="min-h-dvh bg-[#f7f2ea] text-[#1a2332] lg:grid lg:grid-cols-[270px_1fr]">
		<!-- Sidebar kiri (Desktop) -->
		<aside class="hidden border-r border-[#e4dbc9] bg-[#141c28] text-[#f7f2ea] lg:flex lg:flex-col">
			<div class="flex items-center gap-3 border-b border-white/10 px-5 py-5">
				<img src="/img/logo-sm.png" alt="Logo Qiraati" width="38" height="38" class="h-9 w-9 object-contain" />
				<div class="min-w-0">
					<div class="font-serif-judul truncate text-sm font-bold text-white">Pengurus Cabang</div>
					<div class="truncate text-[11px] text-[#e5bc91]">qiraatisidoarjo.com</div>
				</div>
			</div>

			<nav aria-label="Menu pengelolaan" class="flex-1 space-y-6 overflow-y-auto px-3.5 py-5">
				{#each KELOMPOK_MENU as grup}
					<div>
						<div class="mb-2 px-2.5 text-[11px] font-bold tracking-wider text-[#e5bc91]/85 uppercase">
							{grup.judul}
						</div>
						<ul class="m-0 list-none space-y-1 p-0">
							{#each grup.item as item}
								<li>
									<button
										type="button"
										onclick={() => (menuAktif = item.id)}
										class="flex min-h-[42px] w-full items-center rounded-xl px-3 text-left text-[13px] font-semibold transition {menuAktif === item.id
											? 'bg-[#c58f5c] text-[#161008] font-bold'
											: 'text-[#cdd4df] hover:bg-white/10 hover:text-white'}"
									>
										{item.label}
									</button>
								</li>
							{/each}
						</ul>
					</div>
				{/each}
			</nav>

			<div class="space-y-2 border-t border-white/10 p-4">
				<a href="/" class="btn btn-sm btn-kaca btn-kotak w-full">Lihat Web Publik</a>
				<button type="button" onclick={() => (sudahMasuk = false)} class="btn btn-sm btn-kaca btn-kotak w-full">
					Keluar
				</button>
			</div>
		</aside>

		<!-- Area Kerja Utama -->
		<div class="flex min-w-0 flex-col">
			<!-- Header Sticky Admin -->
			<header class="sticky top-0 z-30 border-b border-[#e4dbc9] bg-white/95 px-4 py-3 backdrop-blur-sm sm:px-6">
				<div class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2.5">
					<div class="flex items-center gap-2.5">
						<button
							type="button"
							onclick={() => (menuHpTerbuka = !menuHpTerbuka)}
							class="btn btn-sm btn-garis btn-kotak lg:hidden"
						>
							Menu
						</button>
						<div>
							<div class="font-serif-judul text-base font-bold text-[#1a2332] sm:text-lg">
								Pengaturan Web Publik
							</div>
							<div class="text-[11px] text-[#4f5b6d]">
								{adaPerubahan ? 'Ada perubahan belum disimpan' : 'Semua tulisan web tersambung ke satu sumber'}
							</div>
						</div>
					</div>

					<div class="flex flex-wrap items-center gap-2">
						<a href="/" class="btn btn-sm btn-garis btn-kotak">Lihat Web</a>
						<button
							type="button"
							onclick={() => (tampilRiwayat = !tampilRiwayat)}
							class="btn btn-sm btn-garis btn-kotak"
						>
							Riwayat ({situs.riwayat.length})
						</button>
						<button type="button" onclick={simpanSemua} class="btn btn-sm btn-tembaga btn-kotak">
							Simpan Perubahan
						</button>
					</div>
				</div>

				{#if menuHpTerbuka}
					<div class="mt-3 space-y-3 border-t border-[#e4dbc9] pt-3 lg:hidden">
						{#each KELOMPOK_MENU as grup}
							<div>
								<div class="mb-1.5 text-[11px] font-bold text-[#7d4e21] uppercase">{grup.judul}</div>
								<div class="flex flex-wrap gap-1.5">
									{#each grup.item as item}
										<button
											type="button"
											onclick={() => {
												menuAktif = item.id;
												menuHpTerbuka = false;
											}}
											class="btn btn-sm btn-kotak !min-h-[36px] {menuAktif === item.id ? 'btn-gelap' : 'btn-garis'}"
										>
											{item.label}
										</button>
									{/each}
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</header>

			<div class="mx-auto w-full max-w-5xl flex-1 space-y-5 px-4 py-6 sm:px-6">
				{#if pesanSimpan}
					<div role="status" class="rounded-2xl border border-[#1d6b43]/30 bg-[#ecfdf5] px-4 py-3 text-xs font-bold text-[#1d6b43]">
						{pesanSimpan}
					</div>
				{/if}

				{#if tampilRiwayat}
					<div class="space-y-3 rounded-2xl border border-[#e4dbc9] bg-white p-5">
						<div class="flex flex-wrap items-center justify-between gap-2">
							<div>
								<h2 class="font-serif-judul text-base font-bold text-[#1a2332]">Riwayat Cadangan Pengaturan</h2>
								<p class="text-xs text-[#4f5b6d]">
									Setiap penyimpanan mencadangkan versi sebelumnya. Anda juga bisa mengembalikan ke bawaan awal.
								</p>
							</div>
							<button
								type="button"
								onclick={() => {
									situs.pulihkanPengaturanBawaan();
									form = structuredClone($state.snapshot(situs.pengaturan));
									adaPerubahan = false;
									tampilRiwayat = false;
									pesanSimpan = 'Pengaturan dikembalikan ke bawaan awal.';
								}}
								class="btn btn-sm btn-garis btn-kotak !text-[#b42318]"
							>
								Kembalikan Bawaan
							</button>
						</div>

						{#if situs.riwayat.length === 0}
							<p class="text-xs text-[#4f5b6d]">Belum ada riwayat cadangan tersimpan.</p>
						{:else}
							<div class="divide-y divide-[#e4dbc9]">
								{#each situs.riwayat as r (r.id)}
									<div class="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
										<div>
											<div class="font-bold text-[#1a2332]">{r.ringkasan}</div>
											<div class="text-[#4f5b6d]">{new Date(r.disimpan_pada).toLocaleString('id-ID')}</div>
										</div>
										<button
											type="button"
											onclick={() => pulihkanVersi(r.data)}
											class="btn btn-sm btn-garis btn-kotak !min-h-[34px]"
										>
											Pulihkan ke Form
										</button>
									</div>
								{/each}
							</div>
						{/if}
					</div>
				{/if}

				<!-- ============================================================
				     MENU 1: HERO, FOTO UTAMA (MUSHAF TERBUKA) & PITA BERJALAN
				     ============================================================ -->
				{#if menuAktif === 'hero'}
					<section class="space-y-5 rounded-3xl border border-[#e4dbc9] bg-white p-5 sm:p-6">
						<div>
							<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">Hero Beranda, Foto &amp; Gambar Mushaf Terbuka</h2>
							<p class="mt-0.5 text-xs text-[#4f5b6d]">
								Pasang foto latar hero dan gambar depan (mis. mushaf terbuka PNG transparan), serta ubah seluruh teks pembuka.
							</p>
						</div>

						<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
							<InputGambar
								label="Foto Latar Belakang Hero (opsional)"
								bantu="Tampil penuh di belakang hero dengan lapisan gelap lembut agar teks tetap terbaca jelas."
								value={form.hero.bg_hero_url}
								onchange={(v) => {
									form.hero.bg_hero_url = v;
									tandaiUbah();
								}}
							/>
							<InputGambar
								label="Gambar Depan Hero (Mushaf Terbuka / Foto Utama)"
								bantu="Tampil di sisi kanan hero di atas kartu kalender hari ini. Sangat cocok memakai PNG transparan."
								value={form.hero.foto_hero_url}
								onchange={(v) => {
									form.hero.foto_hero_url = v;
									tandaiUbah();
								}}
							/>
						</div>

						<label class="inline-flex items-center gap-2.5 text-xs font-semibold text-[#1a2332]">
							<input
								type="checkbox"
								bind:checked={form.hero.foto_hero_blender}
								onchange={tandaiUbah}
								class="h-4 w-4 accent-[#c58f5c]"
							/>
							<span>Leburkan bagian bawah gambar depan hero secara halus (cocok untuk gambar potongan / PNG)</span>
						</label>

						<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
							<label class="block space-y-1">
								<span class="text-xs font-bold">Label atas kecil</span>
								<input type="text" bind:value={form.hero.eyebrow} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Teks alternatif gambar hero</span>
								<input type="text" bind:value={form.hero.foto_hero_alt} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Judul baris pertama</span>
								<input type="text" bind:value={form.hero.judul} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Judul sorotan miring (warna tembaga)</span>
								<input type="text" bind:value={form.hero.judul_sorotan} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
						</div>

						<label class="block space-y-1">
							<span class="text-xs font-bold">Subjudul hero</span>
							<textarea rows="3" bind:value={form.hero.subjudul} oninput={tandaiUbah} class="w-full rounded-xl border border-[#b9ae9c] p-3 text-sm"></textarea>
						</label>

						<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
							<label class="block space-y-1">
								<span class="text-xs font-bold">Teks tombol utama</span>
								<input type="text" bind:value={form.hero.teks_tombol_utama} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Teks tombol kedua</span>
								<input type="text" bind:value={form.hero.teks_tombol_sekunder} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Judul kartu aplikasi di hero</span>
								<input type="text" bind:value={form.hero.kartu_aplikasi_judul} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Tombol kecil kartu aplikasi</span>
								<input type="text" bind:value={form.hero.kartu_aplikasi_tombol} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
						</div>

						<label class="block space-y-1">
							<span class="text-xs font-bold">Keterangan singkat kartu aplikasi</span>
							<input type="text" bind:value={form.hero.kartu_aplikasi_deskripsi} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
						</label>

						<!-- Pita Berjalan -->
						<div class="border-t border-[#e4dbc9] pt-4">
							<div class="mb-2 flex items-center justify-between">
								<span class="text-sm font-bold text-[#1a2332]">Teks Pita Berjalan (di bawah hero)</span>
								<button
									type="button"
									onclick={() => {
										form.pita_berjalan = [...form.pita_berjalan, 'Kegiatan Cabang Baru'];
										tandaiUbah();
									}}
									class="btn btn-sm btn-garis btn-kotak !min-h-[34px]"
								>
									+ Tambah baris
								</button>
							</div>
							<div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
								{#each form.pita_berjalan as _, i}
									<div class="flex gap-1.5">
										<input
											type="text"
											bind:value={form.pita_berjalan[i]}
											oninput={tandaiUbah}
											class="min-h-[40px] flex-1 rounded-xl border border-[#b9ae9c] px-3 text-xs"
										/>
										<button
											type="button"
											onclick={() => {
												form.pita_berjalan = form.pita_berjalan.filter((_, idx) => idx !== i);
												tandaiUbah();
											}}
											class="btn btn-sm btn-garis btn-kotak !min-h-[40px] !px-3 !text-[#b42318]"
										>
											Hapus
										</button>
									</div>
								{/each}
							</div>
						</div>
					</section>

				<!-- ============================================================
				     MENU 2: IDENTITAS, LOGO & KONTAK RESMI
				     ============================================================ -->
				{:else if menuAktif === 'identitas'}
					<section class="space-y-5 rounded-3xl border border-[#e4dbc9] bg-white p-5 sm:p-6">
						<div>
							<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">Identitas Situs, Logo &amp; Kontak Resmi</h2>
							<p class="mt-0.5 text-xs text-[#4f5b6d]">
								Seluruh identitas ini tampil di bilah atas, footer, dan halaman profil.
							</p>
						</div>

						<InputGambar
							label="Logo Cabang"
							bantu="Kosongkan untuk memakai logo Qiraati bawaan."
							value={form.identitas.logo_url}
							onchange={(v) => {
								form.identitas.logo_url = v;
								tandaiUbah();
							}}
						/>

						<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
							<label class="block space-y-1">
								<span class="text-xs font-bold">Nama resmi situs</span>
								<input type="text" bind:value={form.identitas.nama_situs} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Nama pendek di bilah atas</span>
								<input type="text" bind:value={form.identitas.nama_navbar} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Sub-teks bilah atas</span>
								<input type="text" bind:value={form.identitas.sub_navbar} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Teks tombol Buka Aplikasi</span>
								<input type="text" bind:value={form.identitas.label_buka_aplikasi} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1 sm:col-span-2">
								<span class="text-xs font-bold">Tagline singkat di footer</span>
								<input type="text" bind:value={form.identitas.tagline} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1 sm:col-span-2">
								<span class="text-xs font-bold">Alamat sekretariat</span>
								<textarea rows="2" bind:value={form.identitas.alamat} oninput={tandaiUbah} class="w-full rounded-xl border border-[#b9ae9c] p-3 text-sm"></textarea>
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Telepon</span>
								<input type="text" bind:value={form.identitas.telepon} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">WhatsApp (contoh: 628123456789)</span>
								<input type="text" bind:value={form.identitas.whatsapp} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Surel resmi</span>
								<input type="email" bind:value={form.identitas.email} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Jam layanan sekretariat</span>
								<input type="text" bind:value={form.identitas.jam_layanan} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Instagram (@akun atau URL)</span>
								<input type="text" bind:value={form.identitas.instagram} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">YouTube (@kanal atau URL)</span>
								<input type="text" bind:value={form.identitas.youtube} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Tautan Google Maps</span>
								<input type="url" bind:value={form.identitas.maps_link} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">URL Play Store (isi bila sudah terbit)</span>
								<input type="url" bind:value={form.identitas.url_playstore} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
						</div>
					</section>

				<!-- ============================================================
				     MENU 3: PROFIL, 4 LAYANAN, SUSUNAN PENGURUS & SAMBUTAN
				     ============================================================ -->
				{:else if menuAktif === 'profil'}
					<section class="space-y-6 rounded-3xl border border-[#e4dbc9] bg-white p-5 sm:p-6">
						<div>
							<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">Profil Cabang, Layanan &amp; Sambutan</h2>
							<p class="mt-0.5 text-xs text-[#4f5b6d]">
								Sunting teks pengenalan cabang, 4 kartu layanan, susunan pengurus, dan banner sambutan.
							</p>
						</div>

						<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
							<label class="block space-y-1">
								<span class="text-xs font-bold">Judul profil</span>
								<input type="text" bind:value={form.profil.judul} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Kata sorotan miring</span>
								<input type="text" bind:value={form.profil.judul_sorotan} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
						</div>

						<label class="block space-y-1">
							<span class="text-xs font-bold">Ringkasan profil (tampil di Beranda)</span>
							<textarea rows="3" bind:value={form.profil.ringkasan} oninput={tandaiUbah} class="w-full rounded-xl border border-[#b9ae9c] p-3 text-sm"></textarea>
						</label>

						<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
							<label class="block space-y-1">
								<span class="text-xs font-bold">Label kotak fokus</span>
								<input type="text" bind:value={form.profil.fokus_label} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Isi kotak fokus</span>
								<input type="text" bind:value={form.profil.fokus_isi} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
						</div>

						<!-- 4 Layanan -->
						<div class="space-y-3 border-t border-[#e4dbc9] pt-4">
							<div class="flex items-center justify-between">
								<h3 class="text-sm font-bold">Kartu Layanan Cabang</h3>
								<button
									type="button"
									onclick={() => {
										const no = String(form.profil.layanan.length + 1).padStart(2, '0');
										form.profil.layanan = [...form.profil.layanan, { nomor: no, judul: '', deskripsi: '' }];
										tandaiUbah();
									}}
									class="btn btn-sm btn-garis btn-kotak !min-h-[34px]"
								>
									+ Tambah kartu
								</button>
							</div>
							<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
								{#each form.profil.layanan as _, i}
									<div class="space-y-2 rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] p-3.5">
										<div class="flex gap-2">
											<input type="text" bind:value={form.profil.layanan[i]!.nomor} oninput={tandaiUbah} class="w-16 rounded-lg border border-[#b9ae9c] px-2 text-xs font-bold" />
											<input type="text" bind:value={form.profil.layanan[i]!.judul} placeholder="Judul layanan" oninput={tandaiUbah} class="min-h-[38px] flex-1 rounded-lg border border-[#b9ae9c] px-2.5 text-xs font-bold" />
										</div>
										<textarea rows="2" bind:value={form.profil.layanan[i]!.deskripsi} placeholder="Penjelasan singkat" oninput={tandaiUbah} class="w-full rounded-lg border border-[#b9ae9c] p-2.5 text-xs"></textarea>
									</div>
								{/each}
							</div>
						</div>

						<!-- Banner Sambutan -->
						<div class="space-y-4 border-t border-[#e4dbc9] pt-4">
							<h3 class="text-sm font-bold">Banner Sambutan Pengurus</h3>
							<InputGambar
								label="Foto Sambutan / Ketua Cabang (opsional)"
								bantu="Kosongkan untuk menampilkan lambang Qiraati."
								value={form.profil.sambutan_foto_url}
								onchange={(v) => {
									form.profil.sambutan_foto_url = v;
									tandaiUbah();
								}}
							/>
							<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
								<label class="block space-y-1">
									<span class="text-xs font-bold">Judul sambutan</span>
									<input type="text" bind:value={form.profil.sambutan_judul} oninput={tandaiUbah} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Kata sorotan miring</span>
									<input type="text" bind:value={form.profil.sambutan_sorotan} oninput={tandaiUbah} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Nama pengirim sambutan</span>
									<input type="text" bind:value={form.profil.sambutan_nama} oninput={tandaiUbah} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Jabatan</span>
									<input type="text" bind:value={form.profil.sambutan_jabatan} oninput={tandaiUbah} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
								</label>
							</div>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Isi pesan sambutan</span>
								<textarea rows="3" bind:value={form.profil.sambutan_isi} oninput={tandaiUbah} class="w-full rounded-xl border border-[#b9ae9c] p-3 text-sm"></textarea>
							</label>
						</div>

						<!-- Susunan Pengurus -->
						<div class="space-y-3 border-t border-[#e4dbc9] pt-4">
							<div class="flex items-center justify-between">
								<h3 class="text-sm font-bold">Susunan Pengurus (tampil di halaman Profil)</h3>
								<button
									type="button"
									onclick={() => {
										form.profil.pengurus = [...form.profil.pengurus, { jabatan: '', nama: '', tugas: '' }];
										tandaiUbah();
									}}
									class="btn btn-sm btn-garis btn-kotak !min-h-[34px]"
								>
									+ Tambah pengurus
								</button>
							</div>
							{#each form.profil.pengurus as _, i}
								<div class="grid grid-cols-1 gap-2 rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] p-3 sm:grid-cols-[1fr_1fr_1.4fr_auto]">
									<input type="text" bind:value={form.profil.pengurus[i]!.jabatan} placeholder="Jabatan" oninput={tandaiUbah} class="min-h-[38px] rounded-lg border border-[#b9ae9c] px-2.5 text-xs font-bold" />
									<input type="text" bind:value={form.profil.pengurus[i]!.nama} placeholder="Nama" oninput={tandaiUbah} class="min-h-[38px] rounded-lg border border-[#b9ae9c] px-2.5 text-xs" />
									<input type="text" bind:value={form.profil.pengurus[i]!.tugas} placeholder="Tugas ringkas" oninput={tandaiUbah} class="min-h-[38px] rounded-lg border border-[#b9ae9c] px-2.5 text-xs" />
									<button
										type="button"
										onclick={() => {
											form.profil.pengurus = form.profil.pengurus.filter((_, idx) => idx !== i);
											tandaiUbah();
										}}
										class="btn btn-sm btn-garis btn-kotak !min-h-[38px] !px-2.5 !text-xs !text-[#b42318]"
									>
										Hapus
									</button>
								</div>
							{/each}
						</div>
					</section>

				<!-- ============================================================
				     MENU 4: SAKELAR BAGIAN, JUDUL SEKSI, FAQ & INFO APLIKASI
				     ============================================================ -->
				{:else if menuAktif === 'bagian'}
					<section class="space-y-6 rounded-3xl border border-[#e4dbc9] bg-white p-5 sm:p-6">
						<div>
							<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">Sakelar Bagian, Judul Seksi, FAQ &amp; Info Aplikasi</h2>
							<p class="mt-0.5 text-xs text-[#4f5b6d]">
								Aktifkan atau sembunyikan bagian beranda sesuai kebutuhan cabang, serta sunting seluruh judul dan pertanyaan umum.
							</p>
						</div>

						<!-- Sakelar Bagian Aktif -->
						<div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
							{#each [
								['kartu_hari_ini', 'Kartu Hari Ini (Hero)'],
								['pita_berjalan', 'Pita Berjalan'],
								['profil', 'Profil & 4 Layanan'],
								['sambutan', 'Banner Sambutan'],
								['agenda_dokumentasi', 'Agenda & Dokumentasi'],
								['artikel', 'Artikel & Panduan'],
								['faq', 'Pertanyaan Umum (FAQ)'],
								['ajakan_aplikasi', 'Banner Pasang Aplikasi']
							] as [kunci, label]}
								<label class="flex items-center justify-between gap-2 rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] px-3.5 py-3 text-xs font-bold">
									<span>{label}</span>
									<input
										type="checkbox"
										bind:checked={form.bagian_aktif[kunci as keyof typeof form.bagian_aktif]}
										onchange={tandaiUbah}
										class="h-4 w-4 accent-[#c58f5c]"
									/>
								</label>
							{/each}
						</div>

						<!-- Judul Seksi -->
						<div class="grid grid-cols-1 gap-4 border-t border-[#e4dbc9] pt-4 sm:grid-cols-2">
							<label class="block space-y-1">
								<span class="text-xs font-bold">Judul seksi Agenda &amp; Dokumentasi</span>
								<input type="text" bind:value={form.teks_bagian.kabar_judul} oninput={tandaiUbah} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Sorotan miring Agenda &amp; Dokumentasi</span>
								<input type="text" bind:value={form.teks_bagian.kabar_sorotan} oninput={tandaiUbah} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Judul seksi Artikel</span>
								<input type="text" bind:value={form.teks_bagian.artikel_judul} oninput={tandaiUbah} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Sorotan miring Artikel</span>
								<input type="text" bind:value={form.teks_bagian.artikel_sorotan} oninput={tandaiUbah} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
						</div>

						<!-- Info Ajakan Aplikasi -->
						<div class="space-y-3 border-t border-[#e4dbc9] pt-4">
							<h3 class="text-sm font-bold">Teks Banner &amp; Jendela Pasang Aplikasi</h3>
							<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
								<label class="block space-y-1">
									<span class="text-xs font-bold">Judul banner aplikasi</span>
									<input type="text" bind:value={form.aplikasi.judul} oninput={tandaiUbah} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Sorotan miring banner aplikasi</span>
									<input type="text" bind:value={form.aplikasi.judul_sorotan} oninput={tandaiUbah} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
								</label>
							</div>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Penjelasan singkat di banner</span>
								<textarea rows="2" bind:value={form.aplikasi.deskripsi} oninput={tandaiUbah} class="w-full rounded-xl border border-[#b9ae9c] p-3 text-sm"></textarea>
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Catatan status Play Store</span>
								<input type="text" bind:value={form.aplikasi.status_playstore} oninput={tandaiUbah} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
						</div>

						<!-- Daftar FAQ -->
						<div class="space-y-3 border-t border-[#e4dbc9] pt-4">
							<div class="flex items-center justify-between">
								<h3 class="text-sm font-bold">Pertanyaan Umum (FAQ)</h3>
								<button
									type="button"
									onclick={() => {
										form.faq = [...form.faq, { tanya: '', jawab: '' }];
										tandaiUbah();
									}}
									class="btn btn-sm btn-garis btn-kotak !min-h-[34px]"
								>
									+ Tambah pertanyaan
								</button>
							</div>
							{#each form.faq as _, i}
								<div class="space-y-2 rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] p-3.5">
									<div class="flex gap-2">
										<input type="text" bind:value={form.faq[i]!.tanya} placeholder="Pertanyaan" oninput={tandaiUbah} class="min-h-[38px] flex-1 rounded-lg border border-[#b9ae9c] px-2.5 text-xs font-bold" />
										<button
											type="button"
											onclick={() => {
												form.faq = form.faq.filter((_, idx) => idx !== i);
												tandaiUbah();
											}}
											class="btn btn-sm btn-garis btn-kotak !min-h-[38px] !px-2.5 !text-xs !text-[#b42318]"
										>
											Hapus
										</button>
									</div>
									<textarea rows="2" bind:value={form.faq[i]!.jawab} placeholder="Jawaban singkat dan jelas" oninput={tandaiUbah} class="w-full rounded-lg border border-[#b9ae9c] p-2.5 text-xs"></textarea>
								</div>
							{/each}
						</div>
					</section>

				<!-- ============================================================
				     MENU 5: KALENDER & KOREKSI HIJRIAH
				     ============================================================ -->
				{:else if menuAktif === 'kalender'}
					<section class="space-y-5 rounded-3xl border border-[#e4dbc9] bg-white p-5 sm:p-6">
						<div class="flex flex-wrap items-start justify-between gap-3">
							<div>
								<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">Kalender Kegiatan &amp; Koreksi Hijriah</h2>
								<p class="mt-0.5 text-xs text-[#4f5b6d]">
									Kalender dipakai bersama oleh Web Publik dan Aplikasi Guru. Jadwal yang disimpan langsung tampil.
								</p>
							</div>
							<div class="rounded-2xl border border-[#e4dbc9] bg-[#f7f2ea] px-4 py-2.5 text-xs">
								<div class="font-bold text-[#7d4e21]">Koreksi Hijriah Cabang ({form.koreksi_hijriah > 0 ? `+${form.koreksi_hijriah}` : form.koreksi_hijriah} hari)</div>
								<div class="mt-1 flex items-center gap-1.5">
									{#each [-2, -1, 0, 1, 2] as n}
										<button
											type="button"
											onclick={() => {
												form.koreksi_hijriah = n;
												tandaiUbah();
											}}
											class="min-h-[32px] min-w-[36px] rounded-lg border text-xs font-bold {form.koreksi_hijriah === n
												? 'border-[#1a2332] bg-[#1a2332] text-white'
												: 'border-[#b9ae9c] bg-white text-[#1a2332]'}"
										>
											{n > 0 ? `+${n}` : n}
										</button>
									{/each}
								</div>
								<div class="angka mt-1 text-[#4f5b6d]">Pratinjau: {pratinjauHijri.teks}, {pasaranRef}</div>
							</div>
						</div>

						<form onsubmit={simpanAgendaBaru} class="grid grid-cols-1 gap-3 rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] p-4 sm:grid-cols-2">
							<label class="block space-y-1 sm:col-span-2">
								<span class="text-xs font-bold">Judul kegiatan</span>
								<input type="text" bind:value={agendaBaru.judul} required placeholder="Contoh: Pembinaan guru wilayah selatan" class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Tanggal mulai</span>
								<input type="date" bind:value={agendaBaru.mulai} required class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Tanggal selesai</span>
								<input type="date" bind:value={agendaBaru.akhir} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Jam</span>
								<input type="text" bind:value={agendaBaru.jam} placeholder="08.00-12.00" class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Jenis</span>
								<select bind:value={agendaBaru.jenis} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm">
									<option value="kegiatan">Kegiatan cabang</option>
									<option value="libur">Hari libur</option>
								</select>
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Tempat</span>
								<input type="text" bind:value={agendaBaru.tempat} placeholder="Aula cabang" class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Peserta</span>
								<input type="text" bind:value={agendaBaru.peserta} placeholder="Semua guru" class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm" />
							</label>
							{#if galatAgenda}
								<p class="text-xs font-bold text-[#b42318] sm:col-span-2">{galatAgenda}</p>
							{/if}
							<div class="sm:col-span-2">
								<button type="submit" class="btn btn-md btn-gelap btn-kotak">Simpan kegiatan</button>
							</div>
						</form>

						<div class="divide-y divide-[#e4dbc9]">
							{#each situs.agenda as a (a.id)}
								<div class="flex flex-wrap items-center justify-between gap-2 py-3 text-xs sm:text-sm">
									<div>
										<span class="font-bold {a.jenis === 'libur' ? 'text-[#b42318]' : 'text-[#1a2332]'}">{a.judul}</span>
										<span class="angka ml-2 text-[#4f5b6d]">{a.mulai}{a.akhir && a.akhir !== a.mulai ? ` sampai ${a.akhir}` : ''}</span>
									</div>
									<button type="button" onclick={() => hapusAgenda(a.id)} class="btn btn-sm btn-garis btn-kotak !min-h-[34px] !text-xs !text-[#b42318]">
										Hapus
									</button>
								</div>
							{/each}
						</div>
					</section>

				<!-- ============================================================
				     MENU 6: ARTIKEL & PANDUAN
				     ============================================================ -->
				{:else if menuAktif === 'artikel'}
					<section class="space-y-5 rounded-3xl border border-[#e4dbc9] bg-white p-5 sm:p-6">
						<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">Artikel &amp; Panduan</h2>
						<form onsubmit={tambahArtikel} class="space-y-3 rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] p-4">
							<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
								<label class="block space-y-1 sm:col-span-2">
									<span class="text-xs font-bold">Judul artikel</span>
									<input type="text" bind:value={artikelBaru.judul} required class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Kategori</span>
									<select bind:value={artikelBaru.kategori} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm">
										<option value="Panduan">Panduan</option>
										<option value="Pelatihan">Pelatihan</option>
										<option value="Pengumuman">Pengumuman</option>
									</select>
								</label>
							</div>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Ringkasan singkat</span>
								<input type="text" bind:value={artikelBaru.ringkasan} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Isi artikel (pisahkan paragraf dengan baris kosong)</span>
								<textarea rows="4" bind:value={artikelBaru.isiParagraf} required class="w-full rounded-xl border border-[#b9ae9c] bg-white p-3 text-sm"></textarea>
							</label>
							<button type="submit" class="btn btn-md btn-gelap btn-kotak">Terbitkan artikel</button>
						</form>

						<div class="divide-y divide-[#e4dbc9]">
							{#each situs.artikel as art (art.slug)}
								<div class="flex flex-wrap items-center justify-between gap-2 py-3 text-xs sm:text-sm">
									<div>
										<span class="font-bold text-[#1a2332]">{art.judul}</span>
										<span class="ml-2 rounded-full bg-[#f7f2ea] px-2.5 py-0.5 text-[11px] font-bold text-[#7d4e21]">{art.status}</span>
									</div>
									<div class="flex gap-1.5">
										<button type="button" onclick={() => toggleStatusArtikel(art.slug)} class="btn btn-sm btn-garis btn-kotak !min-h-[34px] !text-xs">
											{art.status === 'terbit' ? 'Jadikan draf' : 'Terbitkan'}
										</button>
										<button type="button" onclick={() => hapusArtikel(art.slug)} class="btn btn-sm btn-garis btn-kotak !min-h-[34px] !text-xs !text-[#b42318]">
											Hapus
										</button>
									</div>
								</div>
							{/each}
						</div>
					</section>

				<!-- ============================================================
				     MENU 7: DOKUMENTASI ALBUM
				     ============================================================ -->
				{:else if menuAktif === 'dokumentasi'}
					<section class="space-y-5 rounded-3xl border border-[#e4dbc9] bg-white p-5 sm:p-6">
						<div>
							<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">Dokumentasi Album Kegiatan</h2>
							<p class="mt-0.5 text-xs text-[#4f5b6d]">
								Pastikan telah memperoleh izin sebelum mengunggah foto yang menampilkan wajah anak/santri.
							</p>
						</div>

						<form onsubmit={tambahAlbum} class="space-y-3 rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] p-4">
							<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
								<label class="block space-y-1">
									<span class="text-xs font-bold">Judul album</span>
									<input type="text" bind:value={albumBaru.judul} required class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Kategori</span>
									<select bind:value={albumBaru.kategori} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm">
										<option value="Pembinaan">Pembinaan</option>
										<option value="Tashih">Tashih</option>
										<option value="Pelatihan">Pelatihan</option>
										<option value="Rapat">Rapat</option>
									</select>
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Tanggal kegiatan</span>
									<input type="date" bind:value={albumBaru.tanggalMulai} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Tempat</span>
									<input type="text" bind:value={albumBaru.tempat} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm" />
								</label>
							</div>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Keterangan ringkas</span>
								<textarea rows="2" bind:value={albumBaru.ringkasan} class="w-full rounded-xl border border-[#b9ae9c] bg-white p-3 text-sm"></textarea>
							</label>
							<InputGambar
								label="Foto sampul album (opsional)"
								value={albumBaru.sampulUrl}
								onchange={(v) => (albumBaru.sampulUrl = v)}
							/>
							<button type="submit" class="btn btn-md btn-gelap btn-kotak">Simpan album</button>
						</form>

						<div class="divide-y divide-[#e4dbc9]">
							{#each situs.album as alb (alb.slug)}
								<div class="flex flex-wrap items-center justify-between gap-2 py-3 text-xs sm:text-sm">
									<div>
										<span class="font-bold text-[#1a2332]">{alb.judul}</span>
										<span class="ml-2 text-[#4f5b6d]">({alb.kategori}, {alb.foto.length} foto)</span>
									</div>
									<button type="button" onclick={() => hapusAlbum(alb.slug)} class="btn btn-sm btn-garis btn-kotak !min-h-[34px] !text-xs !text-[#b42318]">
										Hapus
									</button>
								</div>
							{/each}
						</div>
					</section>
				{/if}
			</div>
		</div>
	</div>
{/if}
