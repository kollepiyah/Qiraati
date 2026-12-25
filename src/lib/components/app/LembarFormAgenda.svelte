<script lang="ts">
	// Lembar bawah tambah/edit Agenda Umum & Agenda Korcam langsung di dalam /app/kalender.
	import { untrack } from 'svelte';
	import type { AgendaItem, JenisAgenda } from '#lib/data/konten';
	import { situs } from '#lib/stores/situs.svelte';
	import { tutupDenganKembali } from '#lib/stores/langkahKembali.svelte';

	interface Props {
		terbuka: boolean;
		agendaEdit: AgendaItem | null;
		tanggalBawaan: string;
		daftarKorcam: string[];
		onTutup: () => void;
		onSelesai: (pesan: string) => void;
	}

	let { terbuka, agendaEdit, tanggalBawaan, daftarKorcam, onTutup, onSelesai }: Props = $props();

	tutupDenganKembali(
		() => terbuka,
		() => onTutup()
	);

	let judul = $state('');
	let jenis = $state<JenisAgenda>('umum');
	let korcam = $state('');
	let mulai = $state('');
	let akhir = $state('');
	let jam = $state('');
	let tempat = $state('');
	let peserta = $state('');
	let catatan = $state('');
	let galat = $state('');
	let sedangSimpan = $state(false);

	// Diisi ulang hanya saat lembar dibuka: muat ulang data di latar tidak boleh menimpa ketikan
	$effect(() => {
		if (terbuka) untrack(isiForm);
	});

	function isiForm() {
		galat = '';
		sedangSimpan = false;
		if (agendaEdit) {
			judul = agendaEdit.judul;
			jenis = agendaEdit.jenis;
			korcam = agendaEdit.korcam || '';
			mulai = agendaEdit.mulai;
			akhir = agendaEdit.akhir || agendaEdit.mulai;
			jam = agendaEdit.jam || '';
			tempat = agendaEdit.tempat || '';
			peserta = agendaEdit.peserta || '';
			catatan = agendaEdit.catatan || '';
		} else {
			judul = '';
			jenis = 'umum';
			korcam = daftarKorcam[0] || 'Waru';
			mulai = tanggalBawaan;
			akhir = tanggalBawaan;
			jam = '08.00-12.00';
			tempat = '';
			peserta = '';
			catatan = '';
		}
	}

	function ubahMulai(tglBaru: string) {
		mulai = tglBaru;
		if (!akhir || akhir < tglBaru) akhir = tglBaru;
	}

	async function simpan(e: SubmitEvent) {
		e.preventDefault();
		galat = '';
		const judulBersih = judul.trim();
		if (!judulBersih) {
			galat = 'Judul kegiatan wajib diisi.';
			return;
		}
		if (!mulai) {
			galat = 'Tanggal mulai wajib diisi.';
			return;
		}
		const akhirFinal = akhir || mulai;
		if (akhirFinal < mulai) {
			galat = 'Tanggal selesai tidak boleh sebelum tanggal mulai.';
			return;
		}
		const korcamFinal = jenis === 'korcam' ? korcam.trim() : '';
		if (jenis === 'korcam' && !korcamFinal) {
			galat = 'Pilih atau isi nama Korcam penyelenggara.';
			return;
		}

		const item: AgendaItem = {
			id: agendaEdit?.id || `${jenis === 'korcam' ? 'kc' : 'u'}-${Date.now()}`,
			judul: judulBersih,
			jenis,
			korcam: jenis === 'korcam' ? korcamFinal : undefined,
			mulai,
			akhir: akhirFinal,
			jam: jam.trim(),
			tempat: tempat.trim(),
			peserta: peserta.trim(),
			catatan: catatan.trim()
		};

		sedangSimpan = true;
		try {
			const res = await situs.simpanSatuAgenda(item);
			if (!res.ok && res.galat) {
				galat = res.galat;
				return;
			}
			const pesan = agendaEdit
				? `Agenda diperbarui${res.tersinkron ? ' ke Supabase' : ''}.`
				: `Agenda ditambahkan${res.tersinkron ? ' ke Supabase' : ''}.`;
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
		aria-label={agendaEdit ? 'Edit agenda kegiatan' : 'Tambah agenda kegiatan'}
		tabindex="-1"
		class="app-lapis app-lapis-tengah z-[60] flex items-end justify-center sm:items-center sm:p-4"
	>
		<button
			type="button"
			aria-label="Tutup form agenda"
			onclick={onTutup}
			class="absolute inset-0 border-0 p-0"
			style="background-color: var(--app-sheet-backdrop);"
		></button>

		<div
			class="relative z-10 flex max-h-[88dvh] w-full max-w-[540px] flex-col overflow-hidden rounded-t-[24px] sm:rounded-[24px]"
			style="background-color: var(--app-sheet-bg); border: 1px solid var(--app-accent-border);"
		>
			<div
				class="flex items-center justify-between gap-2 px-4 py-3"
				style="border-bottom: 1px solid var(--app-line);"
			>
				<h2 class="font-serif-judul m-0 text-[17px] font-bold" style="color: var(--app-ink);">
					{agendaEdit ? 'Edit Agenda' : 'Tambah Agenda'}
				</h2>
				<button
					type="button"
					onclick={onTutup}
					aria-label="Tutup form"
					class="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full text-lg"
					style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-ink);"
				>
					&times;
				</button>
			</div>

			<form
				onsubmit={simpan}
				class="flex-1 space-y-3 overflow-y-auto px-4 py-3.5"
				style="padding-bottom: calc(1.25rem + var(--aman-lembar));"
			>
				<!-- Jenis Agenda: hanya Agenda Umum & Agenda Korcam -->
				<div>
					<span class="mb-1.5 block text-[12px] font-bold" style="color: var(--app-muted);">
						Jenis Agenda
					</span>
					<div
						role="group"
						aria-label="Jenis agenda"
						class="grid grid-cols-2 gap-1.5 rounded-[12px] p-1"
						style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line);"
					>
						<button
							type="button"
							aria-pressed={jenis === 'umum'}
							onclick={() => (jenis = 'umum')}
							class="min-h-[38px] rounded-[9px] text-[12.5px] font-bold"
							style="background-color: {jenis === 'umum'
								? 'var(--app-accent)'
								: 'transparent'}; color: {jenis === 'umum'
								? 'var(--app-accent-btn-ink)'
								: 'var(--app-muted)'};"
						>
							Agenda Umum
						</button>
						<button
							type="button"
							aria-pressed={jenis === 'korcam'}
							onclick={() => {
								jenis = 'korcam';
								if (!korcam) korcam = daftarKorcam[0] || 'Waru';
							}}
							class="min-h-[38px] rounded-[9px] text-[12.5px] font-bold"
							style="background-color: {jenis === 'korcam'
								? 'var(--app-accent)'
								: 'transparent'}; color: {jenis === 'korcam'
								? 'var(--app-accent-btn-ink)'
								: 'var(--app-muted)'};"
						>
							Agenda Korcam
						</button>
					</div>
				</div>

				{#if jenis === 'korcam'}
					<label class="block space-y-1">
						<span class="text-[12px] font-bold" style="color: var(--app-muted);">Korcam</span>
						<select
							bind:value={korcam}
							class="min-h-[42px] w-full rounded-[11px] px-3 text-[13.5px] font-semibold outline-none"
							style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
						>
							{#each daftarKorcam as kc (kc)}
								<option value={kc} style="background-color: #1b2433; color: #f7f2ea;">
									Korcam {kc}
								</option>
							{/each}
						</select>
					</label>
				{/if}

				<label class="block space-y-1">
					<span class="text-[12px] font-bold" style="color: var(--app-muted);">Judul kegiatan</span>
					<input
						type="text"
						required
						bind:value={judul}
						placeholder="Contoh: MMQ Guru Qiraati Korcam Waru"
						class="min-h-[42px] w-full rounded-[11px] px-3 text-[13.5px] outline-none"
						style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
					/>
				</label>

				<div class="grid grid-cols-2 gap-2.5">
					<label class="block space-y-1">
						<span class="text-[12px] font-bold" style="color: var(--app-muted);">Tanggal mulai</span>
						<input
							type="date"
							required
							value={mulai}
							oninput={(e) => ubahMulai((e.currentTarget as HTMLInputElement).value)}
							class="angka min-h-[42px] w-full rounded-[11px] px-2.5 text-[13px] outline-none"
							style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
						/>
					</label>
					<label class="block space-y-1">
						<span class="text-[12px] font-bold" style="color: var(--app-muted);">Tanggal selesai</span>
						<input
							type="date"
							min={mulai}
							bind:value={akhir}
							class="angka min-h-[42px] w-full rounded-[11px] px-2.5 text-[13px] outline-none"
							style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
						/>
					</label>
				</div>

				<div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
					<label class="block space-y-1">
						<span class="text-[12px] font-bold" style="color: var(--app-muted);">Jam (opsional)</span>
						<input
							type="text"
							bind:value={jam}
							placeholder="08.00-11.30"
							class="angka min-h-[42px] w-full rounded-[11px] px-3 text-[13.5px] outline-none"
							style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
						/>
					</label>
					<label class="block space-y-1">
						<span class="text-[12px] font-bold" style="color: var(--app-muted);">Tempat</span>
						<input
							type="text"
							bind:value={tempat}
							placeholder="Sekretariat / aula kegiatan"
							class="min-h-[42px] w-full rounded-[11px] px-3 text-[13.5px] outline-none"
							style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
						/>
					</label>
				</div>

				<label class="block space-y-1">
					<span class="text-[12px] font-bold" style="color: var(--app-muted);">Peserta</span>
					<input
						type="text"
						bind:value={peserta}
						placeholder="Kepala lembaga & guru bersyahadah"
						class="min-h-[42px] w-full rounded-[11px] px-3 text-[13.5px] outline-none"
						style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
					/>
				</label>

				<label class="block space-y-1">
					<span class="text-[12px] font-bold" style="color: var(--app-muted);">Catatan</span>
					<textarea
						rows="2"
						bind:value={catatan}
						placeholder="Perlengkapan atau keterangan tambahan..."
						class="w-full rounded-[11px] p-3 text-[13.5px] outline-none"
						style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
					></textarea>
				</label>

				{#if galat}
					<p role="alert" class="m-0 text-[12.5px] font-semibold text-rose-500">{galat}</p>
				{/if}

				<div class="flex gap-2 pt-1">
					<button
						type="button"
						onclick={onTutup}
						class="min-h-[44px] flex-1 rounded-[12px] text-[13px] font-bold"
						style="background-color: var(--app-surface); border: 1px solid var(--app-line); color: var(--app-ink);"
					>
						Batal
					</button>
					<button
						type="submit"
						disabled={sedangSimpan}
						class="min-h-[44px] flex-[1.6] rounded-[12px] text-[13.5px] font-bold disabled:opacity-50"
						style="background-color: var(--app-accent); color: var(--app-accent-btn-ink);"
					>
						{sedangSimpan ? 'Menyimpan…' : agendaEdit ? 'Simpan Perubahan' : 'Simpan Agenda'}
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}
