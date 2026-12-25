<script lang="ts">
	import { onMount } from 'svelte';
	import { browser } from '$app/env';
	import { QARI_BAWAAN, type QariItem } from '#lib/data/waqafBawaan';
	import {
		geserUrutan,
		muatQariLokal,
		simpanQariLokal,
		urlAudioContohQari,
		validasiQariBaru
	} from '#lib/utils/waqafAdmin';
	import { ambilSupabase, siapkanTulisAmanah } from '#lib/supabase/client';
	import {
		galatTanpaBaris,
		pesanGalatSupabase,
		qariDariBaris,
		qariKeBaris,
		type BarisQariDb
	} from '#lib/supabase/pemetaan';

	interface Props {
		onPesan: (teks: string, gagal?: boolean) => void;
	}

	let { onPesan }: Props = $props();

	let daftarQari = $state<QariItem[]>(structuredClone(QARI_BAWAAN));
	let namaBaru = $state('');
	let idFolderBaru = $state('');
	let galatTambah = $state('');
	let qariDiputar = $state<string | null>(null);
	let audioEl = $state<HTMLAudioElement | null>(null);
	let galatAudio = $state('');
	let sedangSimpan = $state(false);
	let konfirmasiHapus = $state<QariItem | null>(null);

	const jumlahAktif = $derived(daftarQari.filter((q) => q.aktif).length);

	onMount(() => {
		if (!browser) return;
		daftarQari = muatQariLokal();
		void muatQariSupabase();
	});

	async function muatQariSupabase() {
		const sb = ambilSupabase();
		if (!sb) return;
		try {
			const { data, error } = await sb
				.from('qari_murottal')
				.select('id, nama, aktif, bawaan, urutan')
				.order('urutan', { ascending: true });
			if (error || !data || data.length === 0) return;
			const hasil = (data as BarisQariDb[]).map(qariDariBaris);
			daftarQari = hasil;
			simpanQariLokal(hasil);
		} catch {
			// Tetap gunakan daftar lokal bila offline atau tabel belum siap
		}
	}

	/** Database dulu, baru layar. Mengembalikan true bila daftar benar-benar tersimpan. */
	async function simpanDaftar(baru: QariItem[], pesan: string, idDihapus = ''): Promise<boolean> {
		if (sedangSimpan) return false;
		sedangSimpan = true;
		try {
			const akses = await siapkanTulisAmanah();
			let galat = akses.jenis === 'galat' ? akses.galat : '';
			if (akses.jenis === 'siap') {
				const waktu = new Date().toISOString();
				const baris = baru.map((q, idx) => ({ ...qariKeBaris(q, idx), diperbarui_pada: waktu }));
				const { error } = await akses.sb.from('qari_murottal').upsert(baris);
				if (error) galat = pesanGalatSupabase(error);
				if (!galat && idDihapus) {
					const errHapus = galatTanpaBaris(
						await akses.sb.from('qari_murottal').delete().eq('id', idDihapus).select('id')
					);
					if (errHapus) galat = pesanGalatSupabase(errHapus);
				}
			}
			if (galat) {
				onPesan(`Daftar qari belum tersimpan: ${galat}`, true);
				return false;
			}
			daftarQari = baru;
			simpanQariLokal(baru);
			onPesan(pesan);
			return true;
		} finally {
			sedangSimpan = false;
		}
	}

	async function toggleAktif(id: string) {
		const target = daftarQari.find((q) => q.id === id);
		if (!target) return;
		if (target.aktif && jumlahAktif <= 1) {
			onPesan('Minimal satu qari harus tetap aktif agar murottal di aplikasi guru tetap berjalan.', true);
			return;
		}
		const baru = daftarQari.map((q) => (q.id === id ? { ...q, aktif: !q.aktif } : q));
		await simpanDaftar(
			baru,
			`${target.nama} ${target.aktif ? 'dinonaktifkan' : 'diaktifkan'} pada daftar murottal guru.`
		);
	}

	async function geserQari(idx: number, arah: -1 | 1) {
		const baru = geserUrutan(daftarQari, idx, arah);
		await simpanDaftar(baru, 'Urutan qari murottal diperbarui.');
	}

	async function tambahQari(e: SubmitEvent) {
		e.preventDefault();
		galatTambah = '';
		const hasil = validasiQariBaru(daftarQari, { id: idFolderBaru, nama: namaBaru });
		if (hasil.galat || !hasil.daftar) {
			galatTambah = hasil.galat || 'Data qari belum lengkap.';
			return;
		}
		const tersimpan = await simpanDaftar(
			hasil.daftar,
			`Qari "${namaBaru.trim()}" ditambahkan ke daftar murottal cabang.`
		);
		if (!tersimpan) return;
		namaBaru = '';
		idFolderBaru = '';
	}

	async function jalankanHapus() {
		const target = konfirmasiHapus;
		konfirmasiHapus = null;
		if (!target || target.bawaan) return;
		const id = target.id;
		const sisa = daftarQari.filter((q) => q.id !== id);
		if (sisa.filter((q) => q.aktif).length === 0 && sisa[0]) {
			sisa[0] = { ...sisa[0], aktif: true };
		}
		if (qariDiputar === id) hentikanAudio();
		await simpanDaftar(sisa, `Qari "${target.nama}" dihapus dari daftar.`, id);
	}

	function hentikanAudio() {
		if (audioEl) {
			audioEl.pause();
			audioEl.currentTime = 0;
		}
		qariDiputar = null;
	}

	async function ujiAudio(q: QariItem) {
		galatAudio = '';
		if (qariDiputar === q.id) {
			hentikanAudio();
			return;
		}
		const url = urlAudioContohQari(q.id);
		if (!url || !audioEl) return;
		qariDiputar = q.id;
		audioEl.src = url;
		try {
			await audioEl.play();
		} catch {
			qariDiputar = null;
			galatAudio = `Contoh suara untuk ${q.nama} belum bisa diputar saat ini. Periksa sambungan internet atau nama folder sumber audio.`;
		}
	}
</script>

<audio
	bind:this={audioEl}
	onended={() => (qariDiputar = null)}
	onerror={() => {
		if (qariDiputar) {
			galatAudio = 'Berkas suara contoh tidak ditemukan atau sambungan internet sedang terputus.';
			qariDiputar = null;
		}
	}}
	class="hidden"
></audio>

<section class="space-y-5 rounded-3xl border border-[#e4dbc9] bg-white p-5 sm:p-6">
	<div>
		<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">Daftar Qari Murottal</h2>
		<p class="mt-0.5 text-xs leading-relaxed text-[#4f5b6d] sm:text-sm">
			Atur qari yang tampil saat guru memutar bacaan ayat di aplikasi. Daftar awal memakai lima qari resmi yang sama dengan Ammu dan bersumber dari audio everyayah.com.
		</p>
	</div>

	{#if galatAudio}
		<div role="alert" class="rounded-2xl border border-[#b42318]/30 bg-[#fef2f2] px-4 py-3 text-xs font-semibold text-[#b42318]">
			{galatAudio}
		</div>
	{/if}

	<div class="divide-y divide-[#e4dbc9] overflow-hidden rounded-2xl border border-[#e4dbc9]">
		{#each daftarQari as q, idx (q.id)}
			<div class="flex flex-wrap items-center justify-between gap-3 bg-white p-4">
				<div class="min-w-0 flex-1 space-y-1">
					<div class="flex flex-wrap items-center gap-2">
						<span class="text-sm font-bold text-[#1a2332]">{q.nama}</span>
						{#if idx === 0 && q.aktif}
							<span class="rounded-full bg-[#f2e5d3] px-2.5 py-0.5 text-[11px] font-bold text-[#7d4e21]">
								Utama
							</span>
						{/if}
						<span
							class="rounded-full px-2.5 py-0.5 text-[11px] font-bold {q.aktif
								? 'bg-[#ecfdf5] text-[#1d6b43]'
								: 'bg-[#f3f4f6] text-[#4f5b6d]'}"
						>
							{q.aktif ? 'Aktif' : 'Nonaktif'}
						</span>
					</div>
					<div class="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#4f5b6d]">
						<span>Folder audio: {q.id}</span>
						<a
							href={urlAudioContohQari(q.id)}
							target="_blank"
							rel="noopener noreferrer"
							class="font-semibold text-[#7d4e21] underline"
						>
							Tautan contoh audio everyayah.com
						</a>
					</div>
				</div>

				<div class="flex flex-wrap items-center gap-1.5">
					<button
						type="button"
						onclick={() => ujiAudio(q)}
						class="btn btn-sm btn-kotak !min-h-[36px] !px-3 !text-xs {qariDiputar === q.id
							? 'btn-tembaga'
							: 'btn-garis'}"
					>
						{qariDiputar === q.id ? 'Hentikan' : 'Coba Suara'}
					</button>
					<button
						type="button"
						onclick={() => toggleAktif(q.id)}
						class="btn btn-sm btn-garis btn-kotak !min-h-[36px] !px-3 !text-xs"
					>
						{q.aktif ? 'Nonaktifkan' : 'Aktifkan'}
					</button>
					<button
						type="button"
						disabled={idx === 0}
						onclick={() => geserQari(idx, -1)}
						class="btn btn-sm btn-garis btn-kotak !min-h-[36px] !px-2.5 !text-xs"
					>
						Naik
					</button>
					<button
						type="button"
						disabled={idx === daftarQari.length - 1}
						onclick={() => geserQari(idx, 1)}
						class="btn btn-sm btn-garis btn-kotak !min-h-[36px] !px-2.5 !text-xs"
					>
						Turun
					</button>
					{#if !q.bawaan}
						<button
							type="button"
							onclick={() => (konfirmasiHapus = q)}
							class="btn btn-sm btn-garis btn-kotak !min-h-[36px] !px-2.5 !text-xs !text-[#b42318]"
						>
							Hapus
						</button>
					{/if}
				</div>
			</div>
		{/each}
	</div>

	<!-- Form Tambah Qari Tambahan -->
	<form
		onsubmit={tambahQari}
		class="space-y-3 rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] p-4"
	>
		<div class="text-sm font-bold text-[#1a2332]">Tambah Qari Murottal</div>
		<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
			<label class="block space-y-1">
				<span class="text-xs font-bold text-[#1a2332]">Nama qari yang tampil</span>
				<input
					type="text"
					bind:value={namaBaru}
					placeholder="Contoh: Muhammad Siddiq Al-Minshawi"
					required
					class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm text-[#1a2332]"
				/>
			</label>
			<label class="block space-y-1">
				<span class="text-xs font-bold text-[#1a2332]">Nama folder audio everyayah.com</span>
				<input
					type="text"
					bind:value={idFolderBaru}
					placeholder="Contoh: Minshawy_Murattal_128kbps"
					required
					class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm text-[#1a2332]"
				/>
			</label>
		</div>
		<p class="text-xs text-[#4f5b6d]">
			Gunakan nama folder persis dari katalog audio everyayah.com (huruf, angka, garis bawah, titik, atau tanda hubung).
		</p>
		{#if galatTambah}
			<p class="text-xs font-bold text-[#b42318]">{galatTambah}</p>
		{/if}
		<div>
			<button type="submit" disabled={sedangSimpan} class="btn btn-sm btn-gelap btn-kotak">Tambah Qari</button>
		</div>
	</form>
</section>

<!-- Dialog Konfirmasi Hapus Qari -->
{#if konfirmasiHapus}
	<div
		role="dialog"
		aria-modal="true"
		aria-labelledby="judul-hapus-qari"
		class="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4"
	>
		<button
			type="button"
			aria-label="Tutup konfirmasi"
			onclick={() => (konfirmasiHapus = null)}
			class="fixed inset-0 border-0 bg-[#0b1019]/60 p-0"
		></button>
		<div class="relative z-10 w-full max-w-md space-y-4 rounded-t-3xl border border-[#e4dbc9] bg-white p-5 pb-7 shadow-2xl sm:rounded-3xl sm:p-6">
			<h3 id="judul-hapus-qari" class="font-serif-judul text-lg font-semibold text-[#1a2332]">
				Hapus qari ini?
			</h3>
			<p class="text-xs leading-relaxed text-[#4f5b6d] sm:text-sm">
				<strong>{konfirmasiHapus.nama}</strong> hilang dari pilihan qari di aplikasi guru. Bila hanya ingin menyembunyikannya, pakai tombol Nonaktifkan.
			</p>
			<div class="flex flex-wrap justify-end gap-2">
				<button
					type="button"
					onclick={() => (konfirmasiHapus = null)}
					class="btn btn-sm btn-garis btn-kotak"
				>
					Batal
				</button>
				<button
					type="button"
					onclick={jalankanHapus}
					class="btn btn-sm btn-garis btn-kotak !border-[#b42318] !text-[#b42318]"
				>
					Hapus
				</button>
			</div>
		</div>
	</div>
{/if}
