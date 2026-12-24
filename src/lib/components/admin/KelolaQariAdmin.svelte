<script lang="ts">
	import { browser } from '$app/env';
	import { QARI_BAWAAN, type QariItem } from '#lib/data/waqafBawaan';
	import {
		geserUrutan,
		muatQariLokal,
		simpanQariLokal,
		urlAudioContohQari,
		validasiQariBaru
	} from '#lib/utils/waqafAdmin';

	interface Props {
		onPesan: (teks: string) => void;
	}

	let { onPesan }: Props = $props();

	let daftarQari = $state<QariItem[]>(structuredClone(QARI_BAWAAN));
	let namaBaru = $state('');
	let idFolderBaru = $state('');
	let galatTambah = $state('');
	let qariDiputar = $state<string | null>(null);
	let audioEl = $state<HTMLAudioElement | null>(null);
	let galatAudio = $state('');

	const jumlahAktif = $derived(daftarQari.filter((q) => q.aktif).length);

	$effect(() => {
		if (!browser) return;
		daftarQari = muatQariLokal();
	});

	function simpanDaftar(baru: QariItem[], pesan?: string) {
		daftarQari = baru;
		simpanQariLokal(baru);
		if (pesan) onPesan(pesan);
	}

	function toggleAktif(id: string) {
		const target = daftarQari.find((q) => q.id === id);
		if (!target) return;
		if (target.aktif && jumlahAktif <= 1) {
			onPesan('Minimal satu qari harus tetap aktif agar murottal di aplikasi guru tetap berjalan.');
			return;
		}
		const baru = daftarQari.map((q) => (q.id === id ? { ...q, aktif: !q.aktif } : q));
		simpanDaftar(
			baru,
			`${target.nama} ${target.aktif ? 'dinonaktifkan' : 'diaktifkan'} pada daftar murottal guru.`
		);
	}

	function geserQari(idx: number, arah: -1 | 1) {
		const baru = geserUrutan(daftarQari, idx, arah);
		simpanDaftar(baru, 'Urutan qari murottal diperbarui.');
	}

	function tambahQari(e: SubmitEvent) {
		e.preventDefault();
		galatTambah = '';
		const hasil = validasiQariBaru(daftarQari, { id: idFolderBaru, nama: namaBaru });
		if (hasil.galat || !hasil.daftar) {
			galatTambah = hasil.galat || 'Data qari belum lengkap.';
			return;
		}
		const namaSimpan = namaBaru.trim();
		namaBaru = '';
		idFolderBaru = '';
		simpanDaftar(hasil.daftar, `Qari "${namaSimpan}" ditambahkan ke daftar murottal cabang.`);
	}

	function hapusQari(id: string) {
		const target = daftarQari.find((q) => q.id === id);
		if (!target || target.bawaan) return;
		const sisa = daftarQari.filter((q) => q.id !== id);
		if (sisa.filter((q) => q.aktif).length === 0 && sisa[0]) {
			sisa[0] = { ...sisa[0], aktif: true };
		}
		if (qariDiputar === id) hentikanAudio();
		simpanDaftar(sisa, `Qari "${target.nama}" dihapus dari daftar.`);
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
							onclick={() => hapusQari(q.id)}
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
			<button type="submit" class="btn btn-sm btn-gelap btn-kotak">Tambah Qari</button>
		</div>
	</form>
</section>
