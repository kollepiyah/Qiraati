<script lang="ts">
	import { onMount } from 'svelte';
	import { browser } from '$app/env';
	import { situs, type HasilSinkron } from '#lib/stores/situs.svelte';
	import { nomorUrutBaru, type PengaturanWeb } from '#lib/data/pengaturan';
	import type { AgendaItem, AlbumDokumentasi } from '#lib/data/konten';
	import { alamatSitus } from '#lib/utils/alamat';
	import { labelJumlahFoto } from '#lib/utils/album';
	import { slugUnik } from '#lib/utils/artikel';
	import { tanggalWibIso } from '#lib/utils/kunjungan';
	import { hitungHijriah, hitungPasaran, labelJenisAgenda } from '#lib/utils/tanggal';
	import { VERSI_APLIKASI } from '#lib/utils/versi';
	import InputGambar from '#lib/components/admin/InputGambar.svelte';
	import EditorWaqafAdmin from '#lib/components/admin/EditorWaqafAdmin.svelte';
	import KelolaQariAdmin from '#lib/components/admin/KelolaQariAdmin.svelte';
	import KelolaPengurusAdmin from '#lib/components/admin/KelolaPengurusAdmin.svelte';
	import KelolaArtikelAdmin from '#lib/components/admin/KelolaArtikelAdmin.svelte';
	import AnalitikPengunjungAdmin from '#lib/components/admin/AnalitikPengunjungAdmin.svelte';
	import { waqafAdmin } from '#lib/components/admin/waqafState.svelte';
	import {
		ambilSesiAmanah,
		keluarAmanah,
		masukAmanah,
		pantauSesiAmanah,
		supabaseTersedia
	} from '#lib/supabase/client';
	import { tampilUsernameAmanah } from '#lib/supabase/pemetaan';

	const KUNCI_ADMIN_AKTIF = 'qiraati_sidoarjo_admin_aktif';

	type MenuAdmin =
		| 'analitik'
		| 'waqaf'
		| 'qari'
		| 'pengurus'
		| 'identitas'
		| 'hero'
		| 'profil'
		| 'bagian'
		| 'halaman'
		| 'kalender'
		| 'artikel'
		| 'dokumentasi';

	const modeSupabase = supabaseTersedia();
	const hariIni = tanggalWibIso();
	let memeriksaSesi = $state(modeSupabase);
	let sedangMasuk = $state(false);
	let sudahMasuk = $state(false);
	let emailMasuk = $state(modeSupabase ? '' : 'tashih');
	let sandiMasuk = $state('');
	let galatMasuk = $state('');
	const namaAkunTampil = $derived(tampilUsernameAmanah(emailMasuk) || 'Amanah Cabang');

	let menuAktif = $state<MenuAdmin>('hero');
	let menuHpTerbuka = $state(false);
	let tampilRiwayat = $state(false);
	let pesanSimpan = $state('');
	let pesanGagal = $state(false);
	let sedangSimpan = $state(false);
	let tujuanTertunda = $state<{ jenis: 'menu'; target: MenuAdmin } | { jenis: 'keluar' } | null>(null);
	// Aksi yang tidak bisa diurungkan menunggu satu ketukan lagi di dialog konfirmasi
	let konfirmasi = $state<{
		judul: string;
		isi: string;
		tombol: string;
		jalankan: () => Promise<void>;
	} | null>(null);

	// Salinan kerja form pengaturan agar tidak langsung menimpa sebelum tombol Simpan ditekan
	let form = $state<PengaturanWeb>(structuredClone($state.snapshot(situs.pengaturan)));
	let adaPerubahan = $state(false);

	const agendaKosong = (): AgendaItem => ({
		id: '',
		judul: '',
		mulai: hariIni,
		akhir: hariIni,
		jam: '08.00-12.00',
		tempat: '',
		peserta: '',
		catatan: '',
		jenis: 'umum',
		korcam: ''
	});
	const albumKosong = () => ({
		judul: '',
		kategori: 'Pembinaan' as AlbumDokumentasi['kategori'],
		tanggalMulai: hariIni,
		tempat: '',
		ringkasan: '',
		sampulUrl: ''
	});
	let agendaBaru = $state<AgendaItem>(agendaKosong());
	let galatAgenda = $state('');
	let albumBaru = $state(albumKosong());

	const pratinjauHijri = $derived(hitungHijriah(hariIni, form.koreksi_hijriah));
	const pasaranHariIni = hitungPasaran(hariIni);
	const jumlahDrafWaqaf = $derived(waqafAdmin.ringkasanSemuaDraf().totalPerubahan);
	const tampilNavBawahHp = $derived(menuAktif !== 'waqaf');
	const perluSimpanPengaturanWeb = $derived(
		menuAktif === 'hero' ||
			menuAktif === 'identitas' ||
			menuAktif === 'profil' ||
			menuAktif === 'bagian' ||
			menuAktif === 'halaman' ||
			menuAktif === 'kalender'
	);

	function setStatusAdminLokal(aktif: boolean) {
		if (!browser) return;
		try {
			if (aktif) localStorage.setItem(KUNCI_ADMIN_AKTIF, '1');
			else localStorage.removeItem(KUNCI_ADMIN_AKTIF);
		} catch {
			// Abaikan jika penyimpanan lokal dibatasi
		}
	}

	async function muatDataSetelahMasuk() {
		await Promise.all([
			situs.muatDariSupabase(true),
			situs.muatRiwayatPengaturanSupabase(),
			waqafAdmin.muatDariSupabase(true)
		]);
		if (!adaPerubahan) {
			form = structuredClone($state.snapshot(situs.pengaturan));
		}
	}

	onMount(() => {
		situs.muatDariPeramban();
		waqafAdmin.muatDariPeramban();
		if (!adaPerubahan) {
			form = structuredClone($state.snapshot(situs.pengaturan));
		}

		if (!modeSupabase) {
			memeriksaSesi = false;
			return;
		}

		let aktif = true;
		void ambilSesiAmanah().then((sesi) => {
			if (!aktif) return;
			memeriksaSesi = false;
			if (sesi?.user) {
				sudahMasuk = true;
				emailMasuk = sesi.user.email || '';
				setStatusAdminLokal(true);
				void muatDataSetelahMasuk();
			} else {
				sudahMasuk = false;
				setStatusAdminLokal(false);
			}
		});

		const lepasAuth = pantauSesiAmanah((sesi) => {
			if (!aktif) return;
			if (sesi?.user) {
				sudahMasuk = true;
				emailMasuk = sesi.user.email || '';
				setStatusAdminLokal(true);
				void muatDataSetelahMasuk();
			} else {
				sudahMasuk = false;
				setStatusAdminLokal(false);
			}
		});

		return () => {
			aktif = false;
			lepasAuth();
		};
	});

	function beriKabar(teks: string, gagal = false) {
		pesanSimpan = teks;
		pesanGagal = gagal;
	}

	/** Hijau hanya untuk yang benar-benar tersimpan; yang gagal menyebut sebabnya. */
	function kabariHasil(hasil: HasilSinkron, berhasil: string, gagal: string): boolean {
		beriKabar(hasil.ok ? berhasil : `${gagal}: ${hasil.galat ?? 'coba lagi.'}`, !hasil.ok);
		return hasil.ok;
	}

	async function jalankanKonfirmasi() {
		const aksi = konfirmasi;
		konfirmasi = null;
		await aksi?.jalankan();
	}

	function mintaPindahMenu(tujuan: MenuAdmin) {
		if (tujuan === menuAktif) {
			menuHpTerbuka = false;
			return;
		}
		if (menuAktif === 'waqaf' && jumlahDrafWaqaf > 0) {
			menuHpTerbuka = false;
			tujuanTertunda = { jenis: 'menu', target: tujuan };
			return;
		}
		menuAktif = tujuan;
		menuHpTerbuka = false;
		pesanSimpan = '';
	}

	async function mintaKeluar() {
		if (jumlahDrafWaqaf > 0) {
			menuHpTerbuka = false;
			tujuanTertunda = { jenis: 'keluar' };
			return;
		}
		menuHpTerbuka = false;
		setStatusAdminLokal(false);
		if (modeSupabase) await keluarAmanah();
		sudahMasuk = false;
	}

	async function selesaikanTujuanTertunda(aksi: 'simpan_draf' | 'terbitkan' | 'abaikan') {
		const target = tujuanTertunda;
		tujuanTertunda = null;
		if (!target) return;

		if (aksi === 'terbitkan') {
			const hasil = await waqafAdmin.terbitkanSemuaDraf(namaAkunTampil);
			if (hasil.galat) {
				// Tetap di sini: pindah atau keluar sekarang membuat draf yang gagal terbit terlupakan
				beriKabar(`Tanda waqaf belum terbit, drafnya masih ada di sini: ${hasil.galat}`, true);
				return;
			}
			if (hasil.totalPerubahan > 0) {
				beriKabar(
					`Perubahan tanda waqaf (${hasil.ringkas}) diterbitkan${hasil.tersinkron ? ' ke Supabase' : ''}. Sampai ke semua guru sekarang, dan ke Ammu paling lama sekitar 1 jam (hanya perubahan per tanda).`
				);
			}
		} else if (aksi === 'abaikan') {
			waqafAdmin.buangSemuaDraf();
			beriKabar('Perubahan draf tanda waqaf diabaikan.');
		} else {
			beriKabar('Draf tanda waqaf tetap disimpan sementara sampai Anda menerbitkannya.');
		}

		if (target.jenis === 'keluar') {
			setStatusAdminLokal(false);
			if (modeSupabase) await keluarAmanah();
			sudahMasuk = false;
		} else {
			menuAktif = target.target;
		}
	}

	function tandaiUbah() {
		adaPerubahan = true;
		pesanSimpan = '';
	}

	async function prosesMasuk(e: SubmitEvent) {
		e.preventDefault();
		galatMasuk = '';
		if (!emailMasuk.trim()) {
			galatMasuk = 'Isi username amanah terlebih dahulu.';
			return;
		}

		if (modeSupabase) {
			if (!sandiMasuk) {
				galatMasuk = 'Isi kata sandi akun Amanah Cabang terlebih dahulu.';
				return;
			}
			sedangMasuk = true;
			try {
				const res = await masukAmanah(emailMasuk, sandiMasuk);
				if (res.galat || !res.sesi) {
					galatMasuk = res.galat || 'Surel atau kata sandi belum sesuai.';
					return;
				}
				sandiMasuk = '';
				sudahMasuk = true;
				emailMasuk = res.sesi.user.email || emailMasuk.trim();
				setStatusAdminLokal(true);
				adaPerubahan = false;
				await muatDataSetelahMasuk();
			} finally {
				sedangMasuk = false;
			}
			return;
		}

		if (sandiMasuk.trim() !== 'contoh') {
			galatMasuk = 'Sandi pratinjau lokal adalah "contoh".';
			return;
		}
		sudahMasuk = true;
		setStatusAdminLokal(true);
		form = structuredClone($state.snapshot(situs.pengaturan));
		adaPerubahan = false;
	}

	async function simpanSemua() {
		if (sedangSimpan) return;
		sedangSimpan = true;
		const dikirim = $state.snapshot(form);
		try {
			const hasil = await situs.simpanPengaturan(dikirim, `Disimpan dari menu ${menuAktif}`);
			const tersimpan = kabariHasil(
				hasil,
				`Semua perubahan pengaturan web berhasil disimpan${hasil.tersinkron ? ' ke Supabase' : ''} dan langsung aktif di situs.`,
				'Pengaturan belum tersimpan, isian Anda masih ada di form ini'
			);
			// Baris kosong dibuang saat menyimpan, jadi form disamakan lagi kecuali sudah diketik lagi
			if (tersimpan && JSON.stringify($state.snapshot(form)) === JSON.stringify(dikirim)) {
				form = structuredClone($state.snapshot(situs.pengaturan));
				adaPerubahan = false;
			}
		} finally {
			sedangSimpan = false;
		}
	}

	function mintaKembaliBawaan() {
		konfirmasi = {
			judul: 'Kembalikan ke bawaan awal?',
			isi: 'Semua teks, foto, dan setelan web diganti isi bawaan untuk semua pengunjung. Versi sekarang tetap tersimpan di Riwayat.',
			tombol: 'Kembalikan',
			jalankan: async () => {
				const hasil = await situs.pulihkanPengaturanBawaan();
				const berhasil = kabariHasil(
					hasil,
					`Pengaturan dikembalikan ke bawaan awal${hasil.tersinkron ? ' di Supabase' : ''}.`,
					'Belum dikembalikan ke bawaan'
				);
				if (!berhasil) return;
				form = structuredClone($state.snapshot(situs.pengaturan));
				adaPerubahan = false;
				tampilRiwayat = false;
			}
		};
	}

	function unduhCadanganJson() {
		if (!browser) return;
		const isi = {
			dieksporPada: new Date().toISOString(),
			pengaturan: $state.snapshot(form),
			agenda: $state.snapshot(situs.agenda),
			artikel: $state.snapshot(situs.artikel),
			album: $state.snapshot(situs.album)
		};
		const blob = new Blob([JSON.stringify(isi, null, 2)], { type: 'application/json' });
		const urlObj = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = urlObj;
		a.download = 'suntingan-qiraati.json';
		a.click();
		URL.revokeObjectURL(urlObj);
	}

	function pulihkanVersi(data: PengaturanWeb) {
		form = structuredClone($state.snapshot(data));
		adaPerubahan = true;
		tampilRiwayat = false;
		beriKabar('Versi cadangan dimuat ke form. Tekan "Simpan" untuk menerapkan.');
	}

	async function simpanAgendaBaru(e: SubmitEvent) {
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
			id: `${agendaBaru.jenis === 'korcam' ? 'kc' : 'u'}-${Date.now()}`,
			akhir: agendaBaru.akhir || agendaBaru.mulai,
			korcam: agendaBaru.jenis === 'korcam' ? (agendaBaru.korcam || '').trim() : undefined
		};
		sedangSimpan = true;
		try {
			const hasil = await situs.simpanSatuAgenda(baru);
			const berhasil = kabariHasil(
				hasil,
				`Jadwal kegiatan berhasil ditambahkan${hasil.tersinkron ? ' ke Supabase' : ''} dan langsung tampil di situs.`,
				'Jadwal kegiatan belum tersimpan'
			);
			if (berhasil) agendaBaru = agendaKosong();
		} finally {
			sedangSimpan = false;
		}
	}

	function mintaHapusAgenda(a: AgendaItem) {
		konfirmasi = {
			judul: 'Hapus kegiatan ini?',
			isi: `"${a.judul}" (${a.mulai}) hilang dari kalender situs dan aplikasi guru. Tidak bisa dikembalikan.`,
			tombol: 'Hapus',
			jalankan: async () => {
				const hasil = await situs.hapusSatuAgenda(a.id);
				kabariHasil(
					hasil,
					`Kegiatan "${a.judul}" dihapus${hasil.tersinkron ? ' dari Supabase' : ''}.`,
					'Kegiatan belum terhapus'
				);
			}
		};
	}

	async function tambahAlbum(e: SubmitEvent) {
		e.preventDefault();
		if (!albumBaru.judul.trim()) return;
		const baru: AlbumDokumentasi = {
			slug: slugUnik(
				albumBaru.judul,
				situs.album.map((a) => a.slug),
				'album'
			),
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
		sedangSimpan = true;
		try {
			const hasil = await situs.simpanSatuAlbum(baru);
			const berhasil = kabariHasil(
				hasil,
				`Album dokumentasi berhasil ditambahkan${hasil.tersinkron ? ' ke Supabase' : ''}.`,
				'Album belum tersimpan'
			);
			if (berhasil) albumBaru = albumKosong();
		} finally {
			sedangSimpan = false;
		}
	}

	function mintaHapusAlbum(alb: AlbumDokumentasi) {
		konfirmasi = {
			judul: 'Hapus album ini?',
			isi: `"${alb.judul}" (${labelJumlahFoto(alb)}) hilang dari situs dan aplikasi guru. Tidak bisa dikembalikan.`,
			tombol: 'Hapus',
			jalankan: async () => {
				const hasil = await situs.hapusSatuAlbum(alb.slug);
				kabariHasil(
					hasil,
					`Album "${alb.judul}" dihapus${hasil.tersinkron ? ' dari Supabase' : ''}.`,
					'Album belum terhapus'
				);
			}
		};
	}

	const KELOMPOK_MENU: { judul: string; item: { id: MenuAdmin; label: string }[] }[] = [
		{
			judul: 'Pantauan Situs',
			item: [{ id: 'analitik', label: 'Analitik Pengunjung' }]
		},
		{
			judul: 'Aplikasi iQiraati',
			item: [
				{ id: 'waqaf', label: "Al-Qur'an Waqaf Ibtida'" },
				{ id: 'qari', label: 'Qari Murottal' }
			]
		},
		{
			judul: 'Pengaturan Isi Web',
			item: [
				{ id: 'hero', label: 'Hero, Foto & Tulisan Bergerak' },
				{ id: 'identitas', label: 'Identitas, Menu & Kontak' },
				{ id: 'profil', label: 'Halaman Profil & Amanah' },
				{ id: 'bagian', label: 'Judul Seksi, Komponen, FAQ & Aplikasi' },
				{ id: 'halaman', label: 'Halaman Lain & Privasi' }
			]
		},
		{
			judul: 'Konten Rutin Cabang',
			item: [
				{ id: 'kalender', label: 'Kalender & Koreksi Hijriah' },
				{ id: 'artikel', label: 'Artikel & Panduan' },
				{ id: 'dokumentasi', label: 'Dokumentasi Album' }
			]
		},
		{
			judul: 'Pengelolaan',
			item: [{ id: 'pengurus', label: 'Akun Amanah' }]
		}
	];

	function labelMenuAktif(id: MenuAdmin): string {
		for (const g of KELOMPOK_MENU) {
			const cocok = g.item.find((it) => it.id === id);
			if (cocok) return cocok.label;
		}
		return 'Pengaturan Cabang';
	}
</script>

<svelte:head>
	<title>Pengelolaan Situs - {situs.pengaturan.identitas.nama_situs}</title>
</svelte:head>

<!-- Tab yang ditutup saat form belum disimpan menghilangkan seluruh suntingan -->
<svelte:window
	onbeforeunload={(e) => {
		if (adaPerubahan || jumlahDrafWaqaf > 0) e.preventDefault();
	}}
/>

{#if memeriksaSesi}
	<div class="flex min-h-dvh items-center justify-center bg-[#f7f2ea] px-4 py-10">
		<div class="w-full max-w-sm rounded-[24px] border border-[#e4dbc9] bg-white p-6 text-center shadow-lg">
			<img src="/img/logo-sm.png" alt="Logo Qiraati" width="44" height="44" class="mx-auto h-11 w-11 object-contain" />
			<p class="mt-3 text-xs font-semibold text-[#4f5b6d]">Memeriksa sesi Amanah Cabang...</p>
		</div>
	</div>
{:else if !sudahMasuk}
	<div class="flex min-h-dvh items-center justify-center bg-[#f7f2ea] px-4 py-10">
		<div class="w-full max-w-sm rounded-[24px] border border-[#e4dbc9] bg-white p-6 shadow-xl sm:p-7">
			<div class="flex items-center gap-3">
				<img src="/img/logo-sm.png" alt="Logo Qiraati" width="42" height="42" class="h-10 w-10 object-contain" />
				<div>
					<h1 class="font-serif-judul text-lg font-semibold text-[#1a2332]">Amanah Cabang</h1>
					<p class="text-xs text-[#4f5b6d]">iQiraati Cabang Sidoarjo</p>
				</div>
			</div>

			{#if !modeSupabase}
				<div class="mt-4 rounded-xl border border-[#e4dbc9] bg-[#f7f2ea] p-3 text-xs text-[#4f5b6d]">
					Mode pratinjau lokal: sandi <strong class="text-[#1a2332]">contoh</strong>.
				</div>
			{/if}

			<form onsubmit={prosesMasuk} class="mt-5 space-y-3.5">
				<label class="block space-y-1.5">
					<span class="text-xs font-bold text-[#1a2332]">Username</span>
					<input
						type="text"
						bind:value={emailMasuk}
						placeholder="Username"
						autocomplete="username"
						autocapitalize="none"
						spellcheck="false"
						required
						class="min-h-[44px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3.5 text-sm text-[#1a2332]"
					/>
				</label>

				<label class="block space-y-1.5">
					<span class="text-xs font-bold text-[#1a2332]">Kata sandi</span>
					<input
						type="password"
						bind:value={sandiMasuk}
						placeholder={modeSupabase ? 'Kata sandi' : 'contoh'}
						autocomplete="current-password"
						required
						class="min-h-[44px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3.5 text-sm text-[#1a2332]"
					/>
				</label>

				{#if galatMasuk}
					<p role="alert" class="text-xs font-bold text-[#b42318]">{galatMasuk}</p>
				{/if}

				<div class="flex flex-col gap-2 pt-1">
					<button type="submit" disabled={sedangMasuk} class="btn btn-md btn-gelap btn-kotak w-full">
						{sedangMasuk ? 'Memeriksa...' : 'Masuk'}
					</button>
					{#if !modeSupabase}
						<button
							type="button"
							onclick={() => {
								sudahMasuk = true;
								form = structuredClone($state.snapshot(situs.pengaturan));
							}}
							class="btn btn-md btn-garis btn-kotak w-full"
						>
							Buka Pratinjau Langsung
						</button>
					{/if}
					<a href="/" class="mt-1 text-center text-xs font-semibold text-[#7d4e21] underline">
						Kembali ke Beranda
					</a>
					<small class="text-center text-xs text-[#4f5b6d]">{VERSI_APLIKASI}</small>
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
					<div class="font-serif-judul truncate text-sm font-bold text-white">Amanah Cabang</div>
					<div class="truncate text-[11px] text-[#e5bc91]">
						{modeSupabase ? `@${namaAkunTampil}` : 'Mode Pratinjau Lokal'}
					</div>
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
										onclick={() => mintaPindahMenu(item.id)}
										class="flex min-h-[42px] w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-[13px] font-semibold transition {menuAktif === item.id
											? 'bg-[#c58f5c] text-[#161008] font-bold'
											: 'text-[#cdd4df] hover:bg-white/10 hover:text-white'}"
									>
										<span class="truncate">{item.label}</span>
										{#if item.id === 'waqaf' && jumlahDrafWaqaf > 0}
											<span
												class="angka shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold {menuAktif === 'waqaf'
													? 'bg-[#141c28] text-[#f7f2ea]'
													: 'bg-[#c58f5c] text-[#161008]'}"
											>
												{jumlahDrafWaqaf}
											</span>
										{/if}
									</button>
								</li>
							{/each}
						</ul>
					</div>
				{/each}
			</nav>

			<div class="space-y-2 border-t border-white/10 p-4">
				<a href="/app/kalender" class="btn btn-sm btn-kaca btn-kotak w-full">Kalender Guru</a>
				<a href="/" class="btn btn-sm btn-kaca btn-kotak w-full">Lihat Beranda Situs</a>
				<button type="button" onclick={mintaKeluar} class="btn btn-sm btn-kaca btn-kotak w-full">
					Keluar
				</button>
			</div>
		</aside>

		<!-- Area Kerja Utama -->
		<div class="flex min-w-0 flex-col">
			<!-- Header Sticky Admin (di HP, tombol Menu di atas hanya tampil saat navigasi bawah sembunyi di Tanda Waqaf) -->
			<header class="sticky top-0 z-30 border-b border-[#e4dbc9] bg-white/95 px-4 py-2.5 backdrop-blur-sm sm:px-6 sm:py-3">
				<div class="mx-auto flex max-w-5xl items-center justify-between gap-2">
					<div class="flex min-w-0 items-center gap-2.5">
						{#if !tampilNavBawahHp}
							<button
								type="button"
								onclick={() => (menuHpTerbuka = !menuHpTerbuka)}
								class="btn btn-sm btn-garis btn-kotak !min-h-[38px] !px-3 shrink-0 lg:hidden"
							>
								Menu
							</button>
						{/if}
						<div class="min-w-0">
							<div class="font-serif-judul truncate text-base font-bold text-[#1a2332] sm:text-lg">
								{labelMenuAktif(menuAktif)}
							</div>
							<div class="truncate text-[11px] text-[#4f5b6d]">
								{#if menuAktif === 'waqaf'}
									{jumlahDrafWaqaf > 0
										? `${jumlahDrafWaqaf} perubahan tanda waqaf belum terbit`
										: 'Semua tanda halaman sesuai terbitan cabang'}
								{:else}
									{adaPerubahan ? 'Ada perubahan pengaturan belum disimpan' : 'Panel Amanah Cabang Sidoarjo'}
								{/if}
							</div>
						</div>
					</div>

					<div class="flex shrink-0 items-center gap-1.5 sm:gap-2">
						<a href="/" class="btn btn-sm btn-garis btn-kotak !min-h-[38px] {menuAktif === 'waqaf' ? 'hidden sm:inline-flex' : ''}">
							Lihat Web
						</a>
						{#if perluSimpanPengaturanWeb}
							<button
								type="button"
								onclick={() => (tampilRiwayat = !tampilRiwayat)}
								class="btn btn-sm btn-garis btn-kotak !min-h-[38px] hidden sm:inline-flex"
							>
								Riwayat ({situs.riwayat.length})
							</button>
							<button type="button" disabled={sedangSimpan} onclick={simpanSemua} class="btn btn-sm btn-tembaga btn-kotak !min-h-[38px] !px-3">
								{sedangSimpan ? 'Menyimpan…' : 'Simpan'}
							</button>
						{/if}
					</div>
				</div>
			</header>

			<div class="mx-auto w-full max-w-5xl flex-1 space-y-5 px-4 py-6 sm:px-6 {tampilNavBawahHp ? 'pb-24 lg:pb-8' : ''}">
				{#if pesanSimpan}
					<div
						role={pesanGagal ? 'alert' : 'status'}
						class="rounded-2xl border px-4 py-3 text-xs font-bold {pesanGagal
							? 'border-[#b42318]/30 bg-[#fef2f2] text-[#b42318]'
							: 'border-[#1d6b43]/30 bg-[#ecfdf5] text-[#1d6b43]'}"
					>
						{pesanSimpan}
					</div>
				{/if}

				{#if perluSimpanPengaturanWeb && situs.pengaturanDiDatabase === false}
					<div class="rounded-2xl border border-[#e5bc91] bg-[#fcf9f2] px-4 py-3 text-xs leading-relaxed text-[#7d4e21]">
						<strong>Pengaturan web belum pernah tersimpan di database:</strong> isian yang tampil di sini baru ada di peramban Anda. Periksa sekali lagi, lalu tekan Simpan supaya sampai ke semua pengunjung.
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
							<div class="flex flex-wrap items-center gap-2">
								<button
									type="button"
									onclick={unduhCadanganJson}
									class="btn btn-sm btn-garis btn-kotak"
								>
									Unduh JSON
								</button>
								<button
									type="button"
									onclick={mintaKembaliBawaan}
									class="btn btn-sm btn-garis btn-kotak !text-[#b42318]"
								>
									Kembalikan Bawaan
								</button>
							</div>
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
				     MENU BARU: TANDA WAQAF, QARI MUROTTAL & AKUN AMANAH
				     ============================================================ -->
				{#if menuAktif === 'analitik'}
					<AnalitikPengunjungAdmin />
				{:else if menuAktif === 'waqaf'}
					<EditorWaqafAdmin
						namaPengurus={namaAkunTampil}
						onPesan={beriKabar}
					/>
				{:else if menuAktif === 'qari'}
					<KelolaQariAdmin onPesan={beriKabar} />
				{:else if menuAktif === 'pengurus'}
					<KelolaPengurusAdmin surelAktif={emailMasuk} onPesan={beriKabar} />

				<!-- ============================================================
				     MENU 1: HERO, FOTO UTAMA (MUSHAF TERBUKA) & PITA BERJALAN
				     ============================================================ -->
				{:else if menuAktif === 'hero'}
					<section class="space-y-5 rounded-3xl border border-[#e4dbc9] bg-white p-5 sm:p-6">
						<div>
							<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">Hero Beranda, Foto Latar &amp; Foto Kiai</h2>
							<p class="mt-0.5 text-xs text-[#4f5b6d]">
								Pasang foto latar hero dan foto Kiai di sisi kanan hero, serta ubah teks pembuka beranda.
							</p>
						</div>

						<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
							<InputGambar
								label="Foto Latar Belakang Hero (opsional)"
								bantu="Tampil penuh di belakang hero dengan lapisan gelap lembut agar teks tetap terbaca jelas."
								folder="hero"
								value={form.hero.bg_hero_url}
								onchange={(v) => {
									form.hero.bg_hero_url = v;
									tandaiUbah();
								}}
							/>
							<InputGambar
								label="Foto Kiai di Sisi Kanan Hero"
								bantu="Tampil di sisi kanan hero. Cocok memakai PNG transparan atau potret tegak (rasio 4:5)."
								folder="hero"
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
							<span>Leburkan bagian bawah foto Kiai secara halus (cocok untuk foto potongan / PNG)</span>
						</label>

						<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
							<label class="block space-y-1">
								<span class="text-xs font-bold">Label atas kecil</span>
								<input type="text" bind:value={form.hero.eyebrow} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Teks alternatif foto Kiai</span>
								<input type="text" bind:value={form.hero.foto_hero_alt} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Nama Kiai (label di bawah foto)</span>
								<input type="text" bind:value={form.hero.foto_hero_nama} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Keterangan singkat di bawah nama</span>
								<input type="text" bind:value={form.hero.foto_hero_keterangan} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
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

						<div class="grid grid-cols-1 gap-4 border-t border-[#e4dbc9] pt-4 sm:grid-cols-3">
							<label class="block space-y-1">
								<span class="text-xs font-bold">Label kartu Kalender Hero</span>
								<input type="text" bind:value={form.teks_bagian.hero_kalender_label} oninput={tandaiUbah} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Label kegiatan terdekat di kartu Hero</span>
								<input type="text" bind:value={form.teks_bagian.hero_kegiatan_label} oninput={tandaiUbah} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Teks tombol Rincian (Hero &amp; Kalender)</span>
								<input type="text" bind:value={form.teks_bagian.label_rincian} oninput={tandaiUbah} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
						</div>

						<!-- Tulisan Bergerak (Pita Berjalan) -->
						<div class="space-y-3 border-t border-[#e4dbc9] pt-4">
							<div class="flex flex-wrap items-center justify-between gap-2">
								<div>
									<span class="text-sm font-bold text-[#1a2332]">Tulisan Bergerak (Pita Berjalan di Bawah Hero)</span>
									<p class="text-[11px] text-[#4f5b6d]">Ubah, tambah, atau hapus setiap butir tulisan yang bergerak di pita bawah hero.</p>
								</div>
								<div class="flex items-center gap-3">
									<label class="inline-flex items-center gap-2 text-xs font-bold text-[#1a2332]">
										<input
											type="checkbox"
											bind:checked={form.bagian_aktif.pita_berjalan}
											onchange={tandaiUbah}
											class="h-4 w-4 accent-[#c58f5c]"
										/>
										<span>Tampilkan</span>
									</label>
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
							folder="identitas"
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
								<span class="text-xs font-bold">TikTok (@akun atau URL)</span>
								<input type="text" bind:value={form.identitas.tiktok} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Nama cabang (mis. Cabang Sidoarjo)</span>
								<input type="text" bind:value={form.identitas.cabang} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Domain resmi</span>
								<input type="text" bind:value={form.identitas.domain} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Tautan Google Maps</span>
								<input type="url" bind:value={form.identitas.maps_link} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">URL semat peta (Google Maps embed)</span>
								<input type="url" bind:value={form.identitas.maps_embed_url} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">URL Play Store (isi bila sudah terbit)</span>
								<input type="url" bind:value={form.identitas.url_playstore} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1 sm:col-span-2">
								<span class="text-xs font-bold">Deskripsi ringkas mesin pencari (SEO)</span>
								<textarea rows="2" bind:value={form.identitas.deskripsi_seo} oninput={tandaiUbah} class="w-full rounded-xl border border-[#b9ae9c] p-3 text-sm"></textarea>
							</label>
						</div>

						<!-- Menu Navigasi Bilah Atas & Tautan Cepat Footer -->
						<div class="space-y-3 border-t border-[#e4dbc9] pt-4">
							<div>
								<h3 class="text-sm font-bold text-[#1a2332]">Menu Navigasi Bilah Atas &amp; Footer</h3>
								<p class="text-[11px] text-[#4f5b6d]">Sunting nama label atau aktif/nonaktifkan menu navigasi utama situs.</p>
							</div>
							<div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
								{#each form.navigasi as _, i}
									<div class="flex items-center gap-2 rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] p-3">
										<input
											type="checkbox"
											bind:checked={form.navigasi[i]!.aktif}
											onchange={tandaiUbah}
											aria-label="Aktifkan menu {form.navigasi[i]!.label}"
											class="h-4 w-4 shrink-0 accent-[#c58f5c]"
										/>
										<input
											type="text"
											bind:value={form.navigasi[i]!.label}
											oninput={tandaiUbah}
											class="min-h-[36px] min-w-0 flex-1 rounded-lg border border-[#b9ae9c] bg-white px-2.5 text-xs font-bold"
										/>
										<span class="shrink-0 font-mono text-[10px] text-[#4f5b6d]">{form.navigasi[i]!.href}</span>
									</div>
								{/each}
							</div>
						</div>
					</section>

				<!-- ============================================================
				     MENU 3: HALAMAN PROFIL KOORDINATOR CABANG, 5 PILAR, 4 AMANAH & SAMBUTAN
				     ============================================================ -->
				{:else if menuAktif === 'profil'}
					<section class="space-y-6 rounded-3xl border border-[#e4dbc9] bg-white p-5 sm:p-6">
						<div>
							<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">Halaman Profil Koordinator Cabang, Lima Pilar &amp; Sambutan</h2>
							<p class="mt-0.5 text-xs text-[#4f5b6d]">
								Sunting seluruh teks pada halaman Koordinator Qiraati Cabang Sidoarjo (/profil) beserta kartu layanan, lima pilar, LPD, empat amanah, 15 Korcam, dan sambutan di beranda.
							</p>
						</div>

						<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
							<label class="block space-y-1">
								<span class="text-xs font-bold">Label atas kecil (eyebrow)</span>
								<input type="text" bind:value={form.profil.eyebrow} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Judul utama halaman /profil</span>
								<input type="text" bind:value={form.profil.judul_halaman} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Judul profil di Beranda</span>
								<input type="text" bind:value={form.profil.judul} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Kata sorotan miring di Beranda</span>
								<input type="text" bind:value={form.profil.judul_sorotan} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
						</div>

						<label class="block space-y-1">
							<span class="text-xs font-bold">Ringkasan profil (tampil di Beranda &amp; pembuka /profil)</span>
							<textarea rows="3" bind:value={form.profil.ringkasan} oninput={tandaiUbah} class="w-full rounded-xl border border-[#b9ae9c] p-3 text-sm"></textarea>
						</label>

						<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
							<label class="block space-y-1">
								<span class="text-xs font-bold">Label kotak fokus (Garis Pembinaan)</span>
								<input type="text" bind:value={form.profil.fokus_label} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Isi kotak fokus (Garis Pembinaan)</span>
								<input type="text" bind:value={form.profil.fokus_isi} oninput={tandaiUbah} class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
						</div>

						<!-- Uraian Lengkap Tentang Cabang di /profil -->
						<div class="space-y-3 border-t border-[#e4dbc9] pt-4">
							<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
								<label class="block space-y-1">
									<span class="text-xs font-bold">Judul blok Tentang Cabang</span>
									<input type="text" bind:value={form.profil.judul_tentang} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs font-bold" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Judul kotak Keterangan Singkat</span>
									<input type="text" bind:value={form.profil.judul_keterangan} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs font-bold" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Wilayah kerja</span>
									<input type="text" bind:value={form.profil.wilayah_kerja} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
							</div>
							<div class="flex items-center justify-between">
								<span class="text-xs font-bold text-[#1a2332]">Paragraf Tentang Cabang (halaman /profil)</span>
								<button
									type="button"
									onclick={() => {
										form.profil.uraian_lengkap = [...form.profil.uraian_lengkap, ''];
										tandaiUbah();
									}}
									class="btn btn-sm btn-garis btn-kotak !min-h-[32px]"
								>
									+ Tambah paragraf
								</button>
							</div>
							{#each form.profil.uraian_lengkap as _, i}
								<div class="flex items-start gap-1.5">
									<textarea rows="3" bind:value={form.profil.uraian_lengkap[i]} oninput={tandaiUbah} class="flex-1 rounded-xl border border-[#b9ae9c] p-2.5 text-xs"></textarea>
									<button
										type="button"
										onclick={() => {
											form.profil.uraian_lengkap = form.profil.uraian_lengkap.filter((_, idx) => idx !== i);
											tandaiUbah();
										}}
										class="btn btn-sm btn-garis btn-kotak !min-h-[38px] !px-2.5 !text-xs !text-[#b42318]"
									>
										Hapus
									</button>
								</div>
							{/each}
						</div>

						<!-- 4 Layanan -->
						<div class="space-y-3 border-t border-[#e4dbc9] pt-4">
							<div class="flex items-center justify-between">
								<h3 class="text-sm font-bold">Kartu Layanan Cabang</h3>
								<button
									type="button"
									onclick={() => {
										form.profil.layanan = [
											...form.profil.layanan,
											{ nomor: nomorUrutBaru(form.profil.layanan), judul: '', deskripsi: '' }
										];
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
											<button
												type="button"
												onclick={() => {
													form.profil.layanan = form.profil.layanan.filter((_, idx) => idx !== i);
													tandaiUbah();
												}}
												class="btn btn-sm btn-garis btn-kotak !min-h-[38px] !px-2.5 !text-xs !text-[#b42318]"
											>
												Hapus
											</button>
										</div>
										<textarea rows="2" bind:value={form.profil.layanan[i]!.deskripsi} placeholder="Penjelasan singkat" oninput={tandaiUbah} class="w-full rounded-lg border border-[#b9ae9c] p-2.5 text-xs"></textarea>
									</div>
								{/each}
							</div>
						</div>

						<!-- Banner Sambutan -->
						<div class="space-y-4 border-t border-[#e4dbc9] pt-4">
							<h3 class="text-sm font-bold">Banner Sambutan Amanah Cabang</h3>
							<InputGambar
								label="Foto Sambutan Amanah Cabang (opsional)"
								bantu="Kosongkan untuk menampilkan lambang Qiraati."
								value={form.profil.sambutan_foto_url}
								onchange={(v) => {
									form.profil.sambutan_foto_url = v;
									tandaiUbah();
								}}
							/>
							<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
								<label class="block space-y-1 sm:col-span-2">
									<span class="text-xs font-bold">Label atas sambutan</span>
									<input type="text" bind:value={form.profil.sambutan_label} oninput={tandaiUbah} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
								</label>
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

						<!-- Visi, Misi & Sejarah Singkat -->
						<div class="space-y-4 border-t border-[#e4dbc9] pt-4">
							<h3 class="text-sm font-bold">Visi, Misi &amp; Sejarah Singkat Qiraati</h3>
							<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
								<label class="block space-y-1">
									<span class="text-xs font-bold">Kode Induk</span>
									<input type="text" bind:value={form.profil.kode_cabang} oninput={tandaiUbah} class="angka min-h-[40px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Label Visi</span>
									<input type="text" bind:value={form.profil.label_visi} oninput={tandaiUbah} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Label Misi</span>
									<input type="text" bind:value={form.profil.label_misi} oninput={tandaiUbah} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
								</label>
							</div>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Isi Visi Qiraati</span>
								<input type="text" bind:value={form.profil.visi} oninput={tandaiUbah} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] px-3 text-sm" />
							</label>
							<div class="space-y-2">
								<div class="flex items-center justify-between">
									<span class="text-xs font-bold">Daftar Misi</span>
									<button
										type="button"
										onclick={() => {
											form.profil.misi = [...form.profil.misi, ''];
											tandaiUbah();
										}}
										class="btn btn-sm btn-garis btn-kotak !min-h-[32px]"
									>
										+ Tambah misi
									</button>
								</div>
								{#each form.profil.misi as _, i}
									<div class="flex gap-1.5">
										<input type="text" bind:value={form.profil.misi[i]} oninput={tandaiUbah} class="min-h-[38px] flex-1 rounded-xl border border-[#b9ae9c] px-3 text-xs" />
										<button
											type="button"
											onclick={() => {
												form.profil.misi = form.profil.misi.filter((_, idx) => idx !== i);
												tandaiUbah();
											}}
											class="btn btn-sm btn-garis btn-kotak !min-h-[38px] !px-2.5 !text-xs !text-[#b42318]"
										>
											Hapus
										</button>
									</div>
								{/each}
							</div>
							<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
								<label class="block space-y-1">
									<span class="text-xs font-bold">Label seksi Sejarah</span>
									<input type="text" bind:value={form.profil.sejarah_label} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Judul seksi Sejarah</span>
									<input type="text" bind:value={form.profil.sejarah_judul} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs font-bold" />
								</label>
							</div>
							<div class="space-y-2">
								<div class="flex items-center justify-between">
									<span class="text-xs font-bold">Paragraf Sejarah &amp; Sanad Qiraati</span>
									<button
										type="button"
										onclick={() => {
											form.profil.sejarah_singkat = [...form.profil.sejarah_singkat, ''];
											tandaiUbah();
										}}
										class="btn btn-sm btn-garis btn-kotak !min-h-[32px]"
									>
										+ Tambah paragraf
									</button>
								</div>
								{#each form.profil.sejarah_singkat as _, i}
									<div class="flex items-start gap-1.5">
										<textarea rows="3" bind:value={form.profil.sejarah_singkat[i]} oninput={tandaiUbah} class="flex-1 rounded-xl border border-[#b9ae9c] p-2.5 text-xs"></textarea>
										<button
											type="button"
											onclick={() => {
												form.profil.sejarah_singkat = form.profil.sejarah_singkat.filter((_, idx) => idx !== i);
												tandaiUbah();
											}}
											class="btn btn-sm btn-garis btn-kotak !min-h-[38px] !px-2.5 !text-xs !text-[#b42318]"
										>
											Hapus
										</button>
									</div>
								{/each}
							</div>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Catatan sumber sejarah (bawah kotak sejarah)</span>
								<input type="text" bind:value={form.profil.sejarah_catatan} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
							</label>
						</div>

						<!-- Lima Pilar Program Qiraati -->
						<div class="space-y-3 border-t border-[#e4dbc9] pt-4">
							<div class="flex items-center justify-between">
								<h3 class="text-sm font-bold">Lima Pilar Program Qiraati</h3>
								<button
									type="button"
									onclick={() => {
										const no = nomorUrutBaru(form.profil.pilar);
										form.profil.pilar = [
											...form.profil.pilar,
											{ nomor: no, singkatan: '', nama: '', tahap: `Pilar ${Number(no)}`, sasaran: '', ringkasan: '', uraian: '' }
										];
										tandaiUbah();
									}}
									class="btn btn-sm btn-garis btn-kotak !min-h-[34px]"
								>
									+ Tambah pilar
								</button>
							</div>
							<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
								<label class="block space-y-1">
									<span class="text-xs font-bold">Label atas Lima Pilar (/profil)</span>
									<input type="text" bind:value={form.profil.pilar_label} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Judul Lima Pilar (/profil)</span>
									<input type="text" bind:value={form.profil.pilar_judul} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs font-bold" />
								</label>
							</div>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Subjudul Lima Pilar (/profil)</span>
								<textarea rows="2" bind:value={form.profil.pilar_subjudul} oninput={tandaiUbah} class="w-full rounded-xl border border-[#b9ae9c] p-2.5 text-xs"></textarea>
							</label>
							{#each form.profil.pilar as _, i}
								<div class="space-y-2 rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] p-3.5">
									<div class="grid grid-cols-1 gap-2 sm:grid-cols-[64px_82px_96px_1fr_1fr_auto]">
										<input type="text" bind:value={form.profil.pilar[i]!.nomor} placeholder="No" oninput={tandaiUbah} class="angka min-h-[38px] rounded-lg border border-[#b9ae9c] px-2 text-xs font-bold" />
										<input type="text" bind:value={form.profil.pilar[i]!.singkatan} placeholder="Kode" oninput={tandaiUbah} class="min-h-[38px] rounded-lg border border-[#b9ae9c] px-2 text-xs font-bold" />
										<input type="text" bind:value={form.profil.pilar[i]!.tahap} placeholder="Pilar X" oninput={tandaiUbah} class="min-h-[38px] rounded-lg border border-[#b9ae9c] px-2 text-xs" />
										<input type="text" bind:value={form.profil.pilar[i]!.nama} placeholder="Nama pilar" oninput={tandaiUbah} class="min-h-[38px] rounded-lg border border-[#b9ae9c] px-2.5 text-xs font-bold" />
										<input type="text" bind:value={form.profil.pilar[i]!.sasaran} placeholder="Sasaran usia/jenjang" oninput={tandaiUbah} class="min-h-[38px] rounded-lg border border-[#b9ae9c] px-2.5 text-xs" />
										<button
											type="button"
											onclick={() => {
												form.profil.pilar = form.profil.pilar.filter((_, idx) => idx !== i);
												tandaiUbah();
											}}
											class="btn btn-sm btn-garis btn-kotak !min-h-[38px] !px-2.5 !text-xs !text-[#b42318]"
										>
											Hapus
										</button>
									</div>
									<textarea rows="2" bind:value={form.profil.pilar[i]!.ringkasan} placeholder="Ringkasan di Beranda" oninput={tandaiUbah} class="w-full rounded-lg border border-[#b9ae9c] p-2.5 text-xs"></textarea>
									<textarea rows="3" bind:value={form.profil.pilar[i]!.uraian} placeholder="Uraian lengkap di halaman Profil" oninput={tandaiUbah} class="w-full rounded-lg border border-[#b9ae9c] p-2.5 text-xs"></textarea>
								</div>
							{/each}
						</div>

						<!-- LPD (Lembaga Pembinaan Dewasa) -->
						<div class="space-y-3 border-t border-[#e4dbc9] pt-4">
							<div class="flex items-center justify-between">
								<h3 class="text-sm font-bold">LPD (Lembaga Pembinaan Dewasa)</h3>
								<button
									type="button"
									onclick={() => {
										form.profil.lpd.poin = [...form.profil.lpd.poin, ''];
										tandaiUbah();
									}}
									class="btn btn-sm btn-garis btn-kotak !min-h-[32px]"
								>
									+ Tambah poin LPD
								</button>
							</div>
							<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
								<label class="block space-y-1">
									<span class="text-xs font-bold">Label atas</span>
									<input type="text" bind:value={form.profil.lpd.label} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Judul LPD</span>
									<input type="text" bind:value={form.profil.lpd.judul} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs font-bold" />
								</label>
							</div>
							<textarea rows="2" bind:value={form.profil.lpd.ringkasan} oninput={tandaiUbah} class="w-full rounded-xl border border-[#b9ae9c] p-2.5 text-xs"></textarea>
							<div class="space-y-2">
								{#each form.profil.lpd.poin as _, i}
									<div class="flex gap-1.5">
										<input type="text" bind:value={form.profil.lpd.poin[i]} oninput={tandaiUbah} class="min-h-[38px] flex-1 rounded-xl border border-[#b9ae9c] px-3 text-xs" />
										<button
											type="button"
											onclick={() => {
												form.profil.lpd.poin = form.profil.lpd.poin.filter((_, idx) => idx !== i);
												tandaiUbah();
											}}
											class="btn btn-sm btn-garis btn-kotak !min-h-[38px] !px-2.5 !text-xs !text-[#b42318]"
										>
											Hapus
										</button>
									</div>
								{/each}
							</div>
						</div>

						<!-- Empat Amanah Koordinator Cabang -->
						<div class="space-y-3 border-t border-[#e4dbc9] pt-4">
							<div class="flex items-center justify-between">
								<h3 class="text-sm font-bold">Empat Amanah Koordinator Cabang (tampil di Profil)</h3>
								<button
									type="button"
									onclick={() => {
										form.profil.pengurus = [...form.profil.pengurus, { jabatan: '', nama: '', tugas: '' }];
										tandaiUbah();
									}}
									class="btn btn-sm btn-garis btn-kotak !min-h-[34px]"
								>
									+ Tambah amanah
								</button>
							</div>
							<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
								<label class="block space-y-1">
									<span class="text-xs font-bold">Judul seksi Empat Amanah</span>
									<input type="text" bind:value={form.profil.amanah_judul} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs font-bold" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Judul blok Kontak Sekretariat</span>
									<input type="text" bind:value={form.profil.kontak_judul} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs font-bold" />
								</label>
							</div>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Penjelasan seksi Empat Amanah</span>
								<textarea rows="2" bind:value={form.profil.amanah_subjudul} oninput={tandaiUbah} class="w-full rounded-xl border border-[#b9ae9c] p-2.5 text-xs"></textarea>
							</label>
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

						<!-- Daftar 15 Koordinator Kecamatan (Korcam) -->
						<div class="space-y-3 border-t border-[#e4dbc9] pt-4">
							<div class="flex items-center justify-between">
								<h3 class="text-sm font-bold">Koordinator Kecamatan (Korcam)</h3>
								<button
									type="button"
									onclick={() => {
										form.profil.korcam = [...form.profil.korcam, { kode: '', nama: '' }];
										tandaiUbah();
									}}
									class="btn btn-sm btn-garis btn-kotak !min-h-[34px]"
								>
									+ Tambah Korcam
								</button>
							</div>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Judul seksi Korcam</span>
								<input type="text" bind:value={form.profil.korcam_judul} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs font-bold" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Penjelasan seksi Korcam</span>
								<textarea rows="2" bind:value={form.profil.korcam_subjudul} oninput={tandaiUbah} class="w-full rounded-xl border border-[#b9ae9c] p-2.5 text-xs"></textarea>
							</label>
							<div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
								{#each form.profil.korcam as _, i}
									<div class="flex gap-1.5">
										<input type="text" bind:value={form.profil.korcam[i]!.kode} placeholder="01.04.xx" oninput={tandaiUbah} class="angka min-h-[38px] w-24 rounded-lg border border-[#b9ae9c] px-2 text-xs font-bold" />
										<input type="text" bind:value={form.profil.korcam[i]!.nama} placeholder="Kecamatan" oninput={tandaiUbah} class="min-h-[38px] flex-1 rounded-lg border border-[#b9ae9c] px-2 text-xs" />
										<button
											type="button"
											aria-label="Hapus Korcam"
											onclick={() => {
												form.profil.korcam = form.profil.korcam.filter((_, idx) => idx !== i);
												tandaiUbah();
											}}
											class="btn btn-sm btn-garis btn-kotak !min-h-[38px] !px-2 !text-xs !text-[#b42318]"
										>
											Hapus
										</button>
									</div>
								{/each}
							</div>
						</div>
					</section>

				<!-- ============================================================
				     MENU 4: SAKELAR BAGIAN, JUDUL SEKSI, KOMPONEN, FOOTER, FAQ & APLIKASI
				     ============================================================ -->
				{:else if menuAktif === 'bagian'}
					<section class="space-y-6 rounded-3xl border border-[#e4dbc9] bg-white p-5 sm:p-6">
						<div>
							<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">Sakelar Bagian, Judul Seksi, Komponen, FAQ &amp; Aplikasi</h2>
							<p class="mt-0.5 text-xs text-[#4f5b6d]">
								Aktifkan atau sembunyikan bagian beranda dan lencana footer, serta sunting seluruh teks komponen, footer, FAQ, dan panduan aplikasi guru.
							</p>
						</div>

						<!-- Sakelar Bagian Aktif -->
						<div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
							{#each [
								['kartu_hari_ini', 'Kartu Kalender (Hero)'],
								['pita_berjalan', 'Tulisan Bergerak (Pita Berjalan)'],
								['profil', 'Tentang Qiraati & 5 Pilar Program'],
								['sambutan', 'Banner Sambutan Koordinator'],
								['agenda_dokumentasi', 'Informasi: Agenda & Dokumentasi'],
								['artikel', 'Artikel & Panduan'],
								['faq', 'Pertanyaan Umum (FAQ)'],
								['ajakan_aplikasi', 'Banner Pasang iQiraati'],
								['lencana_pengunjung', 'Lencana Pengunjung di Footer']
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

						<!-- Teks Komponen Beranda: Tentang Qiraati & Lima Pilar -->
						<div class="space-y-3 border-t border-[#e4dbc9] pt-4">
							<h3 class="text-sm font-bold text-[#1a2332]">Teks Komponen Tentang Qiraati &amp; Lima Pilar (Beranda)</h3>
							<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
								<label class="block space-y-1">
									<span class="text-xs font-bold">Label atas (mis. Tentang Qiraati)</span>
									<input type="text" bind:value={form.teks_bagian.pilar_beranda_label} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Tautan kanan Lima Pilar Beranda</span>
									<input type="text" bind:value={form.teks_bagian.pilar_beranda_tautan} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Judul Lima Pilar Beranda</span>
									<input type="text" bind:value={form.teks_bagian.pilar_beranda_judul} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Sorotan miring Lima Pilar Beranda</span>
									<input type="text" bind:value={form.teks_bagian.pilar_beranda_sorotan} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Awalan blok LPD (Beranda)</span>
									<input type="text" bind:value={form.teks_bagian.pilar_lpd_awalan} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Tautan LPD (Beranda)</span>
									<input type="text" bind:value={form.teks_bagian.pilar_lpd_tautan} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
							</div>
						</div>

						<!-- Judul Seksi Agenda, Artikel, FAQ & Footer -->
						<div class="space-y-3 border-t border-[#e4dbc9] pt-4">
							<h3 class="text-sm font-bold text-[#1a2332]">Judul &amp; Label Seksi Agenda, Artikel, FAQ, dan Footer</h3>
							<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
								<label class="block space-y-1 sm:col-span-2">
									<span class="text-xs font-bold">Label atas seksi Informasi (Agenda &amp; Dokumentasi)</span>
									<input type="text" bind:value={form.teks_bagian.kabar_label} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Judul seksi Agenda &amp; Dokumentasi</span>
									<input type="text" bind:value={form.teks_bagian.kabar_judul} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Sorotan miring Agenda &amp; Dokumentasi</span>
									<input type="text" bind:value={form.teks_bagian.kabar_sorotan} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1 sm:col-span-2">
									<span class="text-xs font-bold">Subjudul seksi Agenda &amp; Dokumentasi</span>
									<input type="text" bind:value={form.teks_bagian.kabar_subjudul} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Label tab Agenda</span>
									<input type="text" bind:value={form.teks_bagian.tab_agenda_label} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Label tab Dokumentasi</span>
									<input type="text" bind:value={form.teks_bagian.tab_dokumentasi_label} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Tautan Kalender lengkap</span>
									<input type="text" bind:value={form.teks_bagian.tautan_kalender_lengkap} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Tautan Semua album</span>
									<input type="text" bind:value={form.teks_bagian.tautan_semua_album} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Label atas Artikel</span>
									<input type="text" bind:value={form.teks_bagian.artikel_label} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Tautan Semua artikel</span>
									<input type="text" bind:value={form.teks_bagian.tautan_semua_artikel} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Judul seksi Artikel</span>
									<input type="text" bind:value={form.teks_bagian.artikel_judul} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Sorotan miring Artikel</span>
									<input type="text" bind:value={form.teks_bagian.artikel_sorotan} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1 sm:col-span-2">
									<span class="text-xs font-bold">Subjudul seksi Artikel</span>
									<input type="text" bind:value={form.teks_bagian.artikel_subjudul} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Label bawah kartu Artikel</span>
									<input type="text" bind:value={form.teks_bagian.label_kartu_artikel} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Teks baca pada kartu Artikel</span>
									<input type="text" bind:value={form.teks_bagian.label_baca_artikel} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Label atas FAQ</span>
									<input type="text" bind:value={form.teks_bagian.faq_label} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Judul FAQ</span>
									<input type="text" bind:value={form.teks_bagian.faq_judul} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Sorotan miring FAQ</span>
									<input type="text" bind:value={form.teks_bagian.faq_sorotan} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Judul kolom Footer 1 (Layanan)</span>
									<input type="text" bind:value={form.teks_bagian.footer_kolom_layanan} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Judul kolom Footer 2 (Tautan)</span>
									<input type="text" bind:value={form.teks_bagian.footer_kolom_tautan} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Judul kolom Footer 3 (Kontak)</span>
									<input type="text" bind:value={form.teks_bagian.footer_kolom_kontak} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Tautan jadwal di Footer</span>
									<input type="text" bind:value={form.teks_bagian.footer_tautan_jadwal} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Tombol Google Maps di Footer</span>
									<input type="text" bind:value={form.teks_bagian.footer_tombol_maps} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1 sm:col-span-2">
									<span class="text-xs font-bold">Teks sebelah logo Bakafrawi di Footer (kosongkan jika hanya ingin logo)</span>
									<input type="text" bind:value={form.teks_bagian.footer_kredit_label} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
							</div>
						</div>

						<!-- Info Ajakan Aplikasi & Modal Pasang -->
						<div class="space-y-3 border-t border-[#e4dbc9] pt-4">
							<h3 class="text-sm font-bold">Teks Banner &amp; Jendela Pasang Aplikasi Guru</h3>
							<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
								<label class="block space-y-1">
									<span class="text-xs font-bold">Label atas banner aplikasi</span>
									<input type="text" bind:value={form.aplikasi.label} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Label atas jendela (modal) aplikasi</span>
									<input type="text" bind:value={form.aplikasi.label_modal} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Judul banner aplikasi</span>
									<input type="text" bind:value={form.aplikasi.judul} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Sorotan miring banner aplikasi</span>
									<input type="text" bind:value={form.aplikasi.judul_sorotan} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Judul jendela (modal) aplikasi</span>
									<input type="text" bind:value={form.aplikasi.judul_modal} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Catatan status Play Store</span>
									<input type="text" bind:value={form.aplikasi.status_playstore} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] px-3 text-xs" />
								</label>
							</div>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Penjelasan singkat di banner</span>
								<textarea rows="2" bind:value={form.aplikasi.deskripsi} oninput={tandaiUbah} class="w-full rounded-xl border border-[#b9ae9c] p-3 text-xs"></textarea>
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Penjelasan di jendela (modal) aplikasi</span>
								<textarea rows="2" bind:value={form.aplikasi.deskripsi_modal} oninput={tandaiUbah} class="w-full rounded-xl border border-[#b9ae9c] p-3 text-xs"></textarea>
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Catatan bawah panduan pasang</span>
								<textarea rows="2" bind:value={form.aplikasi.catatan_bawah} oninput={tandaiUbah} class="w-full rounded-xl border border-[#b9ae9c] p-3 text-xs"></textarea>
							</label>

							<!-- Daftar Manfaat, Langkah Android & Langkah iPhone -->
							<div class="space-y-2 pt-1">
								<div class="flex items-center justify-between">
									<span class="text-xs font-bold">Poin Manfaat Aplikasi</span>
									<button
										type="button"
										onclick={() => {
											form.aplikasi.manfaat = [...form.aplikasi.manfaat, ''];
											tandaiUbah();
										}}
										class="btn btn-sm btn-garis btn-kotak !min-h-[30px]"
									>
										+ Tambah poin
									</button>
								</div>
								{#each form.aplikasi.manfaat as _, i}
									<div class="flex gap-1.5">
										<input type="text" bind:value={form.aplikasi.manfaat[i]} oninput={tandaiUbah} class="min-h-[36px] flex-1 rounded-xl border border-[#b9ae9c] px-3 text-xs" />
										<button
											type="button"
											onclick={() => {
												form.aplikasi.manfaat = form.aplikasi.manfaat.filter((_, idx) => idx !== i);
												tandaiUbah();
											}}
											class="btn btn-sm btn-garis btn-kotak !min-h-[36px] !px-2.5 !text-xs !text-[#b42318]"
										>
											Hapus
										</button>
									</div>
								{/each}
							</div>

							<div class="grid grid-cols-1 gap-4 pt-1 md:grid-cols-2">
								<div class="space-y-2">
									<div class="flex items-center justify-between">
										<span class="text-xs font-bold">Langkah Pasang Android</span>
										<button
											type="button"
											onclick={() => {
												form.aplikasi.langkah_android = [...form.aplikasi.langkah_android, ''];
												tandaiUbah();
											}}
											class="btn btn-sm btn-garis btn-kotak !min-h-[30px]"
										>
											+ Tambah
										</button>
									</div>
									{#each form.aplikasi.langkah_android as _, i}
										<div class="flex gap-1.5">
											<input type="text" bind:value={form.aplikasi.langkah_android[i]} oninput={tandaiUbah} class="min-h-[36px] flex-1 rounded-xl border border-[#b9ae9c] px-3 text-xs" />
											<button
												type="button"
												onclick={() => {
													form.aplikasi.langkah_android = form.aplikasi.langkah_android.filter((_, idx) => idx !== i);
													tandaiUbah();
												}}
												class="btn btn-sm btn-garis btn-kotak !min-h-[36px] !px-2.5 !text-xs !text-[#b42318]"
											>
												Hapus
											</button>
										</div>
									{/each}
								</div>

								<div class="space-y-2">
									<div class="flex items-center justify-between">
										<span class="text-xs font-bold">Langkah Pasang iPhone</span>
										<button
											type="button"
											onclick={() => {
												form.aplikasi.langkah_iphone = [...form.aplikasi.langkah_iphone, ''];
												tandaiUbah();
											}}
											class="btn btn-sm btn-garis btn-kotak !min-h-[30px]"
										>
											+ Tambah
										</button>
									</div>
									{#each form.aplikasi.langkah_iphone as _, i}
										<div class="flex gap-1.5">
											<input type="text" bind:value={form.aplikasi.langkah_iphone[i]} oninput={tandaiUbah} class="min-h-[36px] flex-1 rounded-xl border border-[#b9ae9c] px-3 text-xs" />
											<button
												type="button"
												onclick={() => {
													form.aplikasi.langkah_iphone = form.aplikasi.langkah_iphone.filter((_, idx) => idx !== i);
													tandaiUbah();
												}}
												class="btn btn-sm btn-garis btn-kotak !min-h-[36px] !px-2.5 !text-xs !text-[#b42318]"
											>
												Hapus
											</button>
										</div>
									{/each}
								</div>
							</div>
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
				     MENU 4B: HALAMAN KALENDER, DOKUMENTASI, ARTIKEL & KEBIJAKAN PRIVASI
				     ============================================================ -->
				{:else if menuAktif === 'halaman'}
					<section class="space-y-6 rounded-3xl border border-[#e4dbc9] bg-white p-5 sm:p-6">
						<div>
							<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">Teks Halaman Kalender, Dokumentasi, Artikel &amp; Privasi</h2>
							<p class="mt-0.5 text-xs text-[#4f5b6d]">
								Sunting judul, pengantar, dan uraian pada setiap halaman sub-menu di situs cabang.
							</p>
						</div>

						<!-- Halaman Kalender -->
						<div class="space-y-3 rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] p-4">
							<h3 class="text-sm font-bold text-[#1a2332]">Halaman Kalender (/kalender)</h3>
							<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
								<label class="block space-y-1">
									<span class="text-xs font-bold">Label atas</span>
									<input type="text" bind:value={form.halaman_lain.kalender.label} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Judul halaman</span>
									<input type="text" bind:value={form.halaman_lain.kalender.judul} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-xs font-bold" />
								</label>
							</div>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Pengantar halaman</span>
								<textarea rows="2" bind:value={form.halaman_lain.kalender.subjudul} oninput={tandaiUbah} class="w-full rounded-xl border border-[#b9ae9c] bg-white p-2.5 text-xs"></textarea>
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Judul kartu samping Aplikasi Guru</span>
								<input type="text" bind:value={form.halaman_lain.kalender.kartu_aplikasi_judul} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-xs font-bold" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Isi kartu samping Aplikasi Guru</span>
								<textarea rows="2" bind:value={form.halaman_lain.kalender.kartu_aplikasi_isi} oninput={tandaiUbah} class="w-full rounded-xl border border-[#b9ae9c] bg-white p-2.5 text-xs"></textarea>
							</label>
						</div>

						<!-- Halaman Dokumentasi & Artikel -->
						<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
							<div class="space-y-3 rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] p-4">
								<h3 class="text-sm font-bold text-[#1a2332]">Halaman Dokumentasi (/dokumentasi)</h3>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Label atas</span>
									<input type="text" bind:value={form.halaman_lain.dokumentasi.label} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Judul halaman</span>
									<input type="text" bind:value={form.halaman_lain.dokumentasi.judul} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-xs font-bold" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Pengantar halaman</span>
									<textarea rows="2" bind:value={form.halaman_lain.dokumentasi.subjudul} oninput={tandaiUbah} class="w-full rounded-xl border border-[#b9ae9c] bg-white p-2.5 text-xs"></textarea>
								</label>
							</div>

							<div class="space-y-3 rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] p-4">
								<h3 class="text-sm font-bold text-[#1a2332]">Halaman Artikel (/artikel)</h3>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Label atas</span>
									<input type="text" bind:value={form.halaman_lain.artikel.label} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-xs" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Judul halaman</span>
									<input type="text" bind:value={form.halaman_lain.artikel.judul} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-xs font-bold" />
								</label>
								<label class="block space-y-1">
									<span class="text-xs font-bold">Pengantar halaman</span>
									<textarea rows="2" bind:value={form.halaman_lain.artikel.subjudul} oninput={tandaiUbah} class="w-full rounded-xl border border-[#b9ae9c] bg-white p-2.5 text-xs"></textarea>
								</label>
							</div>
						</div>

						<!-- Halaman Kebijakan Privasi -->
						<div class="space-y-3 rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] p-4">
							<div class="flex items-center justify-between">
								<h3 class="text-sm font-bold text-[#1a2332]">Halaman Kebijakan Privasi (/kebijakan-privasi)</h3>
								<button
									type="button"
									onclick={() => {
										form.halaman_lain.kebijakan_privasi.bagian = [
											...form.halaman_lain.kebijakan_privasi.bagian,
											{ judul: '', isi: '' }
										];
										tandaiUbah();
									}}
									class="btn btn-sm btn-garis btn-kotak !min-h-[32px]"
								>
									+ Tambah pasal
								</button>
							</div>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Judul halaman</span>
								<input type="text" bind:value={form.halaman_lain.kebijakan_privasi.judul} oninput={tandaiUbah} class="min-h-[38px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-xs font-bold" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Pengantar halaman</span>
								<textarea rows="2" bind:value={form.halaman_lain.kebijakan_privasi.subjudul} oninput={tandaiUbah} class="w-full rounded-xl border border-[#b9ae9c] bg-white p-2.5 text-xs"></textarea>
							</label>
							<div class="space-y-2.5">
								{#each form.halaman_lain.kebijakan_privasi.bagian as _, i}
									<div class="space-y-2 rounded-xl border border-[#e4dbc9] bg-white p-3">
										<div class="flex gap-2">
											<input type="text" bind:value={form.halaman_lain.kebijakan_privasi.bagian[i]!.judul} placeholder="Judul pasal" oninput={tandaiUbah} class="min-h-[36px] flex-1 rounded-lg border border-[#b9ae9c] px-2.5 text-xs font-bold" />
											<button
												type="button"
												onclick={() => {
													form.halaman_lain.kebijakan_privasi.bagian = form.halaman_lain.kebijakan_privasi.bagian.filter((_, idx) => idx !== i);
													tandaiUbah();
												}}
												class="btn btn-sm btn-garis btn-kotak !min-h-[36px] !px-2.5 !text-xs !text-[#b42318]"
											>
												Hapus
											</button>
										</div>
										<textarea rows="3" bind:value={form.halaman_lain.kebijakan_privasi.bagian[i]!.isi} placeholder="Isi uraian" oninput={tandaiUbah} class="w-full rounded-lg border border-[#b9ae9c] p-2.5 text-xs"></textarea>
									</div>
								{/each}
							</div>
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
									Kalender dipakai bersama oleh situs cabang dan aplikasi iQiraati (hanya Agenda Umum &amp; Agenda Korcam, tanpa libur nasional).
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
								<div class="angka mt-1 text-[#4f5b6d]">Hari ini: {pratinjauHijri.teks}, {pasaranHariIni}</div>
							</div>
						</div>

						<form onsubmit={simpanAgendaBaru} class="grid grid-cols-1 gap-3 rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] p-4 sm:grid-cols-2">
							<label class="block space-y-1 sm:col-span-2">
								<span class="text-xs font-bold">Judul kegiatan</span>
								<input type="text" bind:value={agendaBaru.judul} required placeholder="Contoh: MMQ Guru Korcam Waru" class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm" />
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
								<span class="text-xs font-bold">Kategori agenda</span>
								<select bind:value={agendaBaru.jenis} class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm">
									<option value="umum">Agenda Umum (Cabang)</option>
									<option value="korcam">Agenda Korcam (Khataman, MMQ Korcam, dll.)</option>
								</select>
							</label>
							{#if agendaBaru.jenis === 'korcam'}
								<label class="block space-y-1 sm:col-span-2">
									<span class="text-xs font-bold">Nama Korcam penyelenggara (opsional)</span>
									<input type="text" bind:value={agendaBaru.korcam} placeholder="Contoh: Waru, Taman, Sedati" class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm" />
								</label>
							{/if}
							<label class="block space-y-1">
								<span class="text-xs font-bold">Tempat</span>
								<input type="text" bind:value={agendaBaru.tempat} placeholder="Aula cabang / lokasi Korcam" class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm" />
							</label>
							<label class="block space-y-1">
								<span class="text-xs font-bold">Peserta</span>
								<input type="text" bind:value={agendaBaru.peserta} placeholder="Semua guru / santri" class="min-h-[40px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm" />
							</label>
							{#if galatAgenda}
								<p class="text-xs font-bold text-[#b42318] sm:col-span-2">{galatAgenda}</p>
							{/if}
							<div class="sm:col-span-2">
								<button type="submit" disabled={sedangSimpan} class="btn btn-md btn-gelap btn-kotak">Simpan kegiatan</button>
							</div>
						</form>

						<div class="divide-y divide-[#e4dbc9]">
							{#each situs.agenda as a (a.id)}
								<div class="flex flex-wrap items-center justify-between gap-2 py-3 text-xs sm:text-sm">
									<div class="flex flex-wrap items-center gap-2">
										<span
											class="rounded-full px-2.5 py-0.5 text-[11px] font-bold {a.jenis === 'korcam'
												? 'bg-[#1a2332]/10 text-[#1a2332]'
												: 'bg-[#f2e5d3] text-[#7d4e21]'}"
										>
											{labelJenisAgenda(a.jenis, a.korcam)}
										</span>
										<span class="font-bold text-[#1a2332]">{a.judul}</span>
										<span class="angka text-[#4f5b6d]">{a.mulai}{a.akhir && a.akhir !== a.mulai ? ` sampai ${a.akhir}` : ''}</span>
									</div>
									<button type="button" onclick={() => mintaHapusAgenda(a)} class="btn btn-sm btn-garis btn-kotak !min-h-[34px] !text-xs !text-[#b42318]">
										Hapus
									</button>
								</div>
							{:else}
								<p class="py-3 text-xs text-[#4f5b6d]">
									{situs.teksKosong('agenda', 'Belum ada kegiatan. Isi formulir di atas untuk menambah yang pertama.')}
								</p>
							{/each}
						</div>
					</section>

				<!-- ============================================================
				     MENU 6: ARTIKEL & PANDUAN (GAYA ALMANSHUR.ID + TIPTAP)
				     ============================================================ -->
				{:else if menuAktif === 'artikel'}
					<KelolaArtikelAdmin onPesan={beriKabar} />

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
								folder="album"
								value={albumBaru.sampulUrl}
								onchange={(v) => (albumBaru.sampulUrl = v)}
							/>
							<button type="submit" disabled={sedangSimpan} class="btn btn-md btn-gelap btn-kotak">Simpan album</button>
						</form>

						<div class="divide-y divide-[#e4dbc9]">
							{#each situs.album as alb (alb.slug)}
								<div class="flex flex-wrap items-center justify-between gap-2 py-3 text-xs sm:text-sm">
									<div>
										<span class="font-bold text-[#1a2332]">{alb.judul}</span>
										<span class="ml-2 text-[#4f5b6d]">({alb.kategori}, {labelJumlahFoto(alb)})</span>
									</div>
									<button type="button" onclick={() => mintaHapusAlbum(alb)} class="btn btn-sm btn-garis btn-kotak !min-h-[34px] !text-xs !text-[#b42318]">
										Hapus
									</button>
								</div>
							{:else}
								<p class="py-3 text-xs text-[#4f5b6d]">
									{situs.teksKosong('album', 'Belum ada album. Isi formulir di atas untuk menambah yang pertama.')}
								</p>
							{/each}
						</div>
					</section>
				{/if}
			</div>

			<!-- Navigasi Bawah HP (sembunyi khusus di layar Tanda Waqaf agar bilah alat mushaf leluasa) -->
			{#if tampilNavBawahHp}
				<nav
					aria-label="Navigasi cepat amanah di ponsel"
					class="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[#e4dbc9] bg-white shadow-[0_-6px_20px_-12px_rgba(26,35,50,0.22)] lg:hidden"
				>
					<button
						type="button"
						onclick={() => mintaPindahMenu('waqaf')}
						class="relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-[#4f5b6d]"
					>
						<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
							<path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
						</svg>
						<span>Waqaf{jumlahDrafWaqaf > 0 ? ` (${jumlahDrafWaqaf})` : ''}</span>
					</button>

					<button
						type="button"
						onclick={() => mintaPindahMenu('kalender')}
						aria-current={menuAktif === 'kalender' ? 'page' : undefined}
						class="relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 text-[11px] font-bold {menuAktif === 'kalender'
							? 'text-[#7d4e21]'
							: 'text-[#4f5b6d]'}"
					>
						{#if menuAktif === 'kalender'}
							<span class="absolute inset-x-4 top-0 h-[3px] rounded-b bg-[#c58f5c]" aria-hidden="true"></span>
						{/if}
						<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<rect x="3" y="4" width="18" height="18" rx="2" />
							<line x1="16" y1="2" x2="16" y2="6" />
							<line x1="8" y1="2" x2="8" y2="6" />
							<line x1="3" y1="10" x2="21" y2="10" />
						</svg>
						<span>Kalender</span>
					</button>

					<button
						type="button"
						onclick={() => mintaPindahMenu('hero')}
						aria-current={menuAktif === 'hero' || menuAktif === 'identitas' || menuAktif === 'profil' || menuAktif === 'bagian' || menuAktif === 'halaman'
							? 'page'
							: undefined}
						class="relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 text-[11px] font-bold {menuAktif === 'hero' || menuAktif === 'identitas' || menuAktif === 'profil' || menuAktif === 'bagian' || menuAktif === 'halaman'
							? 'text-[#7d4e21]'
							: 'text-[#4f5b6d]'}"
					>
						{#if menuAktif === 'hero' || menuAktif === 'identitas' || menuAktif === 'profil' || menuAktif === 'bagian' || menuAktif === 'halaman'}
							<span class="absolute inset-x-4 top-0 h-[3px] rounded-b bg-[#c58f5c]" aria-hidden="true"></span>
						{/if}
						<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<rect x="3" y="3" width="18" height="18" rx="2" />
							<line x1="3" y1="9" x2="21" y2="9" />
							<line x1="9" y1="21" x2="9" y2="9" />
						</svg>
						<span>Isi Web</span>
					</button>

					<button
						type="button"
						onclick={() => (menuHpTerbuka = true)}
						aria-expanded={menuHpTerbuka}
						class="relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-[#4f5b6d]"
					>
						<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<line x1="4" y1="6" x2="20" y2="6" />
							<line x1="4" y1="12" x2="20" y2="12" />
							<line x1="4" y1="18" x2="20" y2="18" />
						</svg>
						<span>Lainnya</span>
					</button>
				</nav>
			{/if}
		</div>
	</div>

	<!-- Laci Menu Lengkap HP & Tablet -->
	{#if menuHpTerbuka}
		<div
			role="dialog"
			aria-modal="true"
			aria-label="Semua menu amanah"
			class="fixed inset-0 z-[95] flex lg:hidden"
		>
			<button
				type="button"
				aria-label="Tutup laci menu"
				onclick={() => (menuHpTerbuka = false)}
				class="fixed inset-0 border-0 bg-[#0b1019]/60 p-0"
			></button>
			<div class="relative z-10 flex h-full w-[min(300px,86vw)] flex-col bg-[#141c28] text-[#f7f2ea] shadow-2xl">
				<div class="flex items-center justify-between border-b border-white/10 px-4 py-4">
					<div class="flex items-center gap-2.5">
						<img src="/img/logo-sm.png" alt="Logo Qiraati" width="32" height="32" class="h-8 w-8 object-contain" />
						<div>
							<div class="font-serif-judul text-sm font-bold text-white">Amanah Cabang</div>
							<div class="text-[11px] text-[#e5bc91]">{alamatSitus(situs.pengaturan.identitas.domain)}</div>
						</div>
					</div>
					<button
						type="button"
						aria-label="Tutup menu"
						onclick={() => (menuHpTerbuka = false)}
						class="btn btn-ikon btn-kaca !h-9 !min-h-[36px] !w-9"
					>
						<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
							<line x1="6" y1="6" x2="18" y2="18" />
							<line x1="18" y1="6" x2="6" y2="18" />
						</svg>
					</button>
				</div>

				<nav aria-label="Daftar menu amanah" class="flex-1 space-y-5 overflow-y-auto px-3 py-4">
					{#each KELOMPOK_MENU as grup}
						<div>
							<div class="mb-1.5 px-2.5 text-[11px] font-bold tracking-wider text-[#e5bc91]/85 uppercase">
								{grup.judul}
							</div>
							<ul class="m-0 list-none space-y-1 p-0">
								{#each grup.item as item}
									<li>
										<button
											type="button"
											onclick={() => mintaPindahMenu(item.id)}
											class="flex min-h-[42px] w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-[13px] font-semibold transition {menuAktif === item.id
												? 'bg-[#c58f5c] font-bold text-[#161008]'
												: 'text-[#cdd4df] hover:bg-white/10 hover:text-white'}"
										>
											<span class="truncate">{item.label}</span>
											{#if item.id === 'waqaf' && jumlahDrafWaqaf > 0}
												<span class="angka rounded-full bg-[#141c28] px-2 py-0.5 text-[10px] font-bold text-[#f7f2ea]">
													{jumlahDrafWaqaf}
												</span>
											{/if}
										</button>
									</li>
								{/each}
							</ul>
						</div>
					{/each}
				</nav>

				<div class="space-y-2 border-t border-white/10 p-4">
					<a href="/app/kalender" class="btn btn-sm btn-kaca btn-kotak w-full">Kalender Guru</a>
					<button type="button" onclick={mintaKeluar} class="btn btn-sm btn-kaca btn-kotak w-full">
						Keluar
					</button>
				</div>
			</div>
		</div>
	{/if}

	<!-- Dialog Peringatan 3 Pilihan Saat Ada Draf Tanda Waqaf Belum Terbit -->
	{#if tujuanTertunda}
		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby="judul-dialog-draf-pindah"
			class="fixed inset-0 z-[105] flex items-end justify-center sm:items-center sm:p-4"
		>
			<button
				type="button"
				aria-label="Tetap di Tanda Waqaf"
				onclick={() => (tujuanTertunda = null)}
				class="fixed inset-0 border-0 bg-[#0b1019]/60 p-0"
			></button>
			<div class="relative z-10 w-full max-w-lg space-y-4 rounded-t-3xl border border-[#e4dbc9] bg-white p-5 pb-7 shadow-2xl sm:rounded-3xl sm:p-6">
				<div class="flex items-start justify-between gap-3">
					<h3 id="judul-dialog-draf-pindah" class="font-serif-judul text-lg font-semibold text-[#1a2332]">
						Draf tanda waqaf belum diterbitkan
					</h3>
					<button
						type="button"
						aria-label="Tetap di halaman ini"
						onclick={() => (tujuanTertunda = null)}
						class="btn btn-ikon btn-garis !h-9 !min-h-[36px] !w-9"
					>
						<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
							<line x1="6" y1="6" x2="18" y2="18" />
							<line x1="18" y1="6" x2="6" y2="18" />
						</svg>
					</button>
				</div>

				<p class="text-xs leading-relaxed text-[#4f5b6d] sm:text-sm">
					Masih ada <strong class="text-[#1a2332]">{jumlahDrafWaqaf} perubahan tanda waqaf</strong> yang belum diterbitkan. Selama belum diterbitkan, guru belum menerimanya dan Ammu belum mengambil perubahan tersebut.
				</p>

				<div class="flex flex-col gap-2 pt-1 sm:flex-row sm:flex-wrap sm:justify-end">
					<button
						type="button"
						onclick={() => selesaikanTujuanTertunda('terbitkan')}
						class="btn btn-sm btn-gelap btn-kotak"
					>
						Terbitkan sekarang
					</button>
					<button
						type="button"
						onclick={() => selesaikanTujuanTertunda('simpan_draf')}
						class="btn btn-sm btn-tembaga btn-kotak"
					>
						Simpan draf dulu
					</button>
					<button
						type="button"
						onclick={() => selesaikanTujuanTertunda('abaikan')}
						class="btn btn-sm btn-garis btn-kotak !text-[#b42318]"
					>
						Abaikan perubahan
					</button>
				</div>
			</div>
		</div>
	{/if}

	<!-- Dialog Konfirmasi Hapus Agenda, Hapus Album & Kembalikan Bawaan -->
	{#if konfirmasi}
		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby="judul-konfirmasi-admin"
			class="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4"
		>
			<button
				type="button"
				aria-label="Tutup konfirmasi"
				onclick={() => (konfirmasi = null)}
				class="fixed inset-0 border-0 bg-[#0b1019]/60 p-0"
			></button>
			<div class="relative z-10 w-full max-w-md space-y-4 rounded-t-3xl border border-[#e4dbc9] bg-white p-5 pb-7 shadow-2xl sm:rounded-3xl sm:p-6">
				<h3 id="judul-konfirmasi-admin" class="font-serif-judul text-lg font-semibold text-[#1a2332]">
					{konfirmasi.judul}
				</h3>
				<p class="text-xs leading-relaxed text-[#4f5b6d] sm:text-sm">{konfirmasi.isi}</p>
				<div class="flex flex-wrap justify-end gap-2">
					<button
						type="button"
						onclick={() => (konfirmasi = null)}
						class="btn btn-sm btn-garis btn-kotak"
					>
						Batal
					</button>
					<button
						type="button"
						onclick={jalankanKonfirmasi}
						class="btn btn-sm btn-garis btn-kotak !border-[#b42318] !text-[#b42318]"
					>
						{konfirmasi.tombol}
					</button>
				</div>
			</div>
		</div>
	{/if}
{/if}
