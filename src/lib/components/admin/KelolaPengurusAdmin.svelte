<script lang="ts">
	import { onMount } from 'svelte';
	import type { SupabaseClient } from '@supabase/supabase-js';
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
	import {
		ambilSesiAmanah,
		ambilSupabase,
		siapkanTulisAmanah,
		supabaseTersedia
	} from '#lib/supabase/client';
	import {
		amanahDariBaris,
		amanahKeBaris,
		bangunEmailAuthAmanah,
		DOMAIN_EMAIL_AMANAH,
		galatTanpaBaris,
		pesanGalatSupabase,
		tampilUsernameAmanah,
		type BarisAmanahDb
	} from '#lib/supabase/pemetaan';

	interface Props {
		surelAktif?: string;
		onPesan: (teks: string, gagal?: boolean) => void;
	}

	let { surelAktif = '', onPesan }: Props = $props();

	const DAFTAR_PERAN: PeranPengurus[] = [
		'Amanah Tashih',
		'Amanah Buku',
		'Amanah Metodologi',
		'Amanah Sekretaris',
		'Operator Cabang'
	];

	// Nama contoh hanya untuk pratinjau: di panel sungguhan orang fiktif terbaca sebagai pemegang akses
	let daftarAmanah = $state<AkunPengurusItem[]>(
		supabaseTersedia() ? [] : structuredClone(PENGURUS_BAWAAN)
	);
	let statusMuat = $state<'memuat' | 'siap' | 'galat'>(supabaseTersedia() ? 'memuat' : 'siap');
	let sedangSimpan = $state(false);
	let tabelKosongBootstrap = $state(false);
	let belumTerdaftar = $state(false);
	let namaBaru = $state('');
	let usernameBaru = $state('');
	let peranBaru = $state<PeranPengurus>('Amanah Tashih');
	let galatTambah = $state('');
	let konfirmasiCabut = $state<AkunPengurusItem | null>(null);

	const pratinjauEmailAuth = $derived(bangunEmailAuthAmanah(usernameBaru));
	const usernameAktifTampil = $derived(tampilUsernameAmanah(surelAktif));

	onMount(() => {
		if (!browser) return;
		if (!supabaseTersedia()) daftarAmanah = muatPengurusLokal();
		void muatDariSupabase();
	});

	async function muatDariSupabase() {
		const sb = ambilSupabase();
		if (!sb) return;
		const sesi = await ambilSesiAmanah();
		if (!sesi) {
			statusMuat = 'galat';
			return;
		}

		try {
			const { data, error } = await sb
				.from('amanah_cabang')
				.select('*')
				.order('dibuat_pada', { ascending: true });
			if (error) {
				statusMuat = 'galat';
				return;
			}
			const surelSesi = (sesi.user.email || surelAktif || '').trim().toLowerCase();
			if (!data || data.length === 0) {
				// RLS menyembunyikan daftar dari akun yang belum terdaftar, jadi nol baris belum tentu kosong
				const hak = await sb.rpc('adalah_amanah_aktif');
				statusMuat = hak.error ? 'galat' : 'siap';
				tabelKosongBootstrap = hak.data === true;
				belumTerdaftar = hak.data === false;
				daftarAmanah = [];
				return;
			}
			statusMuat = 'siap';
			tabelKosongBootstrap = false;
			belumTerdaftar = false;
			daftarAmanah = (data as BarisAmanahDb[]).map((r) => amanahDariBaris(r, surelSesi));
		} catch {
			statusMuat = 'galat';
		}
	}

	/** Pintu tulis bersama panel ini: database dulu. Mengembalikan pesan galat, atau '' bila tersimpan. */
	async function tulisKeDatabase(
		kerja: (sb: SupabaseClient, idPengguna: string) => Promise<unknown>
	): Promise<string> {
		const akses = await siapkanTulisAmanah();
		if (akses.jenis === 'galat') return akses.galat;
		if (akses.jenis === 'pratinjau') return '';
		const galat = await kerja(akses.sb, akses.sesi.user.id);
		return galat ? pesanGalatSupabase(galat) : '';
	}

	function pasangDaftar(baru: AkunPengurusItem[]) {
		daftarAmanah = baru;
		if (!supabaseTersedia()) simpanPengurusLokal(baru);
	}

	async function tambahAmanah(e: SubmitEvent) {
		e.preventDefault();
		galatTambah = '';
		const res = validasiPengurusBaru(daftarAmanah, {
			nama: namaBaru,
			surel: usernameBaru,
			peran: peranBaru
		});
		if (res.galat || !res.daftar) {
			galatTambah = res.galat || 'Periksa kembali data amanah.';
			return;
		}
		const entriBaru = res.daftar[res.daftar.length - 1]!;
		const surelSesi = surelAktif.trim().toLowerCase();
		const userSesi = tampilUsernameAmanah(surelSesi);
		const cocokSaya = Boolean(
			surelSesi && (entriBaru.surel === surelSesi || entriBaru.username === userSesi)
		);
		const itemSiap: AkunPengurusItem = {
			...entriBaru,
			status: 'aktif',
			akunSaya: cocokSaya
		};
		// Baris pertama langsung mengunci hak tulis ke daftar ini, jadi akun yang sedang masuk harus lebih dulu
		if (tabelKosongBootstrap && !cocokSaya) {
			galatTambah = `Daftarkan dulu akun Anda sendiri (${usernameAktifTampil || 'yang sedang masuk'}), baru amanah yang lain. Bila orang lain didahulukan, akun Anda tidak bisa menyimpan lagi.`;
			return;
		}
		if (sedangSimpan) return;
		sedangSimpan = true;
		try {
			galatTambah = await tulisKeDatabase(async (sb, idPengguna) => {
				const barisLengkap = {
					...amanahKeBaris(itemSiap),
					user_id: itemSiap.akunSaya ? idPengguna : null,
					diperbarui_pada: new Date().toISOString()
				};
				let { error } = await sb.from('amanah_cabang').upsert(barisLengkap);
				// Fallback jika migrasi kolom username (20261225074000) belum dijalankan di Supabase
				if (error && (error.code === '42703' || error.code === 'PGRST204')) {
					const { username: _abaikan, ...tanpaUsername } = barisLengkap;
					({ error } = await sb.from('amanah_cabang').upsert(tanpaUsername));
				}
				return error;
			});
		} finally {
			sedangSimpan = false;
		}
		if (galatTambah) return;

		tabelKosongBootstrap = false;
		pasangDaftar([...daftarAmanah, itemSiap]);
		namaBaru = '';
		usernameBaru = '';
		const labelUser = itemSiap.username || tampilUsernameAmanah(itemSiap.surel);
		onPesan(
			supabaseTersedia()
				? `Amanah Cabang "${labelUser}" tersimpan di Supabase. Di Dashboard Supabase (Authentication -> Users), buat akunnya memakai alamat ${itemSiap.surel} dan centang Auto Confirm User.`
				: `Amanah Cabang "${labelUser}" dicatat (pratinjau lokal).`
		);
	}

	async function ubahPeran(target: AkunPengurusItem, pilihan: HTMLSelectElement) {
		const peran = pilihan.value as PeranPengurus;
		const galat = await tulisKeDatabase(async (sb) =>
			galatTanpaBaris(
				await sb
					.from('amanah_cabang')
					.update({ peran, diperbarui_pada: new Date().toISOString() })
					.eq('id', target.id)
					.select('id')
			)
		);
		if (galat) {
			// Pilihan di layar dikembalikan ke yang masih tercatat di database
			pilihan.value = target.peran;
			onPesan(`Peran ${target.nama} belum berubah: ${galat}`, true);
			return;
		}
		pasangDaftar(daftarAmanah.map((p) => (p.id === target.id ? { ...p, peran } : p)));
		onPesan(`Peran ${target.nama} diubah menjadi ${peran}.`);
	}

	async function ubahStatus(id: string) {
		const target = daftarAmanah.find((p) => p.id === id);
		if (!target || target.akunSaya) return;
		const statusBaru: AkunPengurusItem['status'] =
			target.status === 'aktif' ? 'nonaktif' : 'aktif';
		const galat = await tulisKeDatabase(async (sb) =>
			galatTanpaBaris(
				await sb
					.from('amanah_cabang')
					.update({ status: statusBaru, diperbarui_pada: new Date().toISOString() })
					.eq('id', id)
					.select('id')
			)
		);
		if (galat) {
			onPesan(`Status ${target.nama} belum berubah: ${galat}`, true);
			return;
		}

		pasangDaftar(daftarAmanah.map((p) => (p.id === id ? { ...p, status: statusBaru } : p)));
		onPesan(
			`Akun ${target.nama} ${statusBaru === 'aktif' ? 'diaktifkan kembali' : 'dinonaktifkan'}.`
		);
	}

	async function jalankanCabut() {
		if (!konfirmasiCabut) return;
		const target = konfirmasiCabut;
		konfirmasiCabut = null;

		const galat = await tulisKeDatabase(async (sb) =>
			galatTanpaBaris(
				await sb.from('amanah_cabang').delete().eq('id', target.id).select('id')
			)
		);
		if (galat) {
			onPesan(`Akses ${target.nama} belum tercabut: ${galat}`, true);
			return;
		}

		pasangDaftar(daftarAmanah.filter((p) => p.id !== target.id));
		onPesan(
			target.status === 'menunggu'
				? `Undangan untuk ${target.username || tampilUsernameAmanah(target.surel)} dibatalkan.`
				: `Akses amanah ${target.nama} telah dicabut.`
		);
	}
</script>

<section class="space-y-5 rounded-3xl border border-[#e4dbc9] bg-white p-5 sm:p-6">
	<div>
		<h2 class="font-serif-judul text-xl font-semibold text-[#1a2332]">Akun Amanah Cabang</h2>
		<p class="mt-0.5 text-xs leading-relaxed text-[#4f5b6d] sm:text-sm">
			Kelola daftar amanah yang berhak menyunting Al-Qur'an Waqaf Ibtida', kalender kegiatan, dan isi situs cabang.
			{#if supabaseTersedia()}
				Pembuatan kata sandi akun baru dilakukan melalui Dashboard Supabase (<strong>Authentication &rarr; Users</strong>) memakai format <code>&lt;username&gt;{DOMAIN_EMAIL_AMANAH}</code> (centang <strong>Auto Confirm User</strong>), lalu username-nya didaftarkan di bawah ini. Saat masuk ke <code>/admin</code>, cukup ketik username saja.
			{:else}
				Pada mode pratinjau lokal ini, perubahan tersimpan sementara di perangkat Anda.
			{/if}
		</p>
	</div>

	{#if tabelKosongBootstrap}
		<div class="rounded-2xl border border-[#e5bc91] bg-[#fcf9f2] px-4 py-3 text-xs leading-relaxed text-[#7d4e21]">
			<strong>Daftar Amanah Cabang di Supabase masih kosong:</strong> Tambahkan dulu username akun Anda sendiri (<strong>{usernameAktifTampil || 'username yang sedang dipakai masuk'}</strong>) dan username Amanah Cabang lainnya di bawah ini agar hak tulis terkunci khusus untuk daftar resmi tersebut.
		</div>
	{:else if belumTerdaftar}
		<div class="rounded-2xl border border-[#e5bc91] bg-[#fcf9f2] px-4 py-3 text-xs leading-relaxed text-[#7d4e21]">
			<strong>Akun ini belum terdaftar sebagai Amanah Cabang aktif:</strong> perubahan apa pun di panel ini tidak akan tersimpan. Minta amanah yang sudah terdaftar menambahkan username <strong>{usernameAktifTampil || 'yang sedang dipakai masuk'}</strong> lewat menu ini.
		</div>
	{/if}

	{#if daftarAmanah.length > 0}
		<div class="divide-y divide-[#e4dbc9] overflow-hidden rounded-2xl border border-[#e4dbc9]">
			{#each daftarAmanah as p (p.id)}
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
						<div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#4f5b6d]">
							<span class="font-semibold text-[#1a2332]">
								@{p.username || tampilUsernameAmanah(p.surel)}
							</span>
							<span class="text-[11px] text-[#6d7786]">({p.surel})</span>
						</div>
					</div>

					<div class="flex flex-wrap items-center gap-2">
						<label class="sr-only" for="peran-{p.id}">Peran {p.nama}</label>
						<select
							id="peran-{p.id}"
							value={p.peran}
							onchange={(e) => ubahPeran(p, e.currentTarget)}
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
	{:else if statusMuat !== 'siap'}
		<p class="text-xs text-[#4f5b6d]">
			{statusMuat === 'memuat'
				? 'Memuat daftar amanah…'
				: 'Daftar amanah belum bisa dimuat. Periksa sambungan internet, lalu buka ulang halaman ini.'}
		</p>
	{/if}

	<!-- Form Tambah Amanah Cabang -->
	<form
		onsubmit={tambahAmanah}
		class="space-y-3 rounded-2xl border border-[#e4dbc9] bg-[#fdfcfa] p-4"
	>
		<div class="text-sm font-bold text-[#1a2332]">Tambah Amanah Cabang</div>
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
				<span class="text-xs font-bold text-[#1a2332]">Username masuk</span>
				<input
					type="text"
					bind:value={usernameBaru}
					placeholder="Contoh: ahmad"
					autocapitalize="none"
					spellcheck="false"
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
		{#if pratinjauEmailAuth}
			<p class="text-[11px] text-[#4f5b6d]">
				Alamat Auth di Dashboard Supabase: <strong class="font-mono text-[#1a2332]">{pratinjauEmailAuth}</strong>
			</p>
		{/if}
		{#if galatTambah}
			<p class="text-xs font-bold text-[#b42318]">{galatTambah}</p>
		{/if}
		<div>
			<button type="submit" disabled={sedangSimpan || belumTerdaftar || statusMuat !== 'siap'} class="btn btn-sm btn-gelap btn-kotak">Tambahkan Amanah</button>
		</div>
	</form>
</section>

<!-- Dialog Konfirmasi Cabut Akses -->
{#if konfirmasiCabut}
	<div
		role="dialog"
		aria-modal="true"
		aria-labelledby="judul-cabut-amanah"
		class="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4"
	>
		<button
			type="button"
			aria-label="Tutup konfirmasi"
			onclick={() => (konfirmasiCabut = null)}
			class="fixed inset-0 border-0 bg-[#0b1019]/60 p-0"
		></button>
		<div class="relative z-10 w-full max-w-md space-y-4 rounded-t-3xl border border-[#e4dbc9] bg-white p-5 pb-7 shadow-2xl sm:rounded-3xl sm:p-6">
			<h3 id="judul-cabut-amanah" class="font-serif-judul text-lg font-semibold text-[#1a2332]">
				{konfirmasiCabut.status === 'menunggu' ? 'Batalkan undangan amanah?' : 'Cabut akses amanah ini?'}
			</h3>
			<p class="text-xs leading-relaxed text-[#4f5b6d] sm:text-sm">
				<strong>{konfirmasiCabut.nama}</strong> (@{konfirmasiCabut.username || tampilUsernameAmanah(konfirmasiCabut.surel)}) tidak akan lagi terdaftar di halaman Amanah Cabang.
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
