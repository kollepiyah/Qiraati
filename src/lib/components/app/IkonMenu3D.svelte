<script lang="ts">
	// Ikon 3D bergaya IkonIbadah Ammu untuk menu di Beranda iQiraati.
	// Setiap instance memakai id unik ($props.id) agar gradien SVG tidak bentrok.

	export type JenisIkonMenu3D =
		| 'quran'
		| 'sholat'
		| 'kalender'
		| 'tafsir'
		| 'artikel'
		| 'dokumentasi'
		| 'situs'
		| 'pengaturan';

	interface Props {
		jenis: JenisIkonMenu3D;
		ukuran?: number;
		class?: string;
	}

	let { jenis, ukuran = 54, class: kelasTambahan = '' }: Props = $props();

	const uid = $props.id();
</script>

<svg
	viewBox="0 0 48 48"
	width={ukuran}
	height={ukuran}
	class="block shrink-0 {kelasTambahan}"
	style="filter: var(--app-ikon-drop);"
	aria-hidden="true"
>
	<defs>
		<radialGradient id="{uid}-latar" cx="35%" cy="30%" r="75%">
			<stop offset="0" stop-color="var(--app-bola-1)" />
			<stop offset="1" stop-color="var(--app-bola-2)" />
		</radialGradient>
	</defs>
	<circle cx="24" cy="24" r="23" fill="url(#{uid}-latar)" stroke="var(--app-bola-ring)" stroke-width="0.9" />
	<ellipse cx="18" cy="12" rx="12" ry="6" fill="#fff" opacity="var(--app-bola-kilau)" />

	{#if jenis === 'quran'}
		<defs>
			<linearGradient id="{uid}-sampul" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#2f7d76" />
				<stop offset="1" stop-color="#144644" />
			</linearGradient>
			<linearGradient id="{uid}-kertas" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#fffbeb" />
				<stop offset="1" stop-color="#f2dfb7" />
			</linearGradient>
			<linearGradient id="{uid}-kayu" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#c26a26" />
				<stop offset="1" stop-color="#69310c" />
			</linearGradient>
			<linearGradient id="{uid}-pita" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#e5bc91" />
				<stop offset="1" stop-color="#b55233" />
			</linearGradient>
		</defs>
		<path d="M13 33 L24 38 L35 33 L33 36 L24 41 L15 36 Z" fill="url(#{uid}-kayu)" />
		<path d="M11 15 Q17 13 24 16 L24 34 Q17 31 11 33 Z" fill="url(#{uid}-sampul)" />
		<path d="M37 15 Q31 13 24 16 L24 34 Q31 31 37 33 Z" fill="url(#{uid}-sampul)" />
		<path d="M12.5 16 Q18 14.5 23.3 17 L23.3 32.3 Q18 30 12.5 31.6 Z" fill="url(#{uid}-kertas)" />
		<path d="M35.5 16 Q30 14.5 24.7 17 L24.7 32.3 Q30 30 35.5 31.6 Z" fill="url(#{uid}-kertas)" />
		<path d="M23.1 28.5 L24.9 28.5 L24.9 35.6 L24 34.4 L23.1 35.6 Z" fill="url(#{uid}-pita)" />
		<path d="M15 20 h6 M15 23 h6 M15 26 h6 M27 20 h6 M27 23 h6 M27 26 h6" stroke="#b08d57" stroke-width="0.95" stroke-linecap="round" />
	{:else if jenis === 'sholat'}
		<defs>
			<linearGradient id="{uid}-ring" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#e5bc91" />
				<stop offset="1" stop-color="#8c5523" />
			</linearGradient>
			<linearGradient id="{uid}-muka" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#ffffff" />
				<stop offset="1" stop-color="#ece4d6" />
			</linearGradient>
			<linearGradient id="{uid}-poros" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#fde68a" />
				<stop offset="1" stop-color="#b45309" />
			</linearGradient>
		</defs>
		<circle cx="24" cy="25" r="15" fill="url(#{uid}-ring)" />
		<path d="M13 18 A13.5 13.5 0 0 1 35 18" fill="none" stroke="#fff7e6" stroke-width="1" opacity="0.45" stroke-linecap="round" />
		<circle cx="24" cy="25" r="11.8" fill="url(#{uid}-muka)" />
		<g stroke="#7d4e21" stroke-width="1.35" stroke-linecap="round">
			<path d="M24 15.2 v2 M24 32.8 v2 M14.2 25 h2 M31.8 25 h2" />
		</g>
		<path d="M24 25 L24 18.4" stroke="#111827" stroke-width="1.9" stroke-linecap="round" />
		<path d="M24 25 L29.2 28.1" stroke="#b53b2b" stroke-width="1.7" stroke-linecap="round" />
		<circle cx="24" cy="25" r="2" fill="url(#{uid}-poros)" stroke="#111827" stroke-width="0.7" />
	{:else if jenis === 'kalender'}
		<defs>
			<linearGradient id="{uid}-kertas" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#ffffff" />
				<stop offset="1" stop-color="#e8decb" />
			</linearGradient>
			<linearGradient id="{uid}-kepala" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#df8956" />
				<stop offset="1" stop-color="#963f22" />
			</linearGradient>
			<linearGradient id="{uid}-ring" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#ffffff" />
				<stop offset="1" stop-color="#cbd5e1" />
			</linearGradient>
		</defs>
		<rect x="11.5" y="14" width="25" height="23" rx="4.5" fill="url(#{uid}-kertas)" />
		<path d="M11.5 18.5 a4.5 4.5 0 0 1 4.5 -4.5 h16 a4.5 4.5 0 0 1 4.5 4.5 v3.5 h-25 Z" fill="url(#{uid}-kepala)" />
		<rect x="16.8" y="10.8" width="2.8" height="6.2" rx="1.4" fill="url(#{uid}-ring)" />
		<rect x="28.4" y="10.8" width="2.8" height="6.2" rx="1.4" fill="url(#{uid}-ring)" />
		<path d="M18.6 28.4 l3.6 3.6 L30 24.4" fill="none" stroke="#1f3a52" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
		<line x1="16" y1="34" x2="32" y2="34" stroke="#c58f5c" stroke-width="1.5" stroke-linecap="round" />
		<circle cx="16" cy="34" r="1.4" fill="#7d4e21" />
		<circle cx="32" cy="34" r="1.4" fill="#7d4e21" />
	{:else if jenis === 'tafsir'}
		<defs>
			<linearGradient id="{uid}-sampul" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#2f7d76" />
				<stop offset="1" stop-color="#144644" />
			</linearGradient>
			<linearGradient id="{uid}-kertas" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#fffdf4" />
				<stop offset="1" stop-color="#efe0c2" />
			</linearGradient>
			<radialGradient id="{uid}-lensa" cx="35%" cy="30%" r="72%">
				<stop offset="0" stop-color="#ffffff" stop-opacity="0.95" />
				<stop offset="0.65" stop-color="#dceaf2" stop-opacity="0.82" />
				<stop offset="1" stop-color="#a7c4d4" stop-opacity="0.85" />
			</radialGradient>
			<linearGradient id="{uid}-gagang" x1="0" y1="0" x2="1" y2="1">
				<stop offset="0" stop-color="#e5bc91" />
				<stop offset="1" stop-color="#7d4e21" />
			</linearGradient>
			<linearGradient id="{uid}-bingkai" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#64748b" />
				<stop offset="1" stop-color="#1e293b" />
			</linearGradient>
		</defs>
		<path d="M9.5 16 Q16.5 14 23.5 17 L23.5 34 Q16.5 31 9.5 33 Z" fill="url(#{uid}-sampul)" />
		<path d="M37.5 16 Q30.5 14 23.5 17 L23.5 34 Q30.5 31 37.5 33 Z" fill="url(#{uid}-sampul)" />
		<path d="M11.2 17 Q17 15.5 22.8 18 L22.8 32 Q17 29.8 11.2 31.4 Z" fill="url(#{uid}-kertas)" />
		<path d="M35.8 17 Q30 15.5 24.2 18 L24.2 32 Q30 29.8 35.8 31.4 Z" fill="url(#{uid}-kertas)" />
		<path d="M13.5 21 h6 M13.5 24 h5.5 M13.5 27 h4.5" stroke="#b08d57" stroke-width="0.9" stroke-linecap="round" />
		<path d="M31.8 31.2 L36.6 36" stroke="url(#{uid}-gagang)" stroke-width="3.6" stroke-linecap="round" />
		<circle cx="27.2" cy="26.2" r="7.4" fill="url(#{uid}-bingkai)" />
		<circle cx="27.2" cy="26.2" r="5.6" fill="url(#{uid}-lensa)" />
		<path d="M24 23.6 A4 4 0 0 1 28.4 22.2" fill="none" stroke="#ffffff" stroke-width="1.35" stroke-linecap="round" opacity="0.9" />
	{:else if jenis === 'artikel'}
		<defs>
			<linearGradient id="{uid}-kertas" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#ffffff" />
				<stop offset="1" stop-color="#e8decb" />
			</linearGradient>
			<linearGradient id="{uid}-pena" x1="1" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#df8956" />
				<stop offset="1" stop-color="#8c3a1e" />
			</linearGradient>
		</defs>
		<path d="M12.5 13.6 a3 3 0 0 1 3 -3 h11.8 l7.2 7.2 v16.8 a3 3 0 0 1 -3 3 h-16 a3 3 0 0 1 -3 -3 Z" fill="url(#{uid}-kertas)" />
		<path d="M27.3 10.6 l7.2 7.2 h-5 a2.2 2.2 0 0 1 -2.2 -2.2 Z" fill="#cdbb9c" />
		<path d="M16.4 17.6 h7" stroke="#7d4e21" stroke-width="2.1" stroke-linecap="round" />
		<path d="M16.4 22.4 h13.4 M16.4 26 h13.4 M16.4 29.6 h7.4 M16.4 33.2 h5.4" stroke="#b08d57" stroke-width="1.15" stroke-linecap="round" />
		<path d="M35.6 21.8 a1.9 1.9 0 0 1 2.7 0 l1.1 1.1 a1.9 1.9 0 0 1 0 2.7 l-9.6 9.6 l-3.8 -3.8 Z" fill="url(#{uid}-pena)" />
		<path d="M26 31.4 l3.8 3.8 l-5.3 1.5 Z" fill="#f4dcb8" />
		<path d="M24.5 36.7 l1.9 -0.55 l-1.35 -1.35 Z" fill="#1f2a3b" />
		<path d="M35 24.2 l-6.6 6.6" stroke="#ffe3c4" stroke-width="0.9" stroke-linecap="round" opacity="0.7" />
	{:else if jenis === 'dokumentasi'}
		<defs>
			<linearGradient id="{uid}-bingkai" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#ffffff" />
				<stop offset="1" stop-color="#e8decb" />
			</linearGradient>
			<linearGradient id="{uid}-langit" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#f3d3a8" />
				<stop offset="1" stop-color="#d9895a" />
			</linearGradient>
			<linearGradient id="{uid}-bukit" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#2f7d76" />
				<stop offset="1" stop-color="#144644" />
			</linearGradient>
		</defs>
		<rect x="13" y="12" width="23" height="19" rx="3" transform="rotate(-10 24.5 21.5)" fill="#cbb795" />
		<rect x="11.8" y="15.4" width="24.6" height="21" rx="3.2" fill="url(#{uid}-bingkai)" />
		<rect x="14.2" y="17.8" width="19.8" height="13.4" rx="1.7" fill="url(#{uid}-langit)" />
		<circle cx="28.7" cy="21.6" r="2.2" fill="#fff3da" />
		<path d="M14.2 29 L19.6 23.8 L24 28 L27 25.6 L34 30.6 V29.5 a1.7 1.7 0 0 1 -1.7 1.7 H15.9 a1.7 1.7 0 0 1 -1.7 -1.7 Z" fill="url(#{uid}-bukit)" />
		<path d="M17 33.9 h9" stroke="#b08d57" stroke-width="1.15" stroke-linecap="round" />
	{:else if jenis === 'situs'}
		<defs>
			<radialGradient id="{uid}-bola" cx="36%" cy="28%" r="82%">
				<stop offset="0" stop-color="#6fb7ad" />
				<stop offset="0.5" stop-color="#2f7d76" />
				<stop offset="1" stop-color="#103b39" />
			</radialGradient>
			<linearGradient id="{uid}-panah" x1="0" y1="0" x2="1" y2="1">
				<stop offset="0" stop-color="#fff0d9" />
				<stop offset="1" stop-color="#df8956" />
			</linearGradient>
		</defs>
		<circle cx="23" cy="23" r="13.4" fill="url(#{uid}-bola)" />
		<g fill="none" stroke="#f6e6cd" stroke-width="1.1" opacity="0.78">
			<ellipse cx="23" cy="23" rx="5.9" ry="13.4" />
			<path d="M9.6 23 h26.8 M11.6 16 h22.8 M11.6 30 h22.8" />
		</g>
		<path d="M14.4 16.4 A10.8 10.8 0 0 1 21.4 12" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" opacity="0.75" />
		<path d="M26.6 26.2 l12.2 4.7 l-5.2 2.2 l-2.2 5.2 Z" fill="url(#{uid}-panah)" stroke="#6e4420" stroke-width="0.9" stroke-linejoin="round" />
	{:else if jenis === 'pengaturan'}
		<defs>
			<linearGradient id="{uid}-gerigi" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#8c9bb0" />
				<stop offset="1" stop-color="#36455b" />
			</linearGradient>
			<linearGradient id="{uid}-poros" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#f0cfa9" />
				<stop offset="1" stop-color="#8c5523" />
			</linearGradient>
		</defs>
		<g transform="translate(7.2 7.2) scale(1.4)">
			<path d="M10.32 2.27a1.75 1.75 0 0 1 3.36 0l.35 1.2a7.5 7.5 0 0 1 1.75.73l1.09-.61a1.75 1.75 0 0 1 2.38.64l.88 1.52a1.75 1.75 0 0 1-.64 2.39l-1.08.62c.06.41.09.82.09 1.24s-.03.83-.09 1.24l1.08.62a1.75 1.75 0 0 1 .64 2.39l-.88 1.52a1.75 1.75 0 0 1-2.38.64l-1.09-.61a7.5 7.5 0 0 1-1.75.73l-.35 1.2a1.75 1.75 0 0 1-3.36 0l-.35-1.2a7.5 7.5 0 0 1-1.75-.73l-1.09.61a1.75 1.75 0 0 1-2.38-.64l-.88-1.52a1.75 1.75 0 0 1 .64-2.39l1.08-.62A7.7 7.7 0 0 1 5.5 12c0-.42.03-.83.09-1.24l-1.08-.62a1.75 1.75 0 0 1-.64-2.39l.88-1.52a1.75 1.75 0 0 1 2.38-.64l1.09.61a7.5 7.5 0 0 1 1.75-.73l.35-1.2Z" fill="url(#{uid}-gerigi)" />
		</g>
		<path d="M16.6 17.4 A9.8 9.8 0 0 1 24 14" fill="none" stroke="#ffffff" stroke-width="1.3" stroke-linecap="round" opacity="0.5" />
		<circle cx="24" cy="24" r="6.4" fill="url(#{uid}-poros)" />
		<circle cx="24" cy="24" r="3.1" fill="#1f2a3b" />
	{/if}
</svg>
