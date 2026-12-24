<script lang="ts">
	import { situs } from '#lib/stores/situs.svelte';
	import { buatLinkWa, urlAman } from '#lib/utils/keamanan';
	import LatarBintang from '#lib/components/LatarBintang.svelte';

	const p = $derived(situs.pengaturan);
	const idt = $derived(p.identitas);
	const profil = $derived(p.profil);
	const mapsEmbed = $derived(urlAman(idt.maps_embed_url));
	const mapsLink = $derived(urlAman(idt.maps_link));
	const linkWa = $derived(
		buatLinkWa(idt.whatsapp, `Assalamu'alaikum, saya ingin bertanya informasi mengenai ${idt.nama_situs}.`)
	);
</script>

<svelte:head>
	<title>Profil Cabang - {idt.nama_situs}</title>
</svelte:head>

<section class="relative overflow-hidden border-b border-[#e5bc91]/18 bg-gradient-to-b from-[#243145] via-[#1a2332] to-[#111824] pt-28 pb-10 text-[#f7f2ea] sm:pt-32 sm:pb-12">
	<LatarBintang varian="seksi" tampilWatermark={false} />
	<div class="relative z-10 mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8">
		<div class="text-xs font-bold text-[#e5bc91]">{profil.eyebrow}</div>
		<h1 class="font-serif-judul mt-1.5 text-3xl font-semibold text-white sm:text-4xl">
			{idt.nama_navbar} {idt.cabang}
		</h1>
		<p class="mt-2 max-w-2xl text-sm text-[#cdd4df] sm:text-base">
			{profil.ringkasan}
		</p>
	</div>
</section>

<section class="bg-[#f7f2ea] py-12 sm:py-16">
	<div class="mx-auto max-w-[1180px] space-y-12 px-4 sm:px-6 lg:px-8">
		<div class="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
			<div class="space-y-4 lg:col-span-8">
				<h2 class="font-serif-judul text-2xl font-semibold text-[#1a2332]">Tentang cabang</h2>
				{#each profil.uraian_lengkap as paragraf}
					<p class="max-w-[68ch] text-base leading-relaxed text-[#334155]">{paragraf}</p>
				{/each}
			</div>

			<aside class="rounded-[20px] border border-[#e4dbc9] bg-white p-5 lg:col-span-4">
				<h2 class="font-serif-judul text-lg font-semibold text-[#1a2332]">Keterangan singkat</h2>
				<dl class="mt-4 space-y-3 text-sm">
					<div>
						<dt class="text-xs font-bold text-[#4f5b6d]">Wilayah kerja</dt>
						<dd class="mt-0.5 text-[#1a2332]">{idt.cabang}</dd>
					</div>
					<div>
						<dt class="text-xs font-bold text-[#4f5b6d]">Alamat situs resmi</dt>
						<dd class="mt-0.5 font-semibold text-[#7d4e21]">{idt.domain}</dd>
					</div>
					{#if idt.jam_layanan}
						<div>
							<dt class="text-xs font-bold text-[#4f5b6d]">Jam layanan sekretariat</dt>
							<dd class="angka mt-0.5 text-[#1a2332]">{idt.jam_layanan}</dd>
						</div>
					{/if}
				</dl>
			</aside>
		</div>

		<!-- Susunan Pengurus -->
		<div>
			<h2 class="font-serif-judul text-2xl font-semibold text-[#1a2332]">Susunan pengurus cabang</h2>
			<p class="mt-1 max-w-2xl text-sm text-[#4f5b6d]">
				Daftar pengurus di bawah ini dapat diperbarui langsung oleh pengurus cabang.
			</p>

			<ul class="mt-5 list-none border-t border-[#e4dbc9] p-0">
				{#each profil.pengurus as item}
					<li class="grid grid-cols-1 gap-1 border-b border-[#e4dbc9] py-4 md:grid-cols-[230px_230px_1fr] md:items-baseline md:gap-6">
						<span class="text-sm font-bold text-[#7d4e21]">{item.jabatan}</span>
						<span class="text-sm font-semibold text-[#1a2332]">{item.nama}</span>
						<span class="text-sm text-[#4f5b6d]">{item.tugas}</span>
					</li>
				{/each}
			</ul>
		</div>

		<!-- Kontak & Peta -->
		<div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
			<div class="rounded-[22px] border border-[#e4dbc9] bg-white p-6 lg:col-span-6">
				<h2 class="font-serif-judul text-2xl font-semibold text-[#1a2332]">Kontak sekretariat</h2>
				<dl class="mt-4 space-y-3 text-sm">
					<div>
						<dt class="text-xs font-bold text-[#4f5b6d]">Alamat sekretariat</dt>
						<dd class="mt-0.5 text-[#1a2332]">{idt.alamat}</dd>
					</div>
					{#if idt.telepon}
						<div>
							<dt class="text-xs font-bold text-[#4f5b6d]">Telepon</dt>
							<dd class="angka mt-0.5 font-semibold text-[#1a2332]">{idt.telepon}</dd>
						</div>
					{/if}
					{#if idt.email}
						<div>
							<dt class="text-xs font-bold text-[#4f5b6d]">Surel resmi</dt>
							<dd class="mt-0.5 font-semibold text-[#1a2332]">{idt.email}</dd>
						</div>
					{/if}
				</dl>
				<div class="mt-5 flex flex-wrap gap-2.5">
					{#if linkWa}
						<a href={linkWa} target="_blank" rel="noopener noreferrer" class="btn btn-md btn-gelap">
							Hubungi lewat WhatsApp
						</a>
					{/if}
					{#if mapsLink}
						<a href={mapsLink} target="_blank" rel="noopener noreferrer" class="btn btn-md btn-garis">
							Buka Google Maps
						</a>
					{/if}
					<button type="button" onclick={() => situs.bukaModalAplikasi()} class="btn btn-md btn-tembaga">
						{idt.label_buka_aplikasi || 'Buka Aplikasi'}
					</button>
				</div>
			</div>

			{#if mapsEmbed}
				<div class="overflow-hidden rounded-[22px] border border-[#e4dbc9] bg-white p-1.5 lg:col-span-6">
					<iframe
						title="Peta lokasi sekretariat Qiraati Cabang Sidoarjo"
						src={mapsEmbed}
						loading="lazy"
						referrerpolicy="no-referrer-when-downgrade"
						class="h-80 w-full rounded-[16px] border-0 lg:h-full"
					></iframe>
				</div>
			{/if}
		</div>
	</div>
</section>
