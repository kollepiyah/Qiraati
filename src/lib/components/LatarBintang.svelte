<script lang="ts">
	interface Props {
		varian?: 'hero' | 'seksi';
		tampilWatermark?: boolean;
	}

	let { varian = 'hero', tampilWatermark = true }: Props = $props();
</script>

<!-- Latar motif bintang delapan sudut Qiraati (warna diedit ke palet Qahwa) + cahaya tembaga halus -->
<div aria-hidden="true" class="pointer-events-none absolute inset-0 overflow-hidden">
	<!-- Pola ubin bintang Qiraati halus -->
	<div
		class="pola-bintang-gelap absolute inset-0 opacity-75"
		style={varian === 'hero'
			? '-webkit-mask-image: radial-gradient(ellipse at top, #000 32%, transparent 82%); mask-image: radial-gradient(ellipse at top, #000 32%, transparent 82%);'
			: 'opacity: 0.55;'}
	></div>

	<!-- Pendaran tembaga hangat statis (0% beban animasi) -->
	<div
		class="absolute rounded-full"
		style={varian === 'hero'
			? 'top:-170px;left:-120px;width:540px;height:460px;background:radial-gradient(circle,rgba(197,143,92,0.24) 0%,rgba(197,143,92,0.07) 46%,transparent 72%);'
			: 'top:-130px;left:20%;width:420px;height:340px;background:radial-gradient(circle,rgba(197,143,92,0.16) 0%,transparent 70%);'}
	></div>

	<div
		class="absolute rounded-full"
		style={varian === 'hero'
			? 'top:-110px;right:-130px;width:500px;height:440px;background:radial-gradient(circle,rgba(229,188,145,0.16) 0%,rgba(125,78,33,0.07) 48%,transparent 72%);'
			: 'bottom:-140px;right:-90px;width:380px;height:340px;background:radial-gradient(circle,rgba(229,188,145,0.12) 0%,transparent 72%);'}
	></div>

	{#if tampilWatermark}
		<!-- Ornamen bintang Qiraati besar berputar/bernapas amat pelan di sisi kanan belakang -->
		<img
			src="/img/bintang-qiraati-terang.png"
			alt=""
			width="512"
			height="512"
			class="animasi-bintang absolute -right-24 -bottom-24 sm:-right-16 sm:-bottom-20 w-[320px] sm:w-[440px] lg:w-[500px] h-auto opacity-[0.09] select-none"
		/>
	{/if}

	{#if varian === 'hero'}
		<span
			class="animasi-meteor absolute top-24 left-[14%] h-[1.5px] w-40 bg-gradient-to-r from-transparent via-[#e5bc91]/80 to-transparent opacity-0"
		></span>
		<span
			class="animasi-meteor-2 absolute top-48 left-[54%] h-[1.5px] w-48 bg-gradient-to-r from-transparent via-[#e5bc91]/65 to-transparent opacity-0"
		></span>
	{/if}
</div>
