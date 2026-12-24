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
		<div class="inline-flex flex-wrap items-center gap-2.5 text-xs font-bold text-[#e5bc91]">
			<span>{profil.eyebrow}</span>
			{#if profil.kode_cabang}
				<span class="rounded-md border border-[#e5bc91]/35 bg-white/[0.08] px-2 py-0.5 angka text-[11px]">
					Kode Induk {profil.kode_cabang}
				</span>
			{/if}
		</div>
		<h1 class="font-serif-judul mt-2 text-2xl font-semibold text-white sm:text-4xl">
			Koordinator {idt.nama_navbar} {idt.cabang}
		</h1>
		<p class="mt-2 max-w-2xl text-sm leading-relaxed text-[#cdd4df] sm:text-base">
			{profil.ringkasan}
		</p>
	</div>
</section>

<section class="bg-[#f7f2ea] py-12 sm:py-16">
	<div class="mx-auto max-w-[1180px] space-y-14 px-4 sm:px-6 lg:px-8">
		<!-- 1. Tentang Cabang, Visi & Misi + Keterangan Singkat -->
		<div class="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
			<div class="space-y-6 lg:col-span-8">
				<div class="space-y-3.5">
					<h2 class="font-serif-judul text-2xl font-semibold text-[#1a2332]">Tentang cabang</h2>
					{#each profil.uraian_lengkap as paragraf}
						<p class="max-w-[68ch] text-[15px] leading-relaxed text-[#334155] sm:text-base">{paragraf}</p>
					{/each}
				</div>

				<div class="grid grid-cols-1 gap-4 sm:grid-cols-12">
					<div class="rounded-[20px] border border-[#e4dbc9] bg-white p-5 sm:col-span-5">
						<div class="text-xs font-bold text-[#7d4e21]">Visi Qiraati</div>
						<p class="font-serif-judul mt-2 text-base font-semibold leading-relaxed text-[#1a2332]">
							{profil.visi}
						</p>
					</div>
					<div class="rounded-[20px] border border-[#e4dbc9] bg-white p-5 sm:col-span-7">
						<div class="text-xs font-bold text-[#7d4e21]">Misi Utama</div>
						<ol class="m-0 mt-2 list-decimal space-y-1.5 pl-4 text-sm leading-relaxed text-[#334155]">
							{#each profil.misi as m}
								<li>{m}</li>
							{/each}
						</ol>
					</div>
				</div>
			</div>

			<aside class="rounded-[20px] border border-[#e4dbc9] bg-white p-5 lg:col-span-4">
				<h2 class="font-serif-judul text-lg font-semibold text-[#1a2332]">Keterangan singkat</h2>
				<dl class="mt-4 space-y-3.5 text-sm">
					<div>
						<dt class="text-xs font-bold text-[#4f5b6d]">Wilayah kerja</dt>
						<dd class="mt-0.5 text-[#1a2332]">Kabupaten Sidoarjo</dd>
					</div>
					{#if profil.kode_cabang}
						<div>
							<dt class="text-xs font-bold text-[#4f5b6d]">Kode induk cabang</dt>
							<dd class="angka mt-0.5 font-semibold text-[#1a2332]">{profil.kode_cabang}</dd>
						</div>
					{/if}
					<div>
						<dt class="text-xs font-bold text-[#4f5b6d]">Garis pembinaan</dt>
						<dd class="mt-0.5 leading-relaxed text-[#1a2332]">{profil.fokus_isi}</dd>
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

		<!-- 2. Sejarah & Sanad Metode Qiraati -->
		{#if profil.sejarah_singkat.length > 0}
			<section aria-labelledby="judul-sejarah" class="rounded-[24px] border border-[#e4dbc9] bg-white p-6 sm:p-8">
				<div class="text-xs font-bold text-[#7d4e21]">Sejarah &amp; Sanad Keilmuan</div>
				<h2 id="judul-sejarah" class="font-serif-judul mt-1 text-2xl font-semibold text-[#1a2332]">
					Perjalanan Metode Qiraati hingga Cabang Sidoarjo
				</h2>
				<div class="mt-4 max-w-[74ch] space-y-4 text-[15px] leading-relaxed text-[#334155]">
					{#each profil.sejarah_singkat as paragraf}
						<p>{paragraf}</p>
					{/each}
				</div>
				<p class="mt-5 border-t border-[#e4dbc9] pt-4 text-xs leading-relaxed text-[#4f5b6d]">
					Disarikan dari buku Materi Amanah Buku <em>Memahami Qiraati</em> dan disertasi Dr. Yusuf Muhajir Ilallah (UIN Walisongo Semarang, 2024).
				</p>
			</section>
		{/if}

		<!-- 3. Lima Pilar Program Qiraati & Penopang LPD -->
		<section id="lima-pilar" aria-labelledby="judul-lima-pilar" class="scroll-mt-24 space-y-6">
			<div>
				<div class="text-xs font-bold text-[#7d4e21]">Alur Pendidikan Berjenjang</div>
				<h2 id="judul-lima-pilar" class="font-serif-judul mt-1 text-2xl font-semibold text-[#1a2332] sm:text-3xl">
					Lima Pilar Program Qiraati
				</h2>
				<p class="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#4f5b6d]">
					Kelima pilar ini saling menyambung sejak usia dini hingga jenjang hadits dan pendidikan kesetaraan agar bacaan serta hafalan santri terjaga utuh.
				</p>
			</div>

			<div class="space-y-3.5">
				{#each profil.pilar as pil (pil.nomor)}
					<article class="kartu-terang grid grid-cols-1 gap-3 rounded-[22px] p-5 md:grid-cols-[120px_240px_1fr] md:items-start md:gap-6">
						<div class="flex items-center gap-2 md:flex-col md:items-start md:gap-1">
							<span class="font-serif-judul angka text-lg font-bold text-[#7d4e21]">{pil.nomor}</span>
							<span class="rounded-md bg-[#efe6d8] px-2 py-0.5 text-[11px] font-bold text-[#7d4e21]">
								{pil.tahap}
							</span>
						</div>
						<div>
							<h3 class="font-serif-judul text-lg font-semibold leading-snug text-[#1a2332]">
								{pil.nama}
							</h3>
							<div class="mt-1 text-xs font-semibold text-[#7d4e21]">{pil.sasaran}</div>
						</div>
						<p class="text-sm leading-relaxed text-[#334155]">
							{pil.uraian}
						</p>
					</article>
				{/each}
			</div>

			<!-- Blok Penopang LPD -->
			<div
				id="lpd"
				class="scroll-mt-24 relative overflow-hidden rounded-[24px] border border-[#e5bc91]/25 bg-gradient-to-br from-[#243145] via-[#1a2332] to-[#111824] p-6 text-[#f7f2ea] sm:p-8"
			>
				<div aria-hidden="true" class="pola-bintang-gelap pointer-events-none absolute inset-0 opacity-45"></div>
				<div class="relative z-10 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
					<div class="space-y-2.5 lg:col-span-5">
						<div class="text-xs font-bold text-[#e5bc91]">{profil.lpd.label}</div>
						<h3 class="font-serif-judul text-2xl font-semibold text-white">{profil.lpd.judul}</h3>
						<p class="text-sm leading-relaxed text-[#cdd4df]">{profil.lpd.ringkasan}</p>
					</div>
					<ul class="m-0 list-none space-y-3 p-0 lg:col-span-7">
						{#each profil.lpd.poin as poin}
							<li class="grid grid-cols-[18px_1fr] items-start gap-2.5 rounded-2xl border border-[#e5bc91]/18 bg-white/[0.06] px-4 py-3 text-sm leading-relaxed text-[#edf1f7]">
								<svg class="mt-1 h-4 w-4 shrink-0 text-[#e5bc91]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
									<polyline points="20 6 9 17 4 12" />
								</svg>
								<span>{poin}</span>
							</li>
						{/each}
					</ul>
				</div>
			</div>
		</section>

		<!-- 4. Empat Amanah Koordinator Cabang Sidoarjo -->
		<section aria-labelledby="judul-amanah">
			<h2 id="judul-amanah" class="font-serif-judul text-2xl font-semibold text-[#1a2332]">
				Empat Amanah Koordinator Cabang Sidoarjo
			</h2>
			<p class="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#4f5b6d]">
				Dalam struktur organisasi Qiraati, kepengurusan tingkat cabang tidak memakai istilah ketua maupun bendahara, melainkan empat amanah pembinaan yang saling melengkapi.
			</p>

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

		<!-- 5. Daftar 15 Koordinator Kecamatan (Korcam) -->
		{#if profil.korcam.length > 0}
			<section aria-labelledby="judul-korcam">
				<h2 id="judul-korcam" class="font-serif-judul text-2xl font-semibold text-[#1a2332]">
					Koordinator Kecamatan (Korcam) Cabang Sidoarjo
				</h2>
				<p class="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#4f5b6d]">
					Pembinaan lembaga se-Kabupaten Sidoarjo dijalankan melalui {profil.korcam.length} Koordinator Kecamatan. Sebagian kecamatan yang berdekatan bergabung dalam satu wilayah pembinaan.
				</p>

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
