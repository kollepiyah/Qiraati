<script lang="ts">
	import { browser } from '$app/env';
	import {
		PENGURUS_BAWAAN,
		type AkunPengurusItem,
		type PeranPengurus
	} from '#lib/data/waqafBawaan';
	import {
		muatPengurusLokal,
		simpanPengurusLokal,
		validasiPengurusBaru
	} from '#lib/utils/waqafAdmin';

	interface Props {
		onPesan: (teks: string) => void;
	}

	let { onPesan }: Props = $props();

	const DAFTAR_PERAN: PeranPengurus[] = [
		'Amanah Tashih',
		'Amanah Buku',
		'Amanah Metodologi',
		'Amanah Sekretaris',
		'Operator Cabang'
	];

	let daftarPengurus = $state<AkunPengurusItem[]>(structuredClone(PENGURUS_BAWAAN));
	let namaBaru = $state('');
	let surelBaru = $state('');
	let peranBaru = $state<PeranPengurus>('Amanah Tashih');
	let galatTambah = $state('');
	let konfirmasiCabut = $state<AkunPengurusItem | null>(null);

	$effect(() => {
		if (!browser) return;
		daftarPengurus = muatPengurusLokal();
	});

	function simpanDaftar(baru: AkunPengurusItem[], pesan: string) {
		daftarPengurus = baru;
		simpanPengurusLokal(baru);
		onPesan(pesan);
	}

	function tambahPengurus(e: SubmitEvent) {
		e.preventDefault();
		galatTambah = '';
		const res = validasiPengurusBaru(daftarPengurus, {
			nama: namaBaru,
			surel: surelBaru,
			peran: peranBaru
		});
		if (res.galat || !res.daftar) {
			galatTambah = res.galat || 'Periksa kembali data pengurus.';
			return;
		}
		const emailSimpan = surelBaru.trim().toLowerCase();
		namaBaru = '';
		surelBaru = '';
		simpanDaftar(res.daftar, `Undangan pengurus cabang dicatat untuk ${emailSimpan} (pratinjau lokal).`);
	}

	function ubahPeran(id: string, peran: PeranPengurus) {
		const target = daftarPengurus.find((p) => p.id === id);
		if (!target) return;
		const baru = daftarPengurus.map((p) => (p.id === id ? { ...p, peran } : p));
		simpanDaftar(baru, `Peran ${target.nama} diubah menjadi ${peran}.`);
	}

	function ubahStatus(id: string) {
		const target = daftarPengurus.find((p) => p.id === id);
		if (!target || target.akunSaya) return;
		const statusBaru: AkunPengurusItem['status'] =
			target.status === 'aktif' ? 'nonaktif' : 'aktif';
		const baru = daftarPengurus.map((p) => (p.id === id ? { ...p, status: statusBaru } : p));
		simpanDaftar(
			baru,
			`Akun ${target.nama} ${statusBaru === 'aktif' ? 'diaktifkan kembali' : 'dinonaktifkan'}.`
		);
	}

	function jalankanCabut() {
		if (!konfirmasiCabut) return;
		const target = konfirmasiCabut;
		konfirmasiCabut = null;
		const baru = daftarPengurus.filter((p) => p.id !== target.id);
		simpanDaftar(
			baru,
			target.status === 'menunggu'
				? `Undangan untuk ${target.surel} dibatalkan.`
				: `Akses pengurus ${target.nama} telah dicabut.`
		);
	}
</script>

<section class="space-y-5 rounded-3xl border border-[#e4dbc9] bg-white p-5 sm:p-6">
	<div>
		<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">Akun Pengurus Cabang</h2>
		<p class="mt-0.5 text-xs leading-relaxed text-[#4f5b6d] sm:text-sm">
			Kelola daftar pengurus yang berhak menyunting tanda waqaf, kalender kegiatan, dan isi situs cabang. Pada mode pratinjau lokal ini, perubahan tersimpan sementara di perangkat Anda.
		</p>
	</div>

	<div class="divide-y divide-[#e4dbc9] overflow-hidden rounded-2xl border border-[#e4dbc9]">
		{#each daftarPengurus as p (p.id)}
			<div class="flex flex-wrap items-center justify-between gap-3 bg-white p-4">
				<div class="min-w-0 flex-1 space-y-1">
					<div class="flex flex-wrap items-center gap-2">
						<span class="text-sm font-bold text-[#1a2332]">
							{p.nama}{p.akunSaya ? ' (akun Anda)' : ''}
						</span>
						<span
							class="rounded-full px-2.5 py-0.5 text-[11px] font-bold {p.status === 'aktif'
								? 'bg-[#ecfdf5] text-[#1d6b43]'
								: p.status === 'menunggu'
									? 'bg-[#f2e5d3] text-[#7d4e21]'
									: 'bg-[#f3f4f6] text-[#4f5b6d]'}"
						>
							{p.status === 'aktif'
								? 'Aktif'
								: p.status === 'menunggu'
									? 'Menunggu konfirmasi'
									: 'Nonaktif'}
						</span>
					</div>
					<div class="text-xs text-[#4f5b6d]">{p.surel}</div>
				</div>

				<div class="flex flex-wrap items-center gap-2">
					<label class="sr-only" for="peran-{p.id}">Peran {p.nama}</label>
					<select
						id="peran-{p.id}"
						value={p.peran}
						onchange={(e) => ubahPeran(p.id, (e.currentTarget as HTMLSelectElement).value as PeranPengurus)}
						class="min-h-[36px] rounded-xl border border-[#b9ae9c] bg-white px-2.5 text-xs font-bold text-[#1a2332]"
					>
						{#each DAFTAR_PERAN as peran}
							<option value={peran}>{peran}</option>
						{/each}
					</select>

					{#if p.akunSaya}
						<span class="text-xs text-[#4f5b6d]">Akun utama aktif</span>
					{:else}
						<button
							type="button"
							onclick={() => ubahStatus(p.id)}
							class="btn btn-sm btn-garis btn-kotak !min-h-[36px] !px-3 !text-xs"
						>
							{p.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}
						</button>
						<button
							type="button"
							onclick={() => (konfirmasiCabut = p)}
							class="btn btn-sm btn-garis btn-kotak !min-h-[36px] !px-3 !text-xs !text-[#b42318]"
						>
							{p.status === 'menunggu' ? 'Batalkan' : 'Cabut Akses'}
						</button>
					{/if}
				</div>
			</div>
		{/each}
	</div>

	<!-- Form Tambah Pengurus Cabang -->
	<form
		onsubmit={tambahPengurus}
		class="space-y-3 rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] p-4"
	>
		<div class="text-sm font-bold text-[#1a2332]">Tambah atau Undang Pengurus</div>
		<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
			<label class="block space-y-1">
				<span class="text-xs font-bold text-[#1a2332]">Nama lengkap</span>
				<input
					type="text"
					bind:value={namaBaru}
					placeholder="Contoh: Ustadz Ahmad"
					required
					class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm text-[#1a2332]"
				/>
			</label>
			<label class="block space-y-1">
				<span class="text-xs font-bold text-[#1a2332]">Alamat surel</span>
				<input
					type="email"
					bind:value={surelBaru}
					placeholder="pengurus2@qiraatisidoarjo.com"
					required
					class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm text-[#1a2332]"
				/>
			</label>
			<label class="block space-y-1">
				<span class="text-xs font-bold text-[#1a2332]">Peran di cabang</span>
				<select
					bind:value={peranBaru}
					class="min-h-[42px] w-full rounded-xl border border-[#b9ae9c] bg-white px-3 text-sm text-[#1a2332]"
				>
					{#each DAFTAR_PERAN as peran}
						<option value={peran}>{peran}</option>
					{/each}
				</select>
			</label>
		</div>
		{#if galatTambah}
			<p class="text-xs font-bold text-[#b42318]">{galatTambah}</p>
		{/if}
		<div>
			<button type="submit" class="btn btn-sm btn-gelap btn-kotak">Tambahkan Pengurus</button>
		</div>
	</form>
</section>

<!-- Dialog Konfirmasi Cabut Akses -->
{#if konfirmasiCabut}
	<div
		role="dialog"
		aria-modal="true"
		aria-labelledby="judul-cabut-pengurus"
		class="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4"
	>
		<button
			type="button"
			aria-label="Tutup konfirmasi"
			onclick={() => (konfirmasiCabut = null)}
			class="fixed inset-0 border-0 bg-[#0b1019]/60 p-0"
		></button>
		<div class="relative z-10 w-full max-w-md space-y-4 rounded-t-3xl border border-[#e4dbc9] bg-white p-5 pb-7 shadow-2xl sm:rounded-3xl sm:p-6">
			<h3 id="judul-cabut-pengurus" class="font-serif-judul text-lg font-semibold text-[#1a2332]">
				{konfirmasiCabut.status === 'menunggu' ? 'Batalkan undangan pengurus?' : 'Cabut akses pengurus ini?'}
			</h3>
			<p class="text-xs leading-relaxed text-[#4f5b6d] sm:text-sm">
				<strong>{konfirmasiCabut.nama}</strong> ({konfirmasiCabut.surel}) tidak akan lagi terdaftar di halaman pengurus cabang.
			</p>
			<div class="flex flex-wrap justify-end gap-2">
				<button
					type="button"
					onclick={() => (konfirmasiCabut = null)}
					class="btn btn-sm btn-garis btn-kotak"
				>
					Batal
				</button>
				<button
					type="button"
					onclick={jalankanCabut}
					class="btn btn-sm btn-garis btn-kotak !border-[#b42318] !text-[#b42318]"
				>
					{konfirmasiCabut.status === 'menunggu' ? 'Batalkan Undangan' : 'Cabut Akses'}
				</button>
			</div>
		</div>
	</div>
{/if}
