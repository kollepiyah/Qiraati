<script lang="ts">
	// Lapisan vektor tanda Waqaf, Washal, dan Ibtida' metode Ibu Sa'ad di atas gambar mushaf.
	// Mendukung mode baca pasif maupun mode edit interaktif (ketuk garis + pratinjau draft kotak kata).
	import {
		JENIS_TANDA,
		susunGarisTanda,
		type DraftGarisKotak,
		type GarisTanda,
		type TandaWaqaf
	} from '#lib/quran/waqaf';

	let {
		items = [],
		tampil = true,
		gelap = false,
		modeEdit = false,
		tandaTerpilihId = null,
		draftGaris = null,
		onPilihTanda
	}: {
		items?: TandaWaqaf[];
		tampil?: boolean;
		gelap?: boolean;
		modeEdit?: boolean;
		tandaTerpilihId?: string | null;
		draftGaris?: DraftGarisKotak | null;
		onPilihTanda?: (idGaris: string) => void;
	} = $props();

	const garisDaftar = $derived<GarisTanda[]>(tampil || modeEdit ? susunGarisTanda(items) : []);
	const tampilkanLapisan = $derived(
		((tampil || modeEdit) && garisDaftar.length > 0) || Boolean(modeEdit && draftGaris)
	);

	function warnaKiri(td: GarisTanda): string {
		const kunci = td.belah ? td.belah.kiri : td.jenis;
		return JENIS_TANDA[kunci].warna;
	}

	function warnaKanan(td: GarisTanda): string {
		const kunci = td.belah ? td.belah.kanan : td.jenis;
		return JENIS_TANDA[kunci].warna;
	}

	function labelKiri(td: GarisTanda): string {
		return td.belah ? JENIS_TANDA[td.belah.kiri].label : JENIS_TANDA[td.jenis].label;
	}

	function labelKanan(td: GarisTanda): string {
		return td.belah ? JENIS_TANDA[td.belah.kanan].label : '';
	}

	function rataKiri(td: GarisTanda): boolean {
		return JENIS_TANDA[td.jenis].rata === 'left';
	}

	function labelAriaGaris(td: GarisTanda): string {
		if (td.belah) {
			return `Pilih tanda ${JENIS_TANDA[td.belah.kiri].tombol} dan ${JENIS_TANDA[td.belah.kanan].tombol}`;
		}
		return `Pilih tanda ${JENIS_TANDA[td.jenis].tombol}`;
	}
</script>

{#if tampilkanLapisan}
	<div
		aria-hidden={modeEdit ? undefined : 'true'}
		class="q-lapisan pointer-events-none absolute inset-0 z-20 {gelap ? 'waqaf-gelap' : ''}"
	>
		{#each garisDaftar as td (td.id)}
			{#if modeEdit}
				<button
					type="button"
					aria-label={labelAriaGaris(td)}
					onclick={(e) => {
						e.stopPropagation();
						onPilihTanda?.(td.id);
					}}
					class="q-tanda q-tanda-edit pointer-events-auto cursor-pointer {td.belah
						? 'q-tanda-belah'
						: ''} {tandaTerpilihId === td.id ? 'q-tanda-pilih' : ''}"
					style:--q-warna={warnaKiri(td)}
					style:--q-warna2={warnaKanan(td)}
					style:left="{td.x1}%"
					style:width="{Math.max(2, td.x2 - td.x1)}%"
					style:top="{td.y}%"
				>
					<span class="q-dot-l"></span>
					<span class="q-garis"></span>
					<span class="q-dot-r"></span>
					{#if td.belah}
						<span class="q-lbl q-lbl-bl">{labelKiri(td)}</span>
						<span class="q-lbl q-lbl-br">{labelKanan(td)}</span>
					{:else}
						<span class="q-lbl {rataKiri(td) ? 'q-lbl-l' : 'q-lbl-r'}">
							{labelKiri(td)}
						</span>
					{/if}
				</button>
			{:else}
				<div
					class="q-tanda {td.belah ? 'q-tanda-belah' : ''}"
					style:--q-warna={warnaKiri(td)}
					style:--q-warna2={warnaKanan(td)}
					style:left="{td.x1}%"
					style:width="{Math.max(2, td.x2 - td.x1)}%"
					style:top="{td.y}%"
				>
					<span class="q-dot-l"></span>
					<span class="q-garis"></span>
					<span class="q-dot-r"></span>
					{#if td.belah}
						<span class="q-lbl q-lbl-bl">{labelKiri(td)}</span>
						<span class="q-lbl q-lbl-br">{labelKanan(td)}</span>
					{:else}
						<span class="q-lbl {rataKiri(td) ? 'q-lbl-l' : 'q-lbl-r'}">
							{labelKiri(td)}
						</span>
					{/if}
				</div>
			{/if}
		{/each}

		{#if modeEdit && draftGaris}
			<div
				aria-hidden="true"
				class="q-tanda q-tanda-draft"
				style:--q-warna="#f59e0b"
				style:--q-warna2="#f59e0b"
				style:left="{draftGaris.x1}%"
				style:width="{Math.max(2, draftGaris.x2 - draftGaris.x1)}%"
				style:top="{draftGaris.y}%"
			>
				<span class="q-dot-l"></span>
				<span class="q-garis"></span>
				<span class="q-dot-r"></span>
			</div>
		{/if}
	</div>
{/if}

<style>
	/* Lebar lapisan = lebar halaman mushaf; satuan cqw di bawah dihitung dari sini */
	.q-lapisan {
		container-type: inline-size;
	}

	/* Garis bertitik tipis tepat di bawah baris ayat agar tidak menutupi huruf dan harakat */
	.q-tanda {
		position: absolute;
		height: 8px;
		transform: translateY(-50%);
		display: flex;
		align-items: center;
	}

	.q-tanda-edit {
		height: 22px;
		min-height: 0;
		background: transparent;
		border: 0;
		padding: 0;
	}

	.q-tanda-edit .q-lbl {
		top: 13px;
	}

	.q-tanda-pilih {
		outline: 1.5px dashed #f59e0b;
		border-radius: 4px;
		background: rgba(245, 158, 11, 0.14);
	}

	.q-tanda-draft {
		opacity: 0.92;
	}

	.q-garis {
		flex: 1;
		height: 1.6px;
		background-color: var(--q-warna);
		display: block;
	}

	.q-dot-l,
	.q-dot-r {
		width: 4px;
		height: 4px;
		border-radius: 9999px;
		background-color: var(--q-warna);
		flex-shrink: 0;
	}

	.q-dot-r {
		background-color: var(--q-warna2, var(--q-warna));
	}

	/* Garis belah gabungan Waqaf di kiri dan Ibtida' di kanan pada kata yang sama */
	.q-tanda-belah .q-garis {
		background: linear-gradient(90deg, var(--q-warna) 0 50%, var(--q-warna2) 50% 100%);
	}

	.q-lbl {
		position: absolute;
		top: 6px;
		font-family: var(--font-sans);
		font-style: italic;
		font-size: 7px;
		font-weight: 700;
		line-height: 1;
		white-space: nowrap;
		color: #1a2332;
		opacity: 0.92;
		letter-spacing: 0.01em;
	}

	.waqaf-gelap .q-lbl {
		color: #f4efe6;
	}

	.q-lbl-l {
		left: 0;
	}

	.q-lbl-r {
		right: 0;
	}

	.q-lbl-bl {
		right: calc(50% + 3px);
	}

	.q-lbl-br {
		left: calc(50% + 3px);
	}

	@media (min-width: 600px) {
		.q-garis {
			height: 2px;
		}
		.q-dot-l,
		.q-dot-r {
			width: 5px;
			height: 5px;
		}
		.q-lbl {
			top: 7px;
			font-size: 9px;
		}
		.q-tanda-edit .q-lbl {
			top: 14px;
		}
	}

	/* Landscape: halaman selebar layar, jadi garis, titik, dan tulisan tanda ikut membesar (cqw).
	   Baris px pertama = cadangan untuk peramban lama. */
	@media (orientation: landscape) and (max-height: 600px),
		(orientation: landscape) and (pointer: coarse) {
		.q-garis {
			height: 2.2px;
			height: max(2.2px, 0.28cqw);
		}
		.q-dot-l,
		.q-dot-r {
			width: 5.5px;
			width: max(5.5px, 0.7cqw);
			height: 5.5px;
			height: max(5.5px, 0.7cqw);
		}
		.q-lbl {
			top: 8px;
			top: max(8px, 4px + 0.6cqw);
			font-size: 11px;
			font-size: max(11px, 1.4cqw);
		}
		.q-tanda-edit .q-lbl {
			top: 15px;
			top: max(15px, 11px + 0.6cqw);
		}
	}
</style>
