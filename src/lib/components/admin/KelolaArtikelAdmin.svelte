<script lang="ts">
	// Pengelolaan Artikel & Panduan bergaya almanshur.id (Tiptap, slug otomatis, info penulis,
	// sampul, Sumber & Referensi, Pratinjau Draf, auto-simpan draf lokal, serta cari/saring/paginasi).
	import { onMount } from 'svelte';
	import { browser } from '$app/env';
	import { situs } from '#lib/stores/situs.svelte';
	import { HARI_REFERENSI, type ArtikelItem, type ReferensiArtikel } from '#lib/data/konten';
	import {
		artikelKeHtml,
		buatSlug,
		ekstrakRingkasanTeks,
		estimasiBacaMenit,
		kunciDrafArtikel,
		normalisasiReferensi,
		sanitizeHtml
	} from '#lib/utils/artikel';
	import InputGambar from './InputGambar.svelte';
	import EditorArtikelTiptap from './EditorArtikelTiptap.svelte';

	interface Props {
		onPesan: (teks: string) => void;
	}

	let { onPesan }: Props = $props();

	const SARAN_KATEGORI = ['Kajian', 'Panduan', 'Pelatihan', 'Pengumuman', 'Literasi'];
	const SARAN_KET_PENULIS = [
		'Amanah Tashih',
		'Amanah Buku',
		'Amanah Metodologi',
		'Amanah Sekretaris',
		'Guru Bersyahadah Qiraati',
		'Koordinator Kecamatan',
		'Tim Literasi Cabang'
	];
	const PER_HALAMAN = 15;

	interface DrafLokal {
		id: string;
		judul: string;
		slug: string;
		kategori: string;
		penulis: string;
		penulisKeterangan: string;
		penulisFotoUrl: string;
		ringkasan: string;
		gambarUrl: string;
		isiHtml: string;
		referensi: ReferensiArtikel[];
		status: 'draf' | 'terbit';
		tanggal: string;
		unggulan: boolean;
		disimpanPada: string;
	}

	let modeForm = $state(false);
	let tampilPratinjau = $state(false);
	let galat = $state('');
	let slugManual = $state(false);
	let slugAsli = $state('');
	let statusAsli = $state<'draf' | 'terbit'>('draf');
	let konfirmasiHapus = $state<ArtikelItem | null>(null);

	let cariDaftar = $state('');
	let filterStatus = $state<'semua' | 'terbit' | 'draf'>('semua');
	let filterKategori = $state('semua');
	let halamanDaftar = $state(1);

	let adaDrafBaruTersimpan = $state(false);
	let drafTersedia = $state<DrafLokal | null>(null);
	let waktuSimpanLokal = $state('');
	let snapshotAwal = $state('');
	let timerAutoDraf: ReturnType<typeof setTimeout> | null = null;

	let form = $state({
		id: '',
		judul: '',
		slug: '',
		kategori: 'Kajian',
		penulis: 'Amanah Cabang Qiraati Sidoarjo',
		penulisKeterangan: '',
		penulisFotoUrl: '',
		ringkasan: '',
		gambarUrl: '',
		isiHtml: '',
		referensi: [] as ReferensiArtikel[],
		status: 'terbit' as 'draf' | 'terbit',
		tanggal: HARI_REFERENSI,
		unggulan: false,
		ringkasDaftar: [] as string[],
		tautanTerkait: undefined as { teks: string; href: string } | undefined
	});

	const adaPerubahan = $derived(
		modeForm && snapshotAwal !== '' && JSON.stringify(form) !== snapshotAwal
	);
	const peringatanUbahSlugTerbit = $derived(
		Boolean(form.id && statusAsli === 'terbit' && slugAsli && form.slug.trim() !== slugAsli)
	);
	const pratinjauIsiAman = $derived(sanitizeHtml(form.isiHtml));
	const pratinjauReferensi = $derived(normalisasiReferensi(form.referensi));

	const kategoriTersedia = $derived(
		Array.from(new Set(situs.artikel.map((a) => (a.kategori || '').trim()).filter(Boolean)))
	);

	const daftarTersaring = $derived.by(() => {
		const q = cariDaftar.trim().toLowerCase();
		return situs.artikel.filter((item) => {
			if (filterStatus !== 'semua' && item.status !== filterStatus) return false;
			if (filterKategori !== 'semua' && item.kategori !== filterKategori) return false;
			if (!q) return true;
			return (
				item.judul.toLowerCase().includes(q) ||
				item.slug.toLowerCase().includes(q) ||
				(item.penulis || '').toLowerCase().includes(q) ||
				(item.penulisKeterangan || '').toLowerCase().includes(q)
			);
		});
	});

	const totalHalaman = $derived(Math.max(1, Math.ceil(daftarTersaring.length / PER_HALAMAN)));
	const daftarHalaman = $derived.by(() => {
		const hal = Math.min(halamanDaftar, totalHalaman);
		const awal = (hal - 1) * PER_HALAMAN;
		return daftarTersaring.slice(awal, awal + PER_HALAMAN);
	});

	function formatWaktuDraf(iso: string): string {
		try {
			const d = new Date(iso);
			if (Number.isNaN(d.getTime())) return '';
			return new Intl.DateTimeFormat('id-ID', {
				day: '2-digit',
				month: 'short',
				hour: '2-digit',
				minute: '2-digit',
				timeZone: 'Asia/Jakarta'
			}).format(d);
		} catch {
			return '';
		}
	}

	function bacaDrafLokal(id?: string): DrafLokal | null {
		if (!browser) return null;
		try {
			const mentah = localStorage.getItem(kunciDrafArtikel(id));
			if (!mentah) return null;
			const parsed = JSON.parse(mentah) as DrafLokal;
			if (!parsed || typeof parsed !== 'object') return null;
			return parsed;
		} catch {
			return null;
		}
	}

	function hapusDrafLokal(id?: string) {
		if (!browser) return;
		try {
			localStorage.removeItem(kunciDrafArtikel(id));
		} catch {
			// Abaikan bila penyimpanan lokal dibatasi
		}
		cekDrafBaru();
	}

	function cekDrafBaru() {
		adaDrafBaruTersimpan = Boolean(bacaDrafLokal(''));
	}

	onMount(() => {
		cekDrafBaru();
	});

	$effect(() => {
		void cariDaftar;
		void filterStatus;
		void filterKategori;
		halamanDaftar = 1;
	});

	$effect(() => {
		const isiJson = JSON.stringify(form);
		if (!browser || !modeForm || !snapshotAwal || isiJson === snapshotAwal) return;
		if (timerAutoDraf) clearTimeout(timerAutoDraf);
		timerAutoDraf = setTimeout(() => {
			try {
				const nowIso = new Date().toISOString();
				const payload: DrafLokal = {
					id: form.id,
					judul: form.judul,
					slug: form.slug,
					kategori: form.kategori,
					penulis: form.penulis,
					penulisKeterangan: form.penulisKeterangan,
					penulisFotoUrl: form.penulisFotoUrl,
					ringkasan: form.ringkasan,
					gambarUrl: form.gambarUrl,
					isiHtml: form.isiHtml,
					referensi: $state.snapshot(form.referensi),
					status: form.status,
					tanggal: form.tanggal,
					unggulan: form.unggulan,
					disimpanPada: nowIso
				};
				localStorage.setItem(kunciDrafArtikel(form.id), JSON.stringify(payload));
				waktuSimpanLokal = formatWaktuDraf(nowIso);
				cekDrafBaru();
			} catch {
				// Abaikan bila kuota penyimpanan penuh
			}
		}, 600);
		return () => {
			if (timerAutoDraf) clearTimeout(timerAutoDraf);
		};
	});

	function bukaBaru(pulihkanOtomatis = false) {
		galat = '';
		slugManual = false;
		slugAsli = '';
		statusAsli = 'draf';
		waktuSimpanLokal = '';
		form = {
			id: '',
			judul: '',
			slug: '',
			kategori: 'Kajian',
			penulis: 'Amanah Cabang Qiraati Sidoarjo',
			penulisKeterangan: '',
			penulisFotoUrl: '',
			ringkasan: '',
			gambarUrl: '',
			isiHtml: '',
			referensi: [],
			status: 'terbit',
			tanggal: HARI_REFERENSI,
			unggulan: false,
			ringkasDaftar: [],
			tautanTerkait: undefined
		};
		const draf = bacaDrafLokal('');
		if (pulihkanOtomatis && draf) {
			terapkanDraf(draf);
			drafTersedia = null;
		} else {
			drafTersedia = draf;
		}
		snapshotAwal = JSON.stringify(form);
		modeForm = true;
	}

	function suntingArtikel(art: ArtikelItem) {
		galat = '';
		const idItem = art.id || art.slug;
		slugManual = true;
		slugAsli = art.slug;
		statusAsli = art.status;
		waktuSimpanLokal = '';
		form = {
			id: idItem,
			judul: art.judul,
			slug: art.slug,
			kategori: art.kategori || 'Kajian',
			penulis: art.penulis || 'Amanah Cabang Qiraati Sidoarjo',
			penulisKeterangan: art.penulisKeterangan || '',
			penulisFotoUrl: art.penulisFotoUrl || '',
			ringkasan: art.ringkasan || '',
			gambarUrl: art.gambarUrl || '',
			isiHtml: artikelKeHtml(art),
			referensi: normalisasiReferensi(art.referensi),
			status: art.status,
			tanggal: art.tanggal || HARI_REFERENSI,
			unggulan: Boolean(art.unggulan),
			ringkasDaftar: [...(art.ringkasDaftar || [])],
			tautanTerkait: art.tautanTerkait ? { ...art.tautanTerkait } : undefined
		};
		drafTersedia = bacaDrafLokal(idItem);
		snapshotAwal = JSON.stringify(form);
		modeForm = true;
	}

	function terapkanDraf(d: DrafLokal) {
		form = {
			...form,
			judul: d.judul || '',
			slug: d.slug || '',
			kategori: d.kategori || 'Kajian',
			penulis: d.penulis || 'Amanah Cabang Qiraati Sidoarjo',
			penulisKeterangan: d.penulisKeterangan || '',
			penulisFotoUrl: d.penulisFotoUrl || '',
			ringkasan: d.ringkasan || '',
			gambarUrl: d.gambarUrl || '',
			isiHtml: d.isiHtml || '',
			referensi: normalisasiReferensi(d.referensi),
			status: d.status === 'draf' ? 'draf' : 'terbit',
			tanggal: d.tanggal || HARI_REFERENSI,
			unggulan: Boolean(d.unggulan)
		};
		if (d.slug) slugManual = true;
		drafTersedia = null;
	}

	function tutupForm() {
		modeForm = false;
		tampilPratinjau = false;
		galat = '';
		cekDrafBaru();
	}

	function otomatisSlug() {
		if (slugManual) return;
		form.slug = buatSlug(form.judul);
	}

	function tambahReferensi() {
		form.referensi = [...form.referensi, { judul: '', url: '' }];
	}

	async function simpanArtikel(e: SubmitEvent) {
		e.preventDefault();
		galat = '';
		const judulBersih = form.judul.trim();
		if (!judulBersih) {
			galat = 'Judul artikel wajib diisi.';
			return;
		}
		const slugBersih = buatSlug(form.slug.trim() || judulBersih);
		if (!slugBersih) {
			galat = 'Slug URL tidak sah. Gunakan huruf atau angka.';
			return;
		}
		const isiAman = sanitizeHtml(form.isiHtml);
		if (!isiAman) {
			galat = 'Isi artikel masih kosong. Tuliskan minimal satu paragraf.';
			return;
		}

		const daftarLama = $state.snapshot(situs.artikel);
		const bentrok = daftarLama.find(
			(a) => a.slug === slugBersih && (a.id || a.slug) !== form.id && a.slug !== slugAsli
		);
		if (bentrok) {
			galat = `Slug "/artikel/${slugBersih}" sudah dipakai artikel lain. Gunakan slug berbeda.`;
			return;
		}

		const menit = estimasiBacaMenit(isiAman);
		const ringkasanAkhir = form.ringkasan.trim() || ekstrakRingkasanTeks(isiAman);
		const idAkhir = form.id || `art-${Date.now().toString(36)}`;
		const referensiBersih = normalisasiReferensi(form.referensi);

		const itemBaru: ArtikelItem = {
			id: idAkhir,
			slug: slugBersih,
			judul: judulBersih,
			kategori: form.kategori.trim() || 'Kajian',
			tanggal: form.tanggal || HARI_REFERENSI,
			waktuBaca: `${menit} menit baca`,
			ringkasan: ringkasanAkhir,
			isi: [ringkasanAkhir],
			isiHtml: isiAman,
			penulis: form.penulis.trim() || 'Amanah Cabang Qiraati Sidoarjo',
			penulisKeterangan: form.penulisKeterangan.trim() || undefined,
			penulisFotoUrl: form.penulisFotoUrl.trim() || undefined,
			gambarUrl: form.gambarUrl.trim() || undefined,
			unggulan: form.unggulan,
			referensi: referensiBersih,
			ringkasDaftar: [...$state.snapshot(form.ringkasDaftar)],
			tautanTerkait: form.tautanTerkait ? { ...$state.snapshot(form.tautanTerkait) } : undefined,
			status: form.status
		};

		const hasil = await situs.simpanSatuArtikel(itemBaru, slugAsli);
		hapusDrafLokal(form.id);
		if (!hasil.ok && hasil.galat) {
			onPesan(
				`Artikel "${judulBersih}" tersimpan sementara di perangkat ini, namun belum tersinkron ke Supabase: ${hasil.galat}`
			);
		} else {
			onPesan(
				form.status === 'terbit'
					? `Artikel "${judulBersih}" berhasil disimpan${hasil.tersinkron ? ' ke Supabase' : ''} dan langsung terbit.`
					: `Draf artikel "${judulBersih}" berhasil disimpan${hasil.tersinkron ? ' ke Supabase' : ''}.`
			);
		}
		tutupForm();
	}

	async function jalankanHapus() {
		if (!konfirmasiHapus) return;
		const target = konfirmasiHapus;
		konfirmasiHapus = null;
		const hasil = await situs.hapusSatuArtikel({ id: target.id, slug: target.slug });
		hapusDrafLokal(target.id || target.slug);
		if (!hasil.ok && hasil.galat) {
			onPesan(`Artikel "${target.judul}" dihapus lokal, namun gagal di Supabase: ${hasil.galat}`);
		} else {
			onPesan(`Artikel "${target.judul}" telah dihapus${hasil.tersinkron ? ' dari Supabase' : ''}.`);
		}
	}

	function resetFilter() {
		cariDaftar = '';
		filterStatus = 'semua';
		filterKategori = 'semua';
		halamanDaftar = 1;
	}
</script>

<div class="space-y-5">
	<!-- Header -->
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div>
			<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">Portal Artikel &amp; Kajian</h2>
			<p class="mt-0.5 text-xs text-[#4f5b6d]">
				Artikel berstatus <strong>Terbit</strong> langsung tayang di <code>/artikel</code> lengkap dengan format baca kaya, teks Arab RTL, dan daftar referensi.
			</p>
		</div>
		{#if !modeForm}
			<button type="button" onclick={() => bukaBaru(false)} class="btn btn-sm btn-gelap btn-kotak">
				+ Tulis Artikel Baru
			</button>
		{/if}
	</div>

	{#if galat}
		<div class="rounded-2xl border border-[#b42318]/25 bg-[#fef2f2] px-4 py-3 text-xs font-semibold text-[#b42318]">
			{galat}
		</div>
	{/if}

	<!-- Banner pemulihan draf otomatis di halaman daftar -->
	{#if !modeForm && adaDrafBaruTersimpan}
		<div class="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#c58f5c]/40 bg-[#f7f2ea] px-4 py-3 text-xs text-[#1a2332]">
			<span class="font-bold">Ada draf artikel baru yang tersimpan otomatis di peramban ini.</span>
			<div class="flex items-center gap-2">
				<button type="button" onclick={() => bukaBaru(true)} class="btn btn-sm btn-gelap btn-kotak !min-h-[34px] !text-xs">
					Lanjutkan Menulis
				</button>
				<button type="button" onclick={() => hapusDrafLokal('')} class="btn btn-sm btn-garis btn-kotak !min-h-[34px] !text-xs">
					Buang Draf
				</button>
			</div>
		</div>
	{/if}

	{#if modeForm}
		<!-- Form Editor Artikel -->
		<form onsubmit={simpanArtikel} class="space-y-5 rounded-3xl border border-[#e4dbc9] bg-white p-5 sm:p-6">
			{#if drafTersedia}
				<div class="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#c58f5c]/40 bg-[#f7f2ea] px-4 py-3 text-xs text-[#1a2332]">
					<div>
						<span class="font-bold">Ditemukan draf lokal tersimpan otomatis</span>
						{#if drafTersedia.disimpanPada}
							<span class="text-[#4f5b6d]"> ({formatWaktuDraf(drafTersedia.disimpanPada)})</span>
						{/if}
					</div>
					<div class="flex items-center gap-2">
						<button
							type="button"
							onclick={() => drafTersedia && terapkanDraf(drafTersedia)}
							class="btn btn-sm btn-gelap btn-kotak !min-h-[34px] !text-xs"
						>
							Pulihkan Draf
						</button>
						<button
							type="button"
							onclick={() => {
								hapusDrafLokal(form.id);
								drafTersedia = null;
							}}
							class="btn btn-sm btn-garis btn-kotak !min-h-[34px] !text-xs"
						>
							Buang Draf
						</button>
					</div>
				</div>
			{/if}

			<div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#e4dbc9] pb-4">
				<div class="flex flex-wrap items-center gap-2.5">
					<h3 class="font-serif-judul text-base font-bold text-[#1a2332]">
						{form.id ? 'Sunting Artikel' : 'Tulis Artikel Baru'}
					</h3>
					{#if waktuSimpanLokal}
						<span class="text-[11px] font-semibold text-[#7d4e21]">
							· Draf tersimpan lokal ({waktuSimpanLokal})
						</span>
					{:else if adaPerubahan}
						<span class="text-[11px] font-semibold text-[#4f5b6d]">· Perubahan belum disimpan</span>
					{/if}
				</div>
				<button type="button" onclick={tutupForm} class="cursor-pointer text-xs font-bold text-[#4f5b6d] hover:text-[#1a2332]">
					← Kembali ke daftar
				</button>
			</div>

			<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
				<label class="block space-y-1 md:col-span-2">
					<span class="text-xs font-bold text-[#1a2332]">Judul Artikel *</span>
					<input
						type="text"
						bind:value={form.judul}
						required
						placeholder="Contoh: Ruh Pembiasaan Membaca Al-Qur'an Sejak Usia Dini"
						oninput={otomatisSlug}
						class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3.5 text-sm font-semibold text-[#1a2332]"
					/>
				</label>

				<div class="space-y-1">
					<label for="inpSlugArtikel" class="block text-xs font-bold text-[#1a2332]">Slug URL *</label>
					<div class="flex items-center overflow-hidden rounded-xl border border-[#b9ae9c] bg-[#f7f2ea]">
						<span class="px-3 text-xs font-semibold text-[#4f5b6d]">/artikel/</span>
						<input
							id="inpSlugArtikel"
							type="text"
							bind:value={form.slug}
							required
							oninput={() => (slugManual = true)}
							class="min-h-[42px] w-full bg-white px-2.5 font-mono text-xs text-[#1a2332] focus:outline-none"
						/>
					</div>
					{#if peringatanUbahSlugTerbit}
						<p class="rounded-lg border border-[#c58f5c]/45 bg-[#f7f2ea] px-2.5 py-1.5 text-[11px] font-semibold text-[#7d4e21]">
							Perhatian: mengubah slug artikel yang sudah terbit akan memutus tautan yang sebelumnya dibagikan.
						</p>
					{/if}
				</div>

				<label class="block space-y-1">
					<span class="text-xs font-bold text-[#1a2332]">Kategori</span>
					<input
						type="text"
						bind:value={form.kategori}
						list="daftarKategoriArtikelQiraati"
						class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3.5 text-xs font-semibold text-[#1a2332]"
					/>
					<datalist id="daftarKategoriArtikelQiraati">
						{#each SARAN_KATEGORI as kat}
							<option value={kat}></option>
						{/each}
					</datalist>
				</label>

				<!-- Informasi Penulis -->
				<div class="space-y-3 rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] p-4 md:col-span-2">
					<div class="flex flex-wrap items-center justify-between gap-2">
						<div class="text-xs font-bold tracking-wider text-[#7d4e21] uppercase">Informasi Penulis</div>
						<label class="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[#1a2332]">
							<input type="checkbox" bind:checked={form.unggulan} class="h-4 w-4 accent-[#7d4e21]" />
							<span>Jadikan Artikel Unggulan</span>
						</label>
					</div>
					<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
						<label class="block space-y-1">
							<span class="text-xs font-bold text-[#1a2332]">Nama Penulis</span>
							<input
								type="text"
								bind:value={form.penulis}
								placeholder="Contoh: Ustadz Ahmad Fauzi atau Amanah Cabang Qiraati Sidoarjo"
								class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-xs font-semibold text-[#1a2332]"
							/>
						</label>
						<label class="block space-y-1">
							<span class="text-xs font-bold text-[#1a2332]">Keterangan / Peran Penulis (Opsional)</span>
							<input
								type="text"
								bind:value={form.penulisKeterangan}
								list="daftarKetPenulisQiraati"
								maxlength="120"
								placeholder="Mis. Amanah Metodologi, Guru Bersyahadah, atau penulis tamu"
								class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-xs font-semibold text-[#1a2332]"
							/>
							<datalist id="daftarKetPenulisQiraati">
								{#each SARAN_KET_PENULIS as saran}
									<option value={saran}></option>
								{/each}
							</datalist>
							<span class="block text-[11px] text-[#4f5b6d]">
								Isian bebas. Bila dikosongkan, halaman baca hanya menampilkan nama penulis.
							</span>
						</label>
					</div>
					<InputGambar
						label="Foto Penulis (Opsional)"
						bantu="Foto profil bulat kecil yang tampil di sebelah nama penulis pada halaman baca artikel."
						value={form.penulisFotoUrl}
						onchange={(v) => (form.penulisFotoUrl = v)}
					/>
				</div>

				<label class="block space-y-1 md:col-span-2">
					<span class="text-xs font-bold text-[#1a2332]">
						Ringkasan Singkat (Tampil di kartu artikel &amp; pratinjau tautan)
					</span>
					<textarea
						rows="2"
						bind:value={form.ringkasan}
						placeholder="1 sampai 2 kalimat padat yang merangkum isi artikel..."
						class="w-full rounded-xl border border-[#b9ae9c] bg-white px-3.5 py-2.5 text-xs leading-relaxed text-[#1a2332]"
					></textarea>
				</label>
			</div>

			<InputGambar
				label="Foto Sampul Artikel (Opsional)"
				bantu="Tampil sebagai gambar sampul pada kartu artikel dan bagian atas halaman baca."
				value={form.gambarUrl}
				onchange={(v) => (form.gambarUrl = v)}
			/>

			<div class="space-y-1.5">
				<span class="block text-xs font-bold text-[#1a2332]">Isi Artikel</span>
				<EditorArtikelTiptap value={form.isiHtml} onchange={(html) => (form.isiHtml = html)} />
			</div>

			<!-- Sumber & Referensi (Opsional) -->
			<div class="space-y-3 rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] p-4">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<div>
						<div class="text-xs font-bold text-[#1a2332]">Sumber &amp; Referensi (Opsional)</div>
						<p class="mt-0.5 text-[11px] text-[#4f5b6d]">
							Tampil rapi di bawah artikel (otomatis tersembunyi bila kosong; otomatis bisa dilipat bila 5 sumber atau lebih).
						</p>
					</div>
					<button
						type="button"
						onclick={tambahReferensi}
						class="btn btn-sm btn-garis btn-kotak !min-h-[34px] shrink-0 !text-xs"
					>
						+ Tambah Referensi
					</button>
				</div>

				{#if form.referensi.length === 0}
					<p class="text-[11px] italic text-[#4f5b6d]">
						Belum ada referensi ditambahkan. Klik "+ Tambah Referensi" bila ingin mencantumkan kitab, hadits, atau tautan sumber.
					</p>
				{:else}
					<div class="space-y-2">
						{#each form.referensi as _, idx}
							<div class="grid grid-cols-1 items-center gap-2 rounded-xl border border-[#e4dbc9] bg-white p-2.5 sm:grid-cols-12">
								<div class="sm:col-span-6">
									<input
										type="text"
										bind:value={form.referensi[idx]!.judul}
										aria-label="Judul sumber referensi {idx + 1}"
										placeholder="Sumber #{idx + 1} (mis. Imam an-Nawawi, At-Tibyan, hlm. 45)"
										class="min-h-[38px] w-full rounded-lg border border-[#b9ae9c] px-3 text-xs font-semibold text-[#1a2332]"
									/>
								</div>
								<div class="sm:col-span-5">
									<input
										type="url"
										bind:value={form.referensi[idx]!.url}
										aria-label="URL sumber referensi {idx + 1}"
										placeholder="Tautan URL (opsional, https://...)"
										class="min-h-[38px] w-full rounded-lg border border-[#b9ae9c] px-3 text-xs text-[#1a2332]"
									/>
								</div>
								<div class="flex justify-end sm:col-span-1">
									<button
										type="button"
										onclick={() => (form.referensi = form.referensi.filter((_, i) => i !== idx))}
										class="min-h-[36px] cursor-pointer px-2 text-xs font-bold text-[#b42318]"
									>
										Hapus
									</button>
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</div>

			<!-- Baris Status, Tanggal & Tombol Aksi -->
			<div class="flex flex-wrap items-end justify-between gap-4 border-t border-[#e4dbc9] pt-4">
				<div class="flex flex-wrap items-end gap-3">
					<label class="block space-y-1">
						<span class="text-xs font-bold text-[#4f5b6d]">Status</span>
						<select
							bind:value={form.status}
							class="min-h-[40px] rounded-xl border border-[#b9ae9c] bg-white px-3 text-xs font-bold text-[#1a2332]"
						>
							<option value="draf">Draf (Disembunyikan)</option>
							<option value="terbit">Terbit (Tayang Publik)</option>
						</select>
					</label>

					<label class="block space-y-1">
						<span class="text-xs font-bold text-[#4f5b6d]">Tanggal Terbit</span>
						<input
							type="date"
							bind:value={form.tanggal}
							class="angka min-h-[40px] rounded-xl border border-[#b9ae9c] bg-white px-3 text-xs font-semibold text-[#1a2332]"
						/>
					</label>
				</div>

				<div class="flex flex-wrap items-center gap-2">
					<button
						type="button"
						onclick={() => (tampilPratinjau = true)}
						class="btn btn-sm btn-garis btn-kotak !min-h-[40px]"
					>
						Pratinjau Draf
					</button>
					<button
						type="button"
						onclick={tutupForm}
						class="btn btn-sm btn-garis btn-kotak !min-h-[40px]"
					>
						Batal
					</button>
					<button type="submit" class="btn btn-sm btn-gelap btn-kotak !min-h-[40px]">
						{form.status === 'terbit' ? 'Simpan & Terbitkan' : 'Simpan Draf'}
					</button>
				</div>
			</div>
		</form>
	{:else}
		<!-- Daftar Artikel + Cari, Saring & Paginasi -->
		<div class="overflow-hidden rounded-3xl border border-[#e4dbc9] bg-white">
			{#if situs.artikel.length > 0}
				<div class="flex flex-col justify-between gap-2.5 border-b border-[#e4dbc9] bg-[#fdfcfa] p-4 sm:flex-row sm:items-center">
					<div class="flex flex-1 flex-wrap items-center gap-2">
						<input
							type="search"
							bind:value={cariDaftar}
							aria-label="Cari artikel"
							placeholder="Cari judul, slug, atau penulis..."
							class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-xs text-[#1a2332] sm:w-64"
						/>
						<select
							bind:value={filterStatus}
							aria-label="Saring status artikel"
							class="min-h-[38px] rounded-xl border border-[#b9ae9c] bg-white px-3 text-xs font-bold text-[#1a2332]"
						>
							<option value="semua">Semua Status</option>
							<option value="terbit">Terbit</option>
							<option value="draf">Draf</option>
						</select>
						<select
							bind:value={filterKategori}
							aria-label="Saring kategori artikel"
							class="min-h-[38px] rounded-xl border border-[#b9ae9c] bg-white px-3 text-xs font-bold text-[#1a2332]"
						>
							<option value="semua">Semua Kategori</option>
							{#each kategoriTersedia as kat}
								<option value={kat}>{kat}</option>
							{/each}
						</select>
					</div>
					<div class="angka shrink-0 text-xs font-semibold text-[#4f5b6d]">
						{daftarTersaring.length} dari {situs.artikel.length} artikel
					</div>
				</div>
			{/if}

			{#if situs.artikel.length === 0}
				<div class="space-y-2 p-10 text-center">
					<div class="text-sm font-bold text-[#1a2332]">Belum ada artikel tersimpan.</div>
					<p class="text-xs text-[#4f5b6d]">
						Klik tombol "+ Tulis Artikel Baru" di atas untuk mulai menerbitkan tulisan.
					</p>
				</div>
			{:else if daftarTersaring.length === 0}
				<div class="space-y-2.5 p-10 text-center">
					<div class="text-sm font-bold text-[#1a2332]">Tidak ada artikel yang cocok dengan saringan.</div>
					<button type="button" onclick={resetFilter} class="btn btn-sm btn-garis btn-kotak">
						Reset Pencarian
					</button>
				</div>
			{:else}
				<div class="divide-y divide-[#e4dbc9]">
					{#each daftarHalaman as art (art.slug)}
						<div class="flex flex-col justify-between gap-3.5 p-4 transition hover:bg-[#fdfcfa] sm:flex-row sm:items-center sm:p-5">
							<div class="flex min-w-0 items-start gap-3.5">
								{#if art.gambarUrl}
									<img
										src={art.gambarUrl}
										alt={art.judul}
										class="h-12 w-16 shrink-0 rounded-xl border border-[#e4dbc9] object-cover"
									/>
								{/if}
								<div class="min-w-0">
									<div class="flex flex-wrap items-center gap-1.5">
										<span
											class="rounded-full px-2 py-0.5 text-[11px] font-bold uppercase {art.status === 'terbit'
												? 'border border-[#1d6b43]/25 bg-[#ecfdf5] text-[#1d6b43]'
												: 'border border-[#c58f5c]/35 bg-[#f7f2ea] text-[#7d4e21]'}"
										>
											{art.status}
										</span>
										<span class="text-[11px] font-bold text-[#7d4e21]">{art.kategori}</span>
										{#if art.unggulan}
											<span class="text-[11px] font-bold text-[#7d4e21]">★ Unggulan</span>
										{/if}
									</div>
									<div class="mt-1 truncate text-sm font-bold text-[#1a2332]">{art.judul}</div>
									<div class="mt-0.5 text-xs text-[#4f5b6d]">
										/artikel/{art.slug} · {art.penulis || 'Amanah Cabang Qiraati Sidoarjo'}
										{#if art.penulisKeterangan}
											<span> ({art.penulisKeterangan})</span>
										{/if}
									</div>
								</div>
							</div>

							<div class="flex shrink-0 flex-wrap items-center gap-1.5">
								{#if art.status === 'terbit'}
									<a
										href="/artikel/{art.slug}"
										target="_blank"
										rel="noopener noreferrer"
										class="btn btn-sm btn-garis btn-kotak !min-h-[36px] !px-3 !text-xs"
									>
										Lihat ↗
									</a>
								{/if}
								<button
									type="button"
									onclick={() => suntingArtikel(art)}
									class="btn btn-sm btn-garis btn-kotak !min-h-[36px] !px-3 !text-xs"
								>
									Sunting
								</button>
								<button
									type="button"
									onclick={() => (konfirmasiHapus = art)}
									class="btn btn-sm btn-garis btn-kotak !min-h-[36px] !px-3 !text-xs !text-[#b42318]"
								>
									Hapus
								</button>
							</div>
						</div>
					{/each}
				</div>

				{#if totalHalaman > 1}
					<div class="flex items-center justify-between gap-2 border-t border-[#e4dbc9] bg-[#fdfcfa] px-4 py-3 text-xs">
						<button
							type="button"
							disabled={halamanDaftar <= 1}
							onclick={() => (halamanDaftar = Math.max(1, halamanDaftar - 1))}
							class="btn btn-sm btn-garis btn-kotak !min-h-[36px] disabled:opacity-40"
						>
							← Sebelumnya
						</button>
						<span class="angka font-semibold text-[#4f5b6d]">
							Halaman {halamanDaftar} dari {totalHalaman}
						</span>
						<button
							type="button"
							disabled={halamanDaftar >= totalHalaman}
							onclick={() => (halamanDaftar = Math.min(totalHalaman, halamanDaftar + 1))}
							class="btn btn-sm btn-garis btn-kotak !min-h-[36px] disabled:opacity-40"
						>
							Berikutnya →
						</button>
					</div>
				{/if}
			{/if}
		</div>
	{/if}
</div>

<!-- Modal Pratinjau Draf -->
{#if tampilPratinjau && modeForm}
	<div
		role="dialog"
		aria-modal="true"
		aria-label="Pratinjau Draf Artikel"
		class="fixed inset-0 z-[105] flex items-center justify-center p-3.5 sm:p-5"
	>
		<button
			type="button"
			aria-label="Tutup latar belakang pratinjau"
			onclick={() => (tampilPratinjau = false)}
			class="fixed inset-0 border-0 bg-[#0b1019]/70 p-0"
		></button>
		<div class="relative z-10 max-h-[88dvh] w-full max-w-3xl overflow-y-auto rounded-[24px] border border-[#e4dbc9] bg-white shadow-2xl">
			<div class="sticky top-0 z-10 flex items-center justify-between gap-3 bg-[#141c28] px-5 py-3.5 text-white">
				<div class="min-w-0">
					<div class="text-[11px] font-bold tracking-wider text-[#e5bc91] uppercase">Pratinjau Draf</div>
					<div class="truncate text-sm font-bold">{form.judul || '(Tanpa judul)'}</div>
				</div>
				<button
					type="button"
					onclick={() => (tampilPratinjau = false)}
					class="btn btn-sm btn-kaca !min-h-[36px] shrink-0"
				>
					Tutup ✕
				</button>
			</div>

			<div class="space-y-5 p-5 sm:p-8">
				<div class="space-y-2">
					<span class="inline-flex rounded-full border border-[#c58f5c]/35 bg-[#f7f2ea] px-3 py-1 text-xs font-bold text-[#7d4e21]">
						{form.kategori || 'Kajian'}
					</span>
					<h2 class="font-serif-judul text-2xl font-semibold leading-tight text-[#1a2332] sm:text-3xl">
						{form.judul || '(Belum ada judul)'}
					</h2>
					{#if form.ringkasan}
						<p class="text-sm leading-relaxed text-[#4f5b6d]">{form.ringkasan}</p>
					{/if}
					<div class="flex items-center gap-2.5 pt-1 text-xs text-[#4f5b6d]">
						{#if form.penulisFotoUrl}
							<img
								src={form.penulisFotoUrl}
								alt={form.penulis}
								class="h-7 w-7 rounded-full border border-[#e4dbc9] object-cover"
							/>
						{/if}
						<span>
							Oleh: <strong class="text-[#1a2332]">{form.penulis || 'Amanah Cabang Qiraati Sidoarjo'}</strong>
							{#if form.penulisKeterangan}
								<span> · {form.penulisKeterangan}</span>
							{/if}
						</span>
					</div>
				</div>

				{#if form.gambarUrl}
					<img
						src={form.gambarUrl}
						alt={form.judul}
						class="aspect-[16/9] max-h-80 w-full rounded-2xl border border-[#e4dbc9] object-cover"
					/>
				{/if}

				<div class="konten-artikel">{@html pratinjauIsiAman}</div>

				{#if pratinjauReferensi.length > 0}
					<div class="space-y-2 rounded-2xl border border-[#e4dbc9] bg-[#f7f2ea] p-4">
						<div class="text-xs font-bold tracking-wider text-[#7d4e21] uppercase">
							Sumber &amp; Referensi ({pratinjauReferensi.length})
						</div>
						<ol class="m-0 list-decimal space-y-1.5 pl-4 text-xs text-[#1a2332]">
							{#each pratinjauReferensi as r}
								<li>
									{r.judul}
									{#if r.url}
										<a
											href={r.url}
											target="_blank"
											rel="noopener noreferrer"
											class="ml-1 font-bold text-[#7d4e21] underline"
										>
											Buka rujukan ↗
										</a>
									{/if}
								</li>
							{/each}
						</ol>
					</div>
				{/if}
			</div>
		</div>
	</div>
{/if}

<!-- Dialog Konfirmasi Hapus Artikel -->
{#if konfirmasiHapus}
	<div
		role="dialog"
		aria-modal="true"
		aria-labelledby="judul-hapus-artikel"
		class="fixed inset-0 z-[105] flex items-center justify-center p-3.5 sm:p-5"
	>
		<button
			type="button"
			aria-label="Tutup konfirmasi"
			onclick={() => (konfirmasiHapus = null)}
			class="fixed inset-0 border-0 bg-[#0b1019]/65 p-0"
		></button>
		<div class="relative z-10 w-full max-w-[400px] space-y-4 rounded-[22px] border border-[#e4dbc9] bg-white p-5 shadow-2xl">
			<h3 id="judul-hapus-artikel" class="font-serif-judul text-lg font-semibold text-[#1a2332]">
				Hapus artikel ini?
			</h3>
			<p class="text-xs leading-relaxed text-[#4f5b6d] sm:text-sm">
				<strong>{konfirmasiHapus.judul}</strong> akan dihapus dari daftar artikel situs.
			</p>
			<div class="grid grid-cols-2 gap-2">
				<button
					type="button"
					onclick={() => (konfirmasiHapus = null)}
					class="btn btn-sm btn-garis btn-kotak w-full justify-center"
				>
					Batal
				</button>
				<button
					type="button"
					onclick={jalankanHapus}
					class="btn btn-sm btn-garis btn-kotak w-full justify-center !border-[#b42318] !text-[#b42318]"
				>
					Hapus
				</button>
			</div>
		</div>
	</div>
{/if}
