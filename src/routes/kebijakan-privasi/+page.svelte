<script lang="ts">
	import { situs } from '#lib/stores/situs.svelte';
	import LatarBintang from '#lib/components/LatarBintang.svelte';

	const idt = $derived(situs.pengaturan.identitas);
</script>

<svelte:head>
	<title>Kebijakan Privasi - {idt.nama_situs}</title>
</svelte:head>

<section class="relative overflow-hidden border-b border-[#e5bc91]/18 bg-gradient-to-b from-[#243145] via-[#1a2332] to-[#111824] pt-28 pb-10 text-[#f7f2ea] sm:pt-32 sm:pb-12">
	<LatarBintang varian="seksi" tampilWatermark={false} />
	<div class="relative z-10 mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8">
		<h1 class="font-serif-judul text-3xl font-semibold text-white sm:text-4xl">Kebijakan Privasi</h1>
		<p class="mt-2 max-w-2xl text-sm text-[#cdd4df]">
			Penjelasan ringkas mengenai cara situs dan aplikasi {idt.nama_situs} menghormati privasi guru dan pengunjung.
		</p>
	</div>
</section>

<section class="bg-[#f7f2ea] py-12 sm:py-16">
	<div class="mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8">
		<div class="max-w-[68ch] space-y-5 text-base leading-relaxed text-[#334155]">
			<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">1. Tanpa akun dan tanpa pengumpulan data pribadi guru</h2>
			<p>
				Guru, wali santri, dan masyarakat dapat mengakses seluruh informasi kegiatan, panduan, serta aplikasi guru tanpa membuat akun dan tanpa masuk memakai kata sandi. Kami tidak mengumpulkan nomor telepon, lokasi pribadi, ataupun riwayat bacaan guru ke pihak mana pun.
			</p>

			<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">2. Penyimpanan lokal di perangkat Anda</h2>
			<p>
				Pada aplikasi guru, penanda halaman terakhir dibaca, daftar tanda ayat, dan pilihan tema baca disimpan hanya di dalam ponsel Anda sendiri agar tetap nyaman digunakan saat tanpa internet.
			</p>

			<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">3. Akses pengurus cabang</h2>
			<p>
				Hanya pengurus cabang yang terdaftar resmi yang masuk ke halaman pengelolaan untuk memperbarui jadwal kegiatan, dokumentasi, artikel, dan tanda waqaf cabang.
			</p>

			<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">4. Kontak pertanyaan</h2>
			<p>
				Pertanyaan terkait privasi atau koreksi informasi situs dapat disampaikan ke sekretariat {idt.nama_navbar} {idt.cabang} melalui {idt.email || 'kontak resmi cabang'}.
			</p>
		</div>
	</div>
</section>
