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

<section class="relative overflow-hidden border-b border-[#e5bc91]/18 bg-gradient-to-b from-[#243145] via-[#1a2332] to-[#111824] pt-26 pb-10 text-[#f7f2ea] sm:pt-32 sm:pb-12">
	<LatarBintang varian="seksi" tampilWatermark={false} />
	<div class="relative z-10 mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8">
		{#if profil.eyebrow || profil.kode_cabang}
			<div class="inline-flex flex-wrap items-center gap-2.5 text-xs font-bold text-[#e5bc91]">
				{#if profil.eyebrow}<span>{profil.eyebrow}</span>{/if}
				{#if profil.kode_cabang}
					<span class="rounded-md border border-[#e5bc91]/35 bg-white/[0.08] px-2 py-0.5 angka text-[11px]">
						Kode Induk {profil.kode_cabang}
					</span>
				{/if}
			</div>
		{/if}
		<h1 class="font-serif-judul mt-2 text-2xl font-semibold text-white sm:text-4xl">
			{profil.judul_halaman || `Koordinator ${idt.nama_navbar} ${idt.cabang}`}
		</h1>
		{#if profil.ringkasan}
			<p class="mt-2 max-w-2xl text-sm leading-relaxed text-[#cdd4df] sm:text-base">
				{profil.ringkasan}
			</p>
		{/if}
	</div>
</section>

<section class="bg-[#f7f2ea] py-12 sm:py-16">
	<div class="mx-auto max-w-[1180px] space-y-14 px-4 sm:px-6 lg:px-8">
		<!-- 1. Tentang Cabang, Visi & Misi + Keterangan Singkat -->
		{#if profil.judul_tentang || profil.uraian_lengkap.some((x) => x.trim()) || profil.visi || profil.misi.some((x) => x.trim()) || profil.wilayah_kerja || profil.kode_cabang || profil.fokus_isi || idt.domain || idt.jam_layanan}
			<div class="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
				{#if profil.judul_tentang || profil.uraian_lengkap.some((x) => x.trim()) || profil.visi || profil.misi.some((x) => x.trim())}
					<div class="space-y-6 lg:col-span-8">
						{#if profil.judul_tentang || profil.uraian_lengkap.some((x) => x.trim())}
							<div class="space-y-3.5">
								{#if profil.judul_tentang}
									<h2 class="font-serif-judul text-2xl font-semibold text-[#1a2332]">{profil.judul_tentang}</h2>
								{/if}
								{#each profil.uraian_lengkap.filter((x) => x.trim()) as paragraf}
									<p class="max-w-[68ch] text-[15px] leading-relaxed text-[#334155] sm:text-base">{paragraf}</p>
								{/each}
							</div>
						{/if}

						{#if profil.visi || profil.misi.some((x) => x.trim())}
							<div class="grid grid-cols-1 gap-4 sm:grid-cols-12">
								{#if profil.visi}
									<div class="rounded-[20px] border border-[#e4dbc9] bg-white p-5 sm:col-span-5">
										{#if profil.label_visi}
											<div class="text-xs font-bold text-[#7d4e21]">{profil.label_visi}</div>
										{/if}
										<p class="font-serif-judul mt-2 text-base font-semibold leading-relaxed text-[#1a2332]">
											{profil.visi}
										</p>
									</div>
								{/if}
								{#if profil.misi.some((x) => x.trim())}
									<div class="rounded-[20px] border border-[#e4dbc9] bg-white p-5 sm:col-span-7">
										{#if profil.label_misi}
											<div class="text-xs font-bold text-[#7d4e21]">{profil.label_misi}</div>
										{/if}
										<ol class="m-0 mt-2 list-decimal space-y-1.5 pl-4 text-sm leading-relaxed text-[#334155]">
											{#each profil.misi.filter((x) => x.trim()) as m}
												<li>{m}</li>
											{/each}
										</ol>
									</div>
								{/if}
							</div>
						{/if}
					</div>
				{/if}

				{#if profil.wilayah_kerja || profil.kode_cabang || profil.fokus_isi || idt.domain || idt.jam_layanan}
					<aside class="rounded-[20px] border border-[#e4dbc9] bg-white p-5 lg:col-span-4">
						{#if profil.judul_keterangan}
							<h2 class="font-serif-judul text-lg font-semibold text-[#1a2332]">{profil.judul_keterangan}</h2>
						{/if}
						<dl class="mt-4 space-y-3.5 text-sm">
							{#if profil.wilayah_kerja}
								<div>
									<dt class="text-xs font-bold text-[#4f5b6d]">Wilayah kerja</dt>
									<dd class="mt-0.5 text-[#1a2332]">{profil.wilayah_kerja}</dd>
								</div>
							{/if}
							{#if profil.kode_cabang}
								<div>
									<dt class="text-xs font-bold text-[#4f5b6d]">Kode induk cabang</dt>
									<dd class="angka mt-0.5 font-semibold text-[#1a2332]">{profil.kode_cabang}</dd>
								</div>
							{/if}
							{#if profil.fokus_isi}
								<div>
									<dt class="text-xs font-bold text-[#4f5b6d]">Garis pembinaan</dt>
									<dd class="mt-0.5 leading-relaxed text-[#1a2332]">{profil.fokus_isi}</dd>
								</div>
							{/if}
							{#if idt.domain}
								<div>
									<dt class="text-xs font-bold text-[#4f5b6d]">Alamat situs resmi</dt>
									<dd class="mt-0.5 font-semibold text-[#7d4e21]">{idt.domain}</dd>
								</div>
							{/if}
							{#if idt.jam_layanan}
								<div>
									<dt class="text-xs font-bold text-[#4f5b6d]">Jam layanan sekretariat</dt>
									<dd class="angka mt-0.5 text-[#1a2332]">{idt.jam_layanan}</dd>
								</div>
							{/if}
						</dl>
					</aside>
				{/if}
			</div>
		{/if}

		<!-- 2. Sejarah & Sanad Metode Qiraati -->
		{#if profil.sejarah_singkat.some((x) => x.trim())}
			<section aria-labelledby="judul-sejarah" class="rounded-[24px] border border-[#e4dbc9] bg-white p-6 sm:p-8">
				{#if profil.sejarah_label}
					<div class="text-xs font-bold text-[#7d4e21]">{profil.sejarah_label}</div>
				{/if}
				{#if profil.sejarah_judul}
					<h2 id="judul-sejarah" class="font-serif-judul mt-1 text-2xl font-semibold text-[#1a2332]">
						{profil.sejarah_judul}
					</h2>
				{/if}
				<div class="mt-4 max-w-[74ch] space-y-4 text-[15px] leading-relaxed text-[#334155]">
					{#each profil.sejarah_singkat.filter((x) => x.trim()) as paragraf}
						<p>{paragraf}</p>
					{/each}
				</div>
				{#if profil.sejarah_catatan}
					<p class="mt-5 border-t border-[#e4dbc9] pt-4 text-xs leading-relaxed text-[#4f5b6d]">
						{profil.sejarah_catatan}
					</p>
				{/if}
			</section>
		{/if}

		<!-- 3. Lima Pilar Program Qiraati & Penopang LPD -->
		{#if profil.pilar.length > 0 || profil.lpd.judul || profil.lpd.ringkasan || profil.lpd.poin.some((x) => x.trim())}
			<section id="lima-pilar" aria-labelledby="judul-lima-pilar" class="scroll-mt-24 space-y-6">
				{#if profil.pilar_label || profil.pilar_judul || profil.pilar_subjudul}
					<div>
						{#if profil.pilar_label}
							<div class="text-xs font-bold text-[#7d4e21]">{profil.pilar_label}</div>
						{/if}
						{#if profil.pilar_judul}
							<h2 id="judul-lima-pilar" class="font-serif-judul mt-1 text-2xl font-semibold text-[#1a2332] sm:text-3xl">
								{profil.pilar_judul}
							</h2>
						{/if}
						{#if profil.pilar_subjudul}
							<p class="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#4f5b6d]">
								{profil.pilar_subjudul}
							</p>
						{/if}
					</div>
				{/if}

				{#if profil.pilar.length > 0}
					<div class="space-y-3.5">
						{#each profil.pilar as pil (pil.nomor)}
							<article class="kartu-terang grid grid-cols-1 gap-3 rounded-[22px] p-5 md:grid-cols-[120px_240px_1fr] md:items-start md:gap-6">
								<div class="flex items-center gap-2 md:flex-col md:items-start md:gap-1">
									<span class="font-serif-judul angka text-lg font-bold text-[#7d4e21]">{pil.nomor}</span>
									{#if pil.tahap}
										<span class="rounded-md bg-[#efe6d8] px-2 py-0.5 text-[11px] font-bold text-[#7d4e21]">
											{pil.tahap}
										</span>
									{/if}
								</div>
								<div>
									<h3 class="font-serif-judul text-lg font-semibold leading-snug text-[#1a2332]">
										{pil.nama}
									</h3>
									{#if pil.sasaran}
										<div class="mt-1 text-xs font-semibold text-[#7d4e21]">{pil.sasaran}</div>
									{/if}
								</div>
								{#if pil.uraian}
									<p class="text-sm leading-relaxed text-[#334155]">
										{pil.uraian}
									</p>
								{/if}
							</article>
						{/each}
					</div>
				{/if}

				<!-- Blok Penopang LPD -->
				{#if profil.lpd.judul || profil.lpd.ringkasan || profil.lpd.poin.some((x) => x.trim())}
					<div
						id="lpd"
						class="scroll-mt-24 relative overflow-hidden rounded-[24px] border border-[#e5bc91]/25 bg-gradient-to-br from-[#243145] via-[#1a2332] to-[#111824] p-6 text-[#f7f2ea] sm:p-8"
					>
						<div aria-hidden="true" class="pola-bintang-gelap pointer-events-none absolute inset-0 opacity-45"></div>
						<div class="relative z-10 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
							<div class="space-y-2.5 lg:col-span-5">
								{#if profil.lpd.label}
									<div class="text-xs font-bold text-[#e5bc91]">{profil.lpd.label}</div>
								{/if}
								{#if profil.lpd.judul}
									<h3 class="font-serif-judul text-2xl font-semibold text-white">{profil.lpd.judul}</h3>
								{/if}
								{#if profil.lpd.ringkasan}
									<p class="text-sm leading-relaxed text-[#cdd4df]">{profil.lpd.ringkasan}</p>
								{/if}
							</div>
							{#if profil.lpd.poin.some((x) => x.trim())}
								<ul class="m-0 list-none space-y-3 p-0 lg:col-span-7">
									{#each profil.lpd.poin.filter((x) => x.trim()) as poin}
										<li class="grid grid-cols-[18px_1fr] items-start gap-2.5 rounded-2xl border border-[#e5bc91]/18 bg-white/[0.06] px-4 py-3 text-sm leading-relaxed text-[#edf1f7]">
											<svg class="mt-1 h-4 w-4 shrink-0 text-[#e5bc91]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
												<polyline points="20 6 9 17 4 12" />
											</svg>
											<span>{poin}</span>
										</li>
									{/each}
								</ul>
							{/if}
						</div>
					</div>
				{/if}
			</section>
		{/if}

		<!-- 4. Empat Amanah Koordinator Cabang Sidoarjo -->
		{#if profil.pengurus.length > 0}
			<section aria-labelledby="judul-amanah">
				{#if profil.amanah_judul}
					<h2 id="judul-amanah" class="font-serif-judul text-2xl font-semibold text-[#1a2332]">
						{profil.amanah_judul}
					</h2>
				{/if}
				{#if profil.amanah_subjudul}
					<p class="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#4f5b6d]">
						{profil.amanah_subjudul}
					</p>
				{/if}

				<ul class="mt-5 list-none border-t border-[#e4dbc9] p-0">
					{#each profil.pengurus as item}
						<li class="grid grid-cols-1 gap-1.5 border-b border-[#e4dbc9] py-4 md:grid-cols-[200px_230px_1fr] md:items-baseline md:gap-6">
							<span class="text-sm font-bold text-[#7d4e21]">{item.jabatan}</span>
							<span class="text-sm font-semibold text-[#1a2332]">{item.nama}</span>
							<span class="text-sm leading-relaxed text-[#4f5b6d]">{item.tugas}</span>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		<!-- 5. Daftar 15 Koordinator Kecamatan (Korcam) -->
		{#if profil.korcam.length > 0}
			<section aria-labelledby="judul-korcam">
				{#if profil.korcam_judul}
					<h2 id="judul-korcam" class="font-serif-judul text-2xl font-semibold text-[#1a2332]">
						{profil.korcam_judul}
					</h2>
				{/if}
				{#if profil.korcam_subjudul}
					<p class="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#4f5b6d]">
						{profil.korcam_subjudul}
					</p>
				{/if}

				<ul class="mt-5 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
					{#each profil.korcam as k (k.kode)}
						<li class="flex items-center justify-between gap-3 rounded-2xl border border-[#e4dbc9] bg-white px-4 py-3">
							<span class="text-sm font-semibold text-[#1a2332]">{k.nama}</span>
							<span class="angka shrink-0 rounded-md bg-[#f7f2ea] px-2 py-0.5 text-xs font-bold text-[#7d4e21]">
								{k.kode}
							</span>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		<!-- 6. Kontak & Peta -->
		<div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
			<div class="rounded-[22px] border border-[#e4dbc9] bg-white p-6 lg:col-span-6">
				{#if profil.kontak_judul}
					<h2 class="font-serif-judul text-2xl font-semibold text-[#1a2332]">{profil.kontak_judul}</h2>
				{/if}
				<dl class="mt-4 space-y-3 text-sm">
					{#if idt.alamat}
						<div>
							<dt class="text-xs font-bold text-[#4f5b6d]">Alamat sekretariat</dt>
							<dd class="mt-0.5 text-[#1a2332]">{idt.alamat}</dd>
						</div>
					{/if}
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
