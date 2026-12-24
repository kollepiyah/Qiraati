<script lang="ts">
	// Lapisan vektor tanda Waqaf, Washal, dan Ibtida' metode Ibu Sa'ad di atas gambar mushaf.
	// Posisi memakai koordinat persen dari gambar agar tetap terkunci rapi di semua ukuran layar.
	import { JENIS_TANDA, susunGarisTanda, type GarisTanda, type TandaWaqaf } from '#lib/quran/waqaf';

	let {
		items = [],
		tampil = true,
		gelap = false
	}: {
		items?: TandaWaqaf[];
		tampil?: boolean;
		gelap?: boolean;
	} = $props();

	const garisDaftar = $derived<GarisTanda[]>(tampil ? susunGarisTanda(items) : []);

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
</script>

{#if tampil && garisDaftar.length > 0}
	<div
		aria-hidden="true"
		class="pointer-events-none absolute inset-0 z-20 {gelap ? 'waqaf-gelap' : ''}"
	>
		{#each garisDaftar as td (td.id)}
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
		{/each}
	</div>
{/if}

<style>
	/* Garis bertitik tipis tepat di bawah baris ayat agar tidak menutupi huruf dan harakat */
	.q-tanda {
		position: absolute;
		height: 8px;
		transform: translateY(-50%);
		display: flex;
		align-items: center;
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
	}
</style>
