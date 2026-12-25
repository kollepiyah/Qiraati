<script lang="ts">
	// Layar Baca Mushaf Standar Indonesia 15 Baris (halaman 1..604) disamakan persis dengan
	// QuranBacaView stabil Ammu: render <canvas> 2D bebas artefak, safe-area rapi iOS/Android,
	// ketuk layar untuk bilah navigasi, tekan lama ayat untuk Menu Mengambang Tindakan Ayat,
	// kaki minimalis (Kiri / No / Kanan), mode tablet & landscape gulir vertikal.
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import { situs } from '#lib/stores/situs.svelte';
	import { appGuru } from '#lib/stores/appGuru.svelte';
	import { amanahApp } from '#lib/stores/amanahApp.svelte';
	import { gantiAlamat, tutupDenganKembali } from '#lib/stores/langkahKembali.svelte';
	import { unduhanMushaf } from '#lib/stores/unduhanMushaf.svelte';
	import LapisanWaqaf from '#lib/components/app/LapisanWaqaf.svelte';
	import LembarAyat from '#lib/components/app/LembarAyat.svelte';
	import LembarPengaturanBaca from '#lib/components/app/LembarPengaturanBaca.svelte';
	import { KUNCI_WAQAF_TERBIT } from '#lib/data/waqafBawaan';
	import {
		ayatDariPosisiBaris,
		DAFTAR_JENIS_TANDA,
		hitungDraftKotakKata,
		JENIS_TANDA,
		juzHalaman,
		susunGarisTanda,
		urlAudioAyat,
		type AyatPosisi,
		type BarisKotakKata,
		type HalamanQuranData,
		type JenisTandaKey,
		type MetaQuran,
		type QariItem,
		type SurahMeta,
		type TandaKoordinat
	} from '#lib/quran/waqaf';
	import { ayatDiTitik, kotakAyat, type BatasHalaman } from '#lib/quran/cari';
	import type { KabarGabung, StatusSimpan } from '#lib/utils/antreanWaqaf';
	import { pesanGabung } from '#lib/utils/pesanWaqaf';
	import { samakanWarnaStatusBar } from '#lib/utils/statusBar';
	import { geserTumpukan, isiHalamanSama } from '#lib/utils/waqafAdmin';
	import {
		ambilWaqafCepat,
		antreanWaqaf,
		lupakanWaqafSegar,
		muatWaqafHalamanSegar,
		waqafSudahSegar
	} from '#lib/quran/waqafCabang';
	import {
		ambilBoxesCepat,
		ambilGambarCepat,
		ambilHalamanCepat,
		ambilMetaCepat,
		bacaBookmarks,
		bacaDaftarQariAktif,
		bacaPrefsQuran,
		catatRecentPage,
		KUNCI_QARI_CABANG,
		muatBatasHalaman,
		muatBoxesHalaman,
		muatGambarHalaman,
		muatHalamanQuran,
		muatMetaQuran,
		pramuatHalaman,
		simpanPrefsQuran,
		toggleBookmark,
		type PenandaAyat,
		type PengaturanBacaQuran
	} from '#lib/quran/layanan';

	const idt = $derived(situs.pengaturan.identitas);
	const halaman = $derived(
		Math.min(604, Math.max(1, Math.trunc(Number(page.params.halaman)) || 1))
	);
	const halamanKanan = $derived(halaman % 2 === 1);
	// Teks, bukan page.url: menutup lembar lewat Kembali mengganti objek alamatnya walau isinya sama
	const ayatDiAlamat = $derived(page.url.searchParams.get('ayat') ?? '');

	let meta = $state<MetaQuran>({ surah: [], juz: [], manzil: [], p2j: {} });
	let pageData = $state<HalamanQuranData | null>(null);
	let imgUrl = $state('');
	let batasHalaman = $state<BatasHalaman | null>(null);
	let batasUntukHal = $state(0);
	let waqafItems = $state<TandaKoordinat[]>([]);
	let memuat = $state(true);
	let galat = $state('');

	let prefs = $state<PengaturanBacaQuran>({
		tampilWaqaf: true,
		qari: 'Alafasy_128kbps',
		temaKertas: 'auto',
		layarMenyala: false
	});
	let daftarQari = $state<QariItem[]>([]);
	let bookmarks = $state<PenandaAyat[]>([]);

	// Kontrol antarmuka identik Ammu: langsung full screen bersih saat dibuka
	let kontrol = $state(false);
	let modeEdit = $state(false);
	let halamanTampil = $state(0);
	let boxesHalaman = $state<BarisKotakKata[]>([]);
	let boxesMemuat = $state(false);
	let editPilihKata = $state<{ rowIdx: number; idxA: number; idxB: number } | null>(null);
	let editOffsetY = $state(0);
	let editTandaTerpilih = $state<string | null>(null);
	let editStatusSimpan = $state<StatusSimpan>('');
	let yakinHapusSemua = $state(false);
	let riwayatVersi = $state(0);

	// Tumpukan undo/redo non-reaktif agar tidak memicu loop Svelte 5
	const MAKS_UNDO = 50;
	const undoPerHal = new Map<number, TandaKoordinat[][]>();
	const redoPerHal = new Map<number, TandaKoordinat[][]>();

	let ayatAktif = $state<AyatPosisi | null>(null);
	let menuAyatBuka = $state(false);
	let sheetTerjemahBuka = $state(false);
	let sheetTabAwal = $state<'terjemah' | 'tafsir'>('terjemah');
	let daftarAyatBuka = $state(false);
	let pengaturanBuka = $state(false);
	let lompatBuka = $state(false);
	let inputLompatHal = $state('1');
	let tabLompat = $state<'halaman' | 'juz' | 'surah'>('halaman');
	let infoToast = $state('');
	let timerToast: ReturnType<typeof setTimeout> | null = null;

	tutupDenganKembali(
		() => menuAyatBuka && Boolean(ayatAktif),
		() => (menuAyatBuka = false)
	);
	tutupDenganKembali(
		() => daftarAyatBuka,
		() => (daftarAyatBuka = false)
	);
	tutupDenganKembali(
		() => lompatBuka,
		() => (lompatBuka = false)
	);

	// Audio murottal
	let audioEl: HTMLAudioElement | null = null;
	let audioKey = $state('');
	let audioSedangMain = $state(false);
	let audioRepeat = $state(false);
	let audioMemuat = $state(false);

	let wakeLockSentinel: { release: () => Promise<void> } | null = null;

	// Elemen DOM & <canvas> 2D untuk render mushaf tanpa CSS invert/blend glitch
	let shellEl = $state<HTMLElement | null>(null);
	let kanvasEl = $state<HTMLElement | null>(null);
	let mushafCanvasEl = $state<HTMLCanvasElement | null>(null);
	let offCanvas: HTMLCanvasElement | null = null;
	let renderSeq = 0;

	// Gestur sentuh (geser halaman + tekan lama ayat 450ms)
	let sentuhMulaiX = 0;
	let sentuhMulaiY = 0;
	let lpTimer: ReturnType<typeof setTimeout> | null = null;
	let lpStartX = 0;
	let lpStartY = 0;
	let baruLongPress = false;
	let seqMuat = 0;

	const sedangGelap = $derived.by(() => {
		if (prefs.temaKertas === 'gelap') return true;
		if (prefs.temaKertas === 'kertas') return false;
		return appGuru.temaAktual === 'gelap';
	});

	const temaKelas = $derived(sedangGelap ? 'mushaf-gelap' : 'mushaf-kertas');

	const surahByNo = $derived(new Map<number, SurahMeta>(meta.surah.map((s) => [s.no, s])));
	// Selama halaman baru dimuat, pageData masih milik halaman sebelumnya; label tidak boleh memakainya
	const dataHalamanIni = $derived(pageData?.p === halaman ? pageData : null);
	const surahUtama = $derived.by<SurahMeta | null>(() => {
		const sn = dataHalamanIni?.s?.[0];
		if (sn) return surahByNo.get(sn) ?? null;
		return meta.surah.filter((s) => s.hal <= halaman).at(-1) ?? null;
	});
	const juzKini = $derived(dataHalamanIni?.j || juzHalaman(meta, halaman));

	const daftarAyatHalaman = $derived.by<AyatPosisi[]>(() => {
		const out: AyatPosisi[] = [];
		const seen = new Set<string>();
		for (const line of pageData?.l || []) {
			for (const w of line.w || []) {
				const k = `${w[0]}:${w[1]}`;
				if (!seen.has(k)) {
					seen.add(k);
					out.push({ surah: w[0], ayat: w[1], key: k });
				}
			}
		}
		return out;
	});

	const bookmarkSet = $derived(new Set(bookmarks.map((b) => b.key)));

	const editorAktif = $derived(modeEdit && amanahApp.aktif);
	const editSiap = $derived(!editorAktif || halamanTampil === halaman);
	const garisHalaman = $derived(susunGarisTanda(waqafItems));

	const editDraft = $derived.by(() => {
		const sel = editPilihKata;
		if (!sel) return null;
		return hitungDraftKotakKata(boxesHalaman[sel.rowIdx], sel.idxA, sel.idxB, editOffsetY);
	});

	const tandaTerpilihList = $derived.by<TandaKoordinat[]>(() => {
		if (!editTandaTerpilih) return [];
		const g = garisHalaman.find((x) => x.id === editTandaTerpilih);
		if (!g) return [];
		return g.ids
			.map((id) => waqafItems.find((t) => t.id === id))
			.filter((t): t is TandaKoordinat => Boolean(t));
	});

	const tandaDiDraft = $derived.by<TandaKoordinat[]>(() => {
		const d = editDraft;
		if (!d) return [];
		return waqafItems.filter(
			(td) => td.x2 >= d.x1 - 1 && td.x1 <= d.x2 + 1 && Math.abs(td.y - d.y) <= 4.5
		);
	});

	const bisaUndo = $derived.by(() => {
		void riwayatVersi;
		return editSiap && (undoPerHal.get(halaman)?.length ?? 0) > 0;
	});

	const bisaRedo = $derived.by(() => {
		void riwayatVersi;
		return editSiap && (redoPerHal.get(halaman)?.length ?? 0) > 0;
	});

	const kunciSorot = $derived(ayatAktif?.key || ayatDiAlamat);
	const kotakSorot = $derived.by(() => {
		if (!kunciSorot || batasUntukHal !== halaman || !batasHalaman) return [];
		return kotakAyat(batasHalaman, kunciSorot);
	});

	function labelGolongan(tempat?: string): string {
		const t = String(tempat || '').toLowerCase();
		if (t.includes('madin')) return 'Madaniyah';
		if (t.includes('mek') || t.includes('makk')) return 'Makkiyah';
		return tempat || '';
	}

	function tampilInfo(pesan: string) {
		infoToast = pesan;
		if (timerToast) clearTimeout(timerToast);
		// Kalimat panjang tampil lebih lama supaya sempat terbaca
		timerToast = setTimeout(
			() => {
				infoToast = '';
			},
			Math.max(2400, pesan.length * 60)
		);
	}

	function teksArabAyat(surah: number, ayat: number): string {
		const kata: string[] = [];
		for (const line of pageData?.l || []) {
			for (const w of line.w || []) {
				if (w[0] === surah && w[1] === ayat && !w[4]) kata.push(w[3]);
			}
		}
		return kata.join(' ');
	}

	function ubahPrefs(patch: Partial<PengaturanBacaQuran>) {
		prefs = simpanPrefsQuran(patch);
	}

	function hentikanAudio() {
		if (audioEl) {
			audioEl.pause();
			audioEl.removeAttribute('src');
			audioEl.load();
		}
		audioKey = '';
		audioSedangMain = false;
		audioMemuat = false;
	}

	function putarAyat(surah: number, ayat: number, repeat = false) {
		if (!browser) return;
		audioRepeat = repeat;
		const key = `${surah}:${ayat}`;
		if (!audioEl) {
			audioEl = new Audio();
			audioEl.addEventListener('playing', () => {
				audioMemuat = false;
				audioSedangMain = true;
			});
			audioEl.addEventListener('pause', () => {
				audioSedangMain = false;
			});
			audioEl.addEventListener('error', () => {
				if (!audioKey) return;
				audioMemuat = false;
				audioSedangMain = false;
				tampilInfo('Gagal memutar audio murottal (cek koneksi internet).');
			});
			audioEl.addEventListener('ended', () => {
				if (audioRepeat && audioEl) {
					audioEl.currentTime = 0;
					audioEl.play().catch(() => {});
					return;
				}
				const idx = daftarAyatHalaman.findIndex((x) => x.key === audioKey);
				if (idx >= 0 && idx + 1 < daftarAyatHalaman.length) {
					const lanjut = daftarAyatHalaman[idx + 1]!;
					putarAyat(lanjut.surah, lanjut.ayat, false);
				} else {
					audioSedangMain = false;
					audioKey = '';
				}
			});
		}

		audioKey = key;
		ayatAktif = { surah, ayat, key };
		audioMemuat = true;
		audioEl.src = urlAudioAyat(surah, ayat, prefs.qari, daftarQari);
		audioEl.play().catch((err: unknown) => {
			if (audioKey !== key) return;
			if (err && typeof err === 'object' && 'name' in err && err.name === 'AbortError') return;
			audioMemuat = false;
			audioSedangMain = false;
		});
		menuAyatBuka = false;
	}

	function toggleJedaAudio() {
		if (!audioEl || !audioKey) return;
		if (audioEl.paused) audioEl.play().catch(() => {});
		else audioEl.pause();
	}

	function pindahHalaman(target: number) {
		const p = Math.min(604, Math.max(1, Math.trunc(Number(target) || 1)));
		if (p === halaman) return;
		hentikanAudio();
		ayatAktif = null;
		batalEditSeleksi();
		menuAyatBuka = false;
		sheetTerjemahBuka = false;
		daftarAyatBuka = false;
		lompatBuka = false;
		const manzilQ = page.url.searchParams.get('manzil');
		void gantiAlamat(`/app/quran/${p}${manzilQ ? `?manzil=${manzilQ}` : ''}`);
	}

	// ── Editor Waqaf · Washal · Ibtida' presisi kotak kata (1-to-1 Ammu) ──
	function batalEditSeleksi() {
		editPilihKata = null;
		editOffsetY = 0;
		editTandaTerpilih = null;
		yakinHapusSemua = false;
	}

	function kataTerpilih(rIdx: number, wIdx: number): boolean {
		const sel = editPilihKata;
		if (!sel || sel.rowIdx !== rIdx) return false;
		const a = Math.min(sel.idxA, sel.idxB);
		const b = Math.max(sel.idxA, sel.idxB);
		return wIdx >= a && wIdx <= b;
	}

	function ketukKataEdit(rIdx: number, wIdx: number) {
		if (!editorAktif || !editSiap) return;
		editTandaTerpilih = null;
		editOffsetY = 0;
		yakinHapusSemua = false;
		const sel = editPilihKata;
		if (!sel || sel.rowIdx !== rIdx) {
			editPilihKata = { rowIdx: rIdx, idxA: wIdx, idxB: wIdx };
			return;
		}
		if (sel.idxA === wIdx && sel.idxB === wIdx) {
			editPilihKata = null;
			return;
		}
		editPilihKata = { rowIdx: rIdx, idxA: sel.idxA, idxB: wIdx };
	}

	function pilihTandaEdit(idGaris: string) {
		if (!editorAktif || !editSiap) return;
		editPilihKata = null;
		editOffsetY = 0;
		yakinHapusSemua = false;
		editTandaTerpilih = editTandaTerpilih === idGaris ? null : idGaris;
	}

	async function muatBoxesAktif(p: number) {
		const cached = ambilBoxesCepat(p);
		if (cached) {
			boxesHalaman = cached;
			boxesMemuat = false;
			if (p < 604) muatBoxesHalaman(p + 1).catch(() => {});
			if (p > 1) muatBoxesHalaman(p - 1).catch(() => {});
			return;
		}
		boxesHalaman = [];
		boxesMemuat = true;
		try {
			const data = await muatBoxesHalaman(p);
			if (halaman === p) boxesHalaman = data;
			if (p < 604) muatBoxesHalaman(p + 1).catch(() => {});
			if (p > 1) muatBoxesHalaman(p - 1).catch(() => {});
		} catch {
			if (halaman === p) boxesHalaman = [];
		} finally {
			if (halaman === p) boxesMemuat = false;
		}
	}

	function segarkanWaqaf(p: number) {
		const editor = editorAktif;
		muatWaqafHalamanSegar(p, { untukSunting: editor })
			.then((dasar) => {
				// Jawaban untuk mode lama dilewati: mode sunting wajib punya dasar suntingannya sendiri
				if (halaman !== p || editor !== editorAktif) return;
				if (editor) antreanWaqaf.mulai(p, dasar);
				tampilkanTanda(p, antreanWaqaf.isi(p) ?? dasar.tanda);
				halamanTampil = p;
			})
			.catch(() => {
				if (halaman !== p || !editorAktif || editSiap) return;
				modeEdit = false;
				tampilInfo(
					'Tanda waqaf halaman ini belum terbaca. Tekan Edit lagi setelah internet tersambung.'
				);
			});
	}

	/** Isi yang datang dari luar tidak boleh diurungkan seolah-olah suntingan sendiri. */
	function tampilkanTanda(p: number, tanda: TandaKoordinat[]) {
		if (isiHalamanSama(tanda, waqafItems)) return;
		waqafItems = tanda;
		undoPerHal.delete(p);
		redoPerHal.delete(p);
		riwayatVersi += 1;
	}

	function toggleModeEdit() {
		if (!amanahApp.aktif) return;
		modeEdit = !modeEdit;
		batalEditSeleksi();
		menuAyatBuka = false;
		if (modeEdit) {
			kontrol = true;
			void muatBoxesAktif(halaman);
			// Dasar suntingan wajib data server terbaru, bukan salinan lokal
			halamanTampil = 0;
			segarkanWaqaf(halaman);
			return;
		}
		antreanWaqaf.akhiriRangkaian();
		if (editStatusSimpan === 'gagal') {
			tampilInfo(
				'Suntingan terakhir belum tersimpan. Biarkan aplikasi terbuka, nanti dikirim otomatis saat internet tersambung.'
			);
		}
	}

	function kirimSuntingan(p: number, isi: TandaKoordinat[], barisRiwayatBaru = false) {
		const oleh = amanahApp.username || 'Amanah Cabang';
		antreanWaqaf.ubah(p, $state.snapshot(isi), oleh, barisRiwayatBaru);
	}

	/** Suntingan orang lain ikut masuk saat menyimpan: layar, Urungkan, dan Ulangi disesuaikan. */
	function terapkanGabungan(kabar: KabarGabung) {
		const p = kabar.halaman;
		for (const tumpukan of [undoPerHal, redoPerHal]) {
			tumpukan.set(p, geserTumpukan(tumpukan.get(p) ?? [], kabar.dikirim, kabar.hasil));
		}
		riwayatVersi += 1;
		if (halaman === p) {
			waqafItems = kabar.tampil;
			const hilang = !garisHalaman.some((g) => g.id === editTandaTerpilih);
			if (editTandaTerpilih && hilang) batalEditSeleksi();
		}
		tampilInfo(pesanGabung(kabar, amanahApp.username));
	}

	function terapkanPerubahanWaqaf(next: TandaKoordinat[], barisRiwayatBaru = false) {
		if (!editorAktif || !editSiap) return;
		const p = halaman;
		const stack = undoPerHal.get(p) || [];
		stack.push(waqafItems.slice());
		if (stack.length > MAKS_UNDO) stack.shift();
		undoPerHal.set(p, stack);
		redoPerHal.delete(p);
		riwayatVersi += 1;
		waqafItems = next;
		kirimSuntingan(p, next, barisRiwayatBaru);
	}

	function aksiUndo() {
		if (!bisaUndo) return;
		const p = halaman;
		const prev = undoPerHal.get(p)!.pop()!;
		const redo = redoPerHal.get(p) || [];
		redo.push(waqafItems.slice());
		redoPerHal.set(p, redo);
		riwayatVersi += 1;
		waqafItems = prev;
		batalEditSeleksi();
		kirimSuntingan(p, prev);
	}

	function aksiRedo() {
		if (!bisaRedo) return;
		const p = halaman;
		const next = redoPerHal.get(p)!.pop()!;
		const stack = undoPerHal.get(p) || [];
		stack.push(waqafItems.slice());
		undoPerHal.set(p, stack);
		riwayatVersi += 1;
		waqafItems = next;
		batalEditSeleksi();
		kirimSuntingan(p, next);
	}

	function pasangTandaEdit(jenis: JenisTandaKey) {
		const d = editDraft;
		if (!d) return;
		const id = `xy:${d.x1}-${d.x2}@${d.y}:${jenis}:${Date.now().toString(36)}`;
		const next: TandaKoordinat[] = [...waqafItems, { id, jenis, x1: d.x1, x2: d.x2, y: d.y }];
		terapkanPerubahanWaqaf(next);
		batalEditSeleksi();
	}

	function geserDraftVertikal(delta: number) {
		if (!editPilihKata) return;
		editOffsetY = Math.round((editOffsetY + delta) * 100) / 100;
	}

	function ubahJenisTanda(idTanda: string, jenis: JenisTandaKey) {
		const next = waqafItems.map((x) => (x.id === idTanda ? { ...x, jenis } : x));
		editTandaTerpilih = null;
		terapkanPerubahanWaqaf(next);
	}

	function hapusTandaEdit(idHapus: string) {
		const next = waqafItems.filter((x) => x.id !== idHapus);
		editTandaTerpilih = null;
		terapkanPerubahanWaqaf(next);
	}

	function hapusTandaDiDraft() {
		const ids = new Set(tandaDiDraft.map((x) => x.id));
		if (!ids.size) return;
		const next = waqafItems.filter((x) => !ids.has(x.id));
		batalEditSeleksi();
		terapkanPerubahanWaqaf(next);
	}

	function hapusSemuaTandaHalaman() {
		if (!waqafItems.length) return;
		if (!yakinHapusSemua) {
			yakinHapusSemua = true;
			return;
		}
		batalEditSeleksi();
		// Baris riwayat sendiri, supaya isi sebelum dikosongkan bisa dikembalikan dari panel
		terapkanPerubahanWaqaf([], true);
	}

	function geserAyatAktif(arah: 1 | -1) {
		const list = daftarAyatHalaman;
		if (!list.length || !ayatAktif) return;
		const idx = list.findIndex((x) => x.key === ayatAktif?.key);
		if (idx < 0) return;
		const tujuan = list[idx + arah];
		if (tujuan) ayatAktif = tujuan;
	}

	function bukaTerjemahTafsir(tabAwal: 'terjemah' | 'tafsir' = 'terjemah') {
		if (!ayatAktif) return;
		menuAyatBuka = false;
		sheetTabAwal = tabAwal;
		sheetTerjemahBuka = true;
	}

	function putarDariDaftar(a: AyatPosisi) {
		daftarAyatBuka = false;
		putarAyat(a.surah, a.ayat, false);
	}

	function bukaTafsirDariDaftar(a: AyatPosisi) {
		ayatAktif = a;
		daftarAyatBuka = false;
		bukaTerjemahTafsir('tafsir');
	}

	function aksiBookmark() {
		if (!ayatAktif) return;
		const s = surahByNo.get(ayatAktif.surah);
		const { added, list } = toggleBookmark({
			surah: ayatAktif.surah,
			ayat: ayatAktif.ayat,
			halaman,
			surahNama: s?.nama || `Surah ${ayatAktif.surah}`,
			surahArab: s?.arab || ''
		});
		bookmarks = list;
		menuAyatBuka = false;
		tampilInfo(added ? 'Ayat ditandai.' : 'Penanda ayat dihapus.');
	}

	function teksSalinAyat(): string {
		if (!ayatAktif) return '';
		const { surah, ayat, key } = ayatAktif;
		const s = surahByNo.get(surah);
		const arab = teksArabAyat(surah, ayat);
		const tr = pageData?.tr?.[key] || '';
		return `${arab}\n\n"${tr}"\n(QS. ${s?.nama || surah}: ${ayat})`;
	}

	async function salinAyat() {
		const teks = teksSalinAyat();
		menuAyatBuka = false;
		try {
			await navigator.clipboard.writeText(teks);
			tampilInfo('Ayat disalin.');
		} catch {
			tampilInfo('Salin tidak didukung di perangkat ini.');
		}
	}

	async function bagikanAyat() {
		const teks = teksSalinAyat();
		menuAyatBuka = false;
		if (typeof navigator !== 'undefined' && navigator.share) {
			try {
				await navigator.share({ text: teks });
				return;
			} catch {
				return;
			}
		}
		await salinAyat();
	}

	// ── Interaksi persis Ammu: ketuk layar = bilah navigasi, tekan lama 450ms = Menu Ayat ──
	function koordinatPersen(ev: PointerEvent): { x: number; y: number } | null {
		const el = kanvasEl;
		if (!el) return null;
		const r = el.getBoundingClientRect();
		if (!r.width || !r.height) return null;
		const x = Math.min(100, Math.max(0, ((ev.clientX - r.left) / r.width) * 100));
		const y = Math.min(100, Math.max(0, ((ev.clientY - r.top) / r.height) * 100));
		return { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 };
	}

	function batalLongPress() {
		if (lpTimer) {
			clearTimeout(lpTimer);
			lpTimer = null;
		}
	}

	function onKanvasPointerDown(ev: PointerEvent) {
		if (editorAktif) return;
		batalLongPress();
		lpStartX = ev.clientX || 0;
		lpStartY = ev.clientY || 0;
		const pt = koordinatPersen(ev);
		if (!pt) return;
		lpTimer = setTimeout(() => {
			lpTimer = null;
			const tepat = batasUntukHal === halaman ? ayatDiTitik(batasHalaman, pt.x, pt.y) : null;
			const ketemu =
				tepat ||
				(pageData ? ayatDariPosisiBaris(pageData, pt.y, pt.x) : null) ||
				daftarAyatHalaman[0] ||
				null;
			if (!ketemu) return;
			baruLongPress = true;
			ayatAktif = ketemu;
			menuAyatBuka = true;
			try {
				navigator.vibrate?.(15);
			} catch {
				// Abaikan bila getar tidak didukung
			}
			setTimeout(() => {
				baruLongPress = false;
			}, 350);
		}, 450);
	}

	function onKanvasPointerMove(ev: PointerEvent) {
		if (!lpTimer) return;
		const dx = Math.abs((ev.clientX || 0) - lpStartX);
		const dy = Math.abs((ev.clientY || 0) - lpStartY);
		if (dx > 10 || dy > 10) batalLongPress();
	}

	function onKanvasPointerUp() {
		batalLongPress();
	}

	function onKetukLayar(e: MouseEvent) {
		// Bilah atas disaring di sini, bukan dengan menghentikan kliknya: tautan yang kliknya terhenti
		// memuat ulang seluruh aplikasi, dan suntingan yang belum terkirim ikut hilang
		if ((e.target as Element | null)?.closest('.mushaf-header')) return;
		if (baruLongPress) return;
		if (menuAyatBuka) {
			menuAyatBuka = false;
			return;
		}
		if (editorAktif) return;
		kontrol = !kontrol;
	}

	function onSentuhMulai(e: TouchEvent) {
		if (editorAktif || e.touches.length !== 1) return;
		sentuhMulaiX = e.touches[0]!.clientX;
		sentuhMulaiY = e.touches[0]!.clientY;
	}

	function onSentuhSelesai(e: TouchEvent) {
		if (
			editorAktif ||
			menuAyatBuka ||
			sheetTerjemahBuka ||
			pengaturanBuka ||
			lompatBuka ||
			daftarAyatBuka
		) {
			return;
		}
		const t = e.changedTouches?.[0];
		if (!t) return;
		const dx = t.clientX - sentuhMulaiX;
		const dy = t.clientY - sentuhMulaiY;
		if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
			// Arah mushaf Arab: geser ke kanan = halaman berikutnya; geser ke kiri = sebelumnya
			if (dx > 0) pindahHalaman(halaman + 1);
			else pindahHalaman(halaman - 1);
		}
	}

	async function simpanSemuaOffline() {
		if (await unduhanMushaf.mulai()) tampilInfo("604 halaman Al-Qur'an berhasil disimpan offline.");
	}

	function jalankanLompatHalaman(e: SubmitEvent) {
		e.preventDefault();
		const target = Math.min(604, Math.max(1, Math.trunc(Number(inputLompatHal) || 1)));
		pindahHalaman(target);
	}

	// Render gambar mushaf ke <canvas> 2D transparan (identik Ammu, bebas artefak invert/blend)
	function renderMushafKeKanvas(url: string, cv: HTMLCanvasElement, gelap: boolean) {
		const seq = ++renderSeq;
		const im = new Image();
		im.crossOrigin = 'anonymous';
		im.onload = () => {
			if (seq !== renderSeq) return;
			const w = im.naturalWidth || 720;
			const h = im.naturalHeight || 1355;
			if (!offCanvas) offCanvas = document.createElement('canvas');
			if (offCanvas.width !== w || offCanvas.height !== h) {
				offCanvas.width = w;
				offCanvas.height = h;
			}
			const offCtx = offCanvas.getContext('2d', { willReadFrequently: true });
			if (!offCtx) return;
			offCtx.drawImage(im, 0, 0, w, h);
			try {
				const imgData = offCtx.getImageData(0, 0, w, h);
				const d = imgData.data;
				const fgR = gelap ? 240 : 27;
				const fgG = gelap ? 236 : 25;
				const fgB = gelap ? 226 : 22;
				for (let i = 0; i < d.length; i += 4) {
					const alpha = 255 - d[i]!;
					d[i] = fgR;
					d[i + 1] = fgG;
					d[i + 2] = fgB;
					d[i + 3] = alpha;
				}
				if (cv.width !== w || cv.height !== h) {
					cv.width = w;
					cv.height = h;
				}
				const ctx = cv.getContext('2d');
				if (ctx) ctx.putImageData(imgData, 0, 0);
			} catch {
				// Cadangan bila peramban menolak getImageData
				if (cv.width !== w || cv.height !== h) {
					cv.width = w;
					cv.height = h;
				}
				const ctx = cv.getContext('2d');
				if (ctx) ctx.drawImage(im, 0, 0, w, h);
			}
		};
		im.onerror = () => {
			if (seq !== renderSeq) return;
			const p = halaman;
			muatGambarHalaman(p)
				.then((u) => {
					if (halaman === p && u && u !== url) imgUrl = u;
					else if (halaman === p) galat = 'Gagal menampilkan halaman mushaf.';
				})
				.catch(() => {
					if (halaman === p) galat = 'Gagal menampilkan halaman mushaf.';
				});
		};
		im.src = url;
	}

	$effect(() => {
		if (!browser) return;
		const url = imgUrl;
		const cv = mushafCanvasEl;
		const gelap = sedangGelap;
		if (!url || !cv) return;
		renderMushafKeKanvas(url, cv, gelap);
	});

	// Bilah status, latar luar, dan garis Home ikut warna kertas/gelap mushaf (warnanya di app.css)
	$effect(() => {
		if (!browser) return;
		const html = document.documentElement;
		html.dataset.appMushaf = sedangGelap ? 'gelap' : 'kertas';
		samakanWarnaStatusBar();
		return () => {
			delete html.dataset.appMushaf;
			samakanWarnaStatusBar();
		};
	});

	// Gulir ke ayat tujuan pada mode mendatar (landscape) saat membuka dari pencarian/penanda
	$effect(() => {
		if (!browser || memuat) return;
		const k = kotakSorot;
		if (!k.length || !shellEl || !kanvasEl) return;
		if (shellEl.scrollHeight <= shellEl.clientHeight + 4) return;
		const r = kanvasEl.getBoundingClientRect();
		const atas = r.top - shellEl.getBoundingClientRect().top + shellEl.scrollTop;
		shellEl.scrollTo({
			top: Math.max(0, atas + (k[0]!.y / 100) * r.height - shellEl.clientHeight * 0.3)
		});
	});

	// Muat data halaman setiap kali nomor halaman berubah
	$effect(() => {
		if (!browser) return;
		const p = halaman;
		const seq = ++seqMuat;
		galat = '';
		inputLompatHal = String(p);
		boxesHalaman = [];
		batalEditSeleksi();
		waqafItems = antreanWaqaf.isi(p) ?? ambilWaqafCepat(p);
		if (antreanWaqaf.tertunda(p) || (waqafSudahSegar(p) && !(modeEdit && amanahApp.aktif))) {
			halamanTampil = p;
		} else {
			halamanTampil = 0;
		}

		const selesaiSiapkan = (m: MetaQuran, pg: HalamanQuranData | null) => {
			const s0 = pg?.s?.[0]
				? m.surah.find((x) => x.no === pg.s?.[0])
				: m.surah.filter((x) => x.hal <= p).at(-1);
			catatRecentPage({
				halaman: p,
				surahNama: s0?.nama || `Halaman ${p}`,
				surahArab: s0?.arab || '',
				juz: pg?.j || juzHalaman(m, p) || 1
			});
			pramuatHalaman(p + 1);
			pramuatHalaman(p + 2);
			pramuatHalaman(p - 1);
			pramuatHalaman(p - 2);
			if (modeEdit && amanahApp.aktif) {
				void muatBoxesAktif(p);
			}
			shellEl?.scrollTo?.({ top: 0 });
			segarkanWaqaf(p);

			muatBatasHalaman(p)
				.then((b) => {
					if (seq !== seqMuat) return;
					batasHalaman = b;
					batasUntukHal = p;
				})
				.catch(() => {});

			if (ayatDiAlamat) {
				const [sStr, aStr] = ayatDiAlamat.split(':');
				const sNo = Number(sStr);
				const aNo = Number(aStr);
				if (sNo && aNo) {
					ayatAktif = { surah: sNo, ayat: aNo, key: `${sNo}:${aNo}` };
				}
			}
		};

		const cMeta = ambilMetaCepat();
		const cPg = ambilHalamanCepat(p);
		const cImg = ambilGambarCepat(p);
		if (cMeta && cPg && cImg) {
			meta = cMeta;
			pageData = cPg;
			imgUrl = cImg;
			memuat = false;
			selesaiSiapkan(cMeta, cPg);
			return;
		}

		if (!imgUrl) memuat = true;
		(async () => {
			try {
				const [m, urlGbr, pgRes] = await Promise.all([
					// Dipasang begitu ada: gambar yang gagal dimuat tidak boleh ikut menghilangkan juz dan daftar surah
					muatMetaQuran().then((indeks) => {
						meta = indeks;
						return indeks;
					}),
					muatGambarHalaman(p),
					muatHalamanQuran(p).catch(() => null)
				]);
				if (seq !== seqMuat) return;
				imgUrl = urlGbr;
				pageData = pgRes;
				selesaiSiapkan(m, pgRes);
			} catch (e) {
				if (seq === seqMuat) {
					// Ayat dan gambar halaman sebelumnya jangan tertinggal di bawah nomor halaman ini
					pageData = null;
					imgUrl = '';
					galat =
						e instanceof Error
							? e.message
							: `Halaman ${p} belum dapat dibuka. Periksa sambungan internet atau simpan mushaf di ponsel.`;
				}
			} finally {
				if (seq === seqMuat) memuat = false;
			}
		})();
	});

	$effect(() =>
		antreanWaqaf.pasang({
			status: (status) => (editStatusSimpan = status),
			gabung: terapkanGabungan,
			gagal: (hal, pesan) => tampilInfo(`Hal. ${hal} belum tersimpan: ${pesan}`),
			riwayatGagal: (hal) =>
				tampilInfo(`Tanda hal. ${hal} tersimpan, tetapi riwayatnya belum tercatat.`)
		})
	);

	// Daftar cabang bisa tiba dari database sesudah halaman terbuka
	$effect(() => {
		void situs.versiQari;
		daftarQari = bacaDaftarQariAktif();
	});

	// Inisialisasi preferensi, simpanan, pintasan keyboard, & sinkronisasi cabang
	$effect(() => {
		if (!browser) return;
		prefs = bacaPrefsQuran();
		bookmarks = bacaBookmarks();
		void unduhanMushaf.periksa();

		const onKey = (e: KeyboardEvent) => {
			const target = e.target as HTMLElement | null;
			if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
			if (menuAyatBuka || sheetTerjemahBuka || pengaturanBuka || lompatBuka || daftarAyatBuka) {
				if (e.key === 'Escape') {
					menuAyatBuka = false;
					lompatBuka = false;
					daftarAyatBuka = false;
				}
				return;
			}
			if (editorAktif && (e.ctrlKey || e.metaKey)) {
				const k = e.key.toLowerCase();
				if (k === 'z' && !e.shiftKey) {
					e.preventDefault();
					aksiUndo();
					return;
				}
				if (k === 'y' || (k === 'z' && e.shiftKey)) {
					e.preventDefault();
					aksiRedo();
					return;
				}
			}
			if (e.key === 'ArrowLeft') pindahHalaman(halaman + 1);
			else if (e.key === 'ArrowRight') pindahHalaman(halaman - 1);
		};

		const onStorage = (e: StorageEvent) => {
			if (e.key === KUNCI_WAQAF_TERBIT && !editorAktif) {
				lupakanWaqafSegar();
				tampilkanTanda(halaman, antreanWaqaf.isi(halaman) ?? ambilWaqafCepat(halaman));
			}
			if (e.key === KUNCI_QARI_CABANG) daftarQari = bacaDaftarQariAktif();
		};

		window.addEventListener('keydown', onKey);
		window.addEventListener('storage', onStorage);
		return () => {
			antreanWaqaf.akhiriRangkaian();
			antreanWaqaf.kirimSekarang();
			window.removeEventListener('keydown', onKey);
			window.removeEventListener('storage', onStorage);
			batalLongPress();
			hentikanAudio();
			if (timerToast) clearTimeout(timerToast);
		};
	});

	// Pendengar sentuh pasif untuk geser halaman mushaf
	$effect(() => {
		if (!browser || !shellEl) return;
		const el = shellEl;
		el.addEventListener('touchstart', onSentuhMulai, { passive: true });
		el.addEventListener('touchend', onSentuhSelesai, { passive: true });
		return () => {
			el.removeEventListener('touchstart', onSentuhMulai);
			el.removeEventListener('touchend', onSentuhSelesai);
		};
	});

	// WakeLock agar layar tidak meredup saat membaca
	$effect(() => {
		if (!browser || !('wakeLock' in navigator)) return;
		const aktif = prefs.layarMenyala;

		async function mintaKunci() {
			if (!aktif || document.visibilityState !== 'visible') return;
			try {
				const wl = (
					navigator as unknown as {
						wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> };
					}
				).wakeLock;
				if (wl) wakeLockSentinel = await wl.request('screen');
			} catch {
				// Abaikan bila peramban menolak sementara
			}
		}

		function lepasKunci() {
			if (wakeLockSentinel) {
				wakeLockSentinel.release().catch(() => {});
				wakeLockSentinel = null;
			}
		}

		if (aktif) void mintaKunci();
		else lepasKunci();

		const onVis = () => {
			if (document.visibilityState === 'visible' && aktif) void mintaKunci();
		};
		document.addEventListener('visibilitychange', onVis);
		return () => {
			document.removeEventListener('visibilitychange', onVis);
			lepasKunci();
		};
	});
</script>

<svelte:head>
	<title>Halaman {halaman} - Al-Qur'an 15 Baris - {idt.nama_situs}</title>
</svelte:head>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	bind:this={shellEl}
	onclick={onKetukLayar}
	class="mushaf-shell relative flex h-dvh flex-col overflow-hidden select-none {temaKelas}"
>
	<!-- ===== BILAH ATAS (muncul saat layar diketuk / mode edit; tanpa blur agar tajam di iOS 26) ===== -->
	{#if kontrol || editorAktif}
		<header
			class="mushaf-header fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-2 px-3 pb-2"
			style="padding-top: calc(env(safe-area-inset-top, 0px) + 0.85rem); background: var(--mushaf-bg); border-bottom: 1px solid var(--mushaf-border);"
		>
			<a
				href="/app/quran"
				aria-label="Kembali ke indeks Al-Qur'an"
				class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl no-underline transition hover:bg-black/5"
				style="color: var(--mushaf-fg);"
			>
				<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<path d="m15 18-6-6 6-6" />
				</svg>
			</a>

			<button
				type="button"
				onclick={() => (lompatBuka = true)}
				class="min-w-0 flex-1 rounded-xl px-2 py-1 text-center transition hover:bg-black/5"
				style="color: var(--mushaf-fg);"
			>
				<p class="m-0 truncate text-xs font-extrabold">
					{surahUtama?.nama || `Halaman ${halaman}`}
				</p>
				<p class="angka m-0 truncate text-[10.5px] opacity-70">
					{juzKini ? `Juz ${juzKini} · ` : ''}Hal. {halaman} / 604
				</p>
			</button>

			<div class="flex shrink-0 items-center gap-0.5">
				{#if !editorAktif}
					<button
						type="button"
						aria-label="Daftar ayat halaman ini"
						title="Daftar ayat & terjemahan halaman ini"
						onclick={() => (daftarAyatBuka = true)}
						class="inline-flex h-10 w-10 items-center justify-center rounded-xl transition hover:bg-black/5"
						style="color: var(--mushaf-fg);"
					>
						<svg class="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<line x1="8" y1="6" x2="21" y2="6" />
							<line x1="8" y1="12" x2="21" y2="12" />
							<line x1="8" y1="18" x2="21" y2="18" />
							<circle cx="4" cy="6" r="1" fill="currentColor" />
							<circle cx="4" cy="12" r="1" fill="currentColor" />
							<circle cx="4" cy="18" r="1" fill="currentColor" />
						</svg>
					</button>

					<a
						href="/app/quran?tab=cari"
						aria-label="Cari ayat"
						title="Cari ayat"
						class="inline-flex h-10 w-10 items-center justify-center rounded-xl no-underline transition hover:bg-black/5"
						style="color: var(--mushaf-fg);"
					>
						<svg class="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<circle cx="11" cy="11" r="7.5" />
							<path d="m20 20-3.8-3.8" />
						</svg>
					</a>
				{/if}

				{#if amanahApp.aktif}
					<button
						type="button"
						onclick={toggleModeEdit}
						class="inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-[11px] font-extrabold transition"
						style={editorAktif
							? 'background-color: #c58f5c; color: #171008; border: 1px solid #c58f5c;'
							: 'border: 1px solid var(--mushaf-border); color: var(--mushaf-fg);'}
					>
						<svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d="M12 20h9" />
							<path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
						</svg>
						<span>{editorAktif ? 'Selesai' : 'Edit'}</span>
					</button>
				{/if}

				<button
					type="button"
					aria-label="Pengaturan baca"
					title="Pengaturan baca"
					onclick={() => (pengaturanBuka = true)}
					class="inline-flex h-10 w-10 items-center justify-center rounded-xl transition hover:bg-black/5"
					style="color: var(--mushaf-fg);"
				>
					<svg class="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<line x1="4" y1="21" x2="4" y2="14" />
						<line x1="4" y1="10" x2="4" y2="3" />
						<line x1="12" y1="21" x2="12" y2="12" />
						<line x1="12" y1="8" x2="12" y2="3" />
						<line x1="20" y1="21" x2="20" y2="16" />
						<line x1="20" y1="12" x2="20" y2="3" />
						<line x1="1" y1="14" x2="7" y2="14" />
						<line x1="9" y1="8" x2="15" y2="8" />
						<line x1="17" y1="16" x2="23" y2="16" />
					</svg>
				</button>
			</div>
		</header>
	{/if}

	<!-- ===== KANVAS MUSHAF (MARGIN LEGA DI PORTRAIT, FULL-WIDTH SCROLL VERTIKAL DI LANDSCAPE) ===== -->
	<main
		class="mushaf-main mx-auto flex min-h-0 w-full max-w-[460px] flex-1 flex-col justify-between px-6 sm:px-8 {editorAktif
			? 'mushaf-main-edit'
			: ''}"
		style="padding-top: calc(env(safe-area-inset-top, 0px) + 0.85rem); padding-bottom: max(env(safe-area-inset-bottom, 0px), 0.75rem);"
	>
		<!-- Kepala tipis mushaf — persis Ammu: Kiri (Golongan · Juz), Kanan (No. Surah · Arab · jml ayat) -->
		<div class="mushaf-meta-bar flex shrink-0 items-center justify-between gap-2 pt-1 pb-1 text-[11px]">
			<div class="flex min-w-0 items-center gap-1 truncate">
				{#if surahUtama?.tempat}
					<span class="font-semibold">{labelGolongan(surahUtama.tempat)}</span>
					<span>&middot;</span>
				{/if}
				{#if juzKini}
					<span class="angka">Juz {juzKini}</span>
				{/if}
			</div>
			{#if surahUtama}
				<div class="flex shrink-0 items-center gap-1.5">
					<span class="font-semibold">{surahUtama.no}. {surahUtama.nama}</span>
					{#if surahUtama.arab}
						<span class="font-arab-meta text-sm leading-none">{surahUtama.arab}</span>
					{/if}
					<span class="angka opacity-80">&middot; {surahUtama.ayat} ayat</span>
				</div>
			{:else}
				<span class="angka font-semibold">Hal. {halaman}</span>
			{/if}
		</div>

		<!-- Area halaman mushaf 15 baris + sorotan ayat + lapisan tanda waqaf -->
		{#if memuat}
			<div class="flex flex-1 items-center justify-center text-sm opacity-60">
				Memuat halaman <span class="angka ml-1">{halaman}</span>…
			</div>
		{:else if galat}
			<div class="flex flex-1 flex-col items-center justify-center gap-2.5 px-4 text-center">
				<p class="m-0 text-xs font-semibold text-[#e06c64]">{galat}</p>
				<button
					type="button"
					onclick={(e) => {
						e.stopPropagation();
						window.location.reload();
					}}
					class="min-h-[38px] rounded-xl bg-[#c58f5c] px-4 text-xs font-bold text-[#171008]"
				>
					Coba Lagi
				</button>
			</div>
		{:else if imgUrl}
			<div class="mushaf-stage flex min-h-0 flex-1 items-center justify-center px-2 py-3 sm:px-4 sm:py-5">
				<div
					bind:this={kanvasEl}
					onpointerdown={onKanvasPointerDown}
					onpointermove={onKanvasPointerMove}
					onpointerup={onKanvasPointerUp}
					onpointercancel={batalLongPress}
					oncontextmenu={(e) => e.preventDefault()}
					class="mushaf-frame relative inline-flex"
				>
					<!-- Sorotan ayat terpilih, di belakang kanvas tulisan transparan -->
					{#if kotakSorot.length > 0 && !editorAktif}
						<div aria-hidden="true" class="pointer-events-none absolute inset-0">
							{#each kotakSorot as k, idx (idx)}
								<span
									class="q-sorot"
									style:left="{k.x}%"
									style:top="{k.y}%"
									style:width="{k.w}%"
									style:height="{k.h}%"
								></span>
							{/each}
						</div>
					{/if}

					<canvas
						bind:this={mushafCanvasEl}
						width="720"
						height="1355"
						aria-label="Halaman {halaman} Al-Qur'an"
						class="mushaf-img pointer-events-none relative block h-auto w-auto max-w-full"
					></canvas>

					<!-- Overlay kotak klik kata PDF presisi (aktif hanya saat Mode Edit Amanah) -->
					{#if editorAktif && boxesHalaman.length > 0}
						<div class="absolute inset-0 z-10">
							{#each boxesHalaman as row, rIdx (rIdx)}
								{#each row as box, wIdx (`${rIdx}-${wIdx}`)}
									<button
										type="button"
										aria-label="Baris {rIdx + 1}, kata {wIdx + 1}: pilih untuk tanda waqaf atau ibtida'"
										onclick={(e) => {
											e.stopPropagation();
											ketukKataEdit(rIdx, wIdx);
										}}
										class="q-word-hit {kataTerpilih(rIdx, wIdx) ? 'q-word-hit-on' : ''}"
										style:left="{box[0]}%"
										style:top="{box[1]}%"
										style:width="{Math.max(1.2, box[2] - box[0])}%"
										style:height="{Math.max(1.5, box[3] - box[1] - 0.85)}%"
									></button>
								{/each}
							{/each}
						</div>
					{/if}

					<LapisanWaqaf
						items={waqafItems}
						tampil={prefs.tampilWaqaf || editorAktif}
						gelap={sedangGelap}
						modeEdit={editorAktif}
						tandaTerpilihId={editTandaTerpilih}
						draftGaris={editorAktif ? editDraft : null}
						onPilihTanda={pilihTandaEdit}
					/>
				</div>
			</div>
		{/if}

		<!-- Kaki halaman minimalis persis Ammu: ◀ Kiri · Nomor halaman · Kanan ▶ -->
		<div class="mushaf-meta-bar grid shrink-0 grid-cols-3 items-center pt-1 pb-0.5 text-[11px]">
			<div class="text-left">
				{#if !halamanKanan}
					<span class="inline-flex items-center gap-1 font-semibold opacity-80">
						<span aria-hidden="true" class="text-[9px]">◀</span>Kiri
					</span>
				{/if}
			</div>
			<div class="angka text-center text-xs font-bold opacity-75" style="color: var(--mushaf-fg);">
				{halaman}
			</div>
			<div class="text-right">
				{#if halamanKanan}
					<span class="inline-flex items-center gap-1 font-semibold opacity-80">
						Kanan<span aria-hidden="true" class="text-[9px]">▶</span>
					</span>
				{/if}
			</div>
		</div>
	</main>

	<!-- ===== BAR EDITOR WAQAF · WASHAL · IBTIDA' (KLIK KATA + UNDO/REDO + AUTO-SAVE) ===== -->
	{#if editorAktif}
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
		<footer
			onclick={(e) => e.stopPropagation()}
			class="fixed inset-x-0 bottom-0 z-40 px-3 pt-2 shadow-lg"
			style="padding-bottom: max(env(safe-area-inset-bottom, 0px), 0.7rem); background: var(--mushaf-bg); border-top: 1px solid rgba(197, 143, 92, 0.5);"
		>
			<div class="mx-auto max-w-xl space-y-2">
				<div class="flex items-center justify-between gap-2 text-[11px]">
					<span class="truncate font-bold text-[#c58f5c]">
						{#if boxesMemuat}
							Menyiapkan peta kata…
						{:else if editDraft}
							Ketuk kata akhir (opsional) atau pilih tanda
						{:else if editTandaTerpilih}
							Tanda terpilih
						{:else}
							Ketuk kata untuk menandai
						{/if}
					</span>

					<div class="flex shrink-0 items-center gap-1">
						{#if editStatusSimpan === 'menyimpan'}
							<span class="mr-0.5 text-[10px] font-bold text-[#c58f5c]">Simpan…</span>
						{:else if editStatusSimpan === 'tersimpan'}
							<span class="mr-0.5 text-[10px] font-bold text-emerald-500">Tersimpan</span>
						{:else if editStatusSimpan === 'gagal'}
							<span class="mr-0.5 text-[10px] font-bold text-rose-500">Belum tersimpan</span>
						{/if}
						{#if !editSiap}
							<span class="mr-0.5 text-[10px] font-bold opacity-65">Memuat…</span>
						{/if}

						<button
							type="button"
							disabled={!bisaUndo}
							aria-label="Urungkan"
							title="Undo (Ctrl+Z)"
							onclick={aksiUndo}
							class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[11px] disabled:opacity-30"
							style="border: 1px solid var(--mushaf-border); color: var(--mushaf-fg);"
						>
							<svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<path d="M3 7v6h6" />
								<path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
							</svg>
						</button>
						<button
							type="button"
							disabled={!bisaRedo}
							aria-label="Ulangi"
							title="Redo (Ctrl+Y)"
							onclick={aksiRedo}
							class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[11px] disabled:opacity-30"
							style="border: 1px solid var(--mushaf-border); color: var(--mushaf-fg);"
						>
							<svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<path d="M21 7v6h-6" />
								<path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7" />
							</svg>
						</button>

						{#if editDraft || editTandaTerpilih}
							<button
								type="button"
								onclick={batalEditSeleksi}
								class="ml-1 min-h-[32px] px-2 text-[11px] font-bold opacity-80 hover:opacity-100"
								style="color: var(--mushaf-fg);"
							>
								Batal
							</button>
						{:else}
							<button
								type="button"
								disabled={halaman >= 604}
								aria-label="Halaman berikutnya"
								onclick={() => pindahHalaman(halaman + 1)}
								class="ml-1 inline-flex h-8 items-center justify-center rounded-lg px-2 text-[11px] font-bold disabled:opacity-30"
								style="border: 1px solid var(--mushaf-border); color: var(--mushaf-fg);"
							>
								<svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
									<path d="m15 18-6-6 6-6" />
								</svg>
							</button>
							<span class="angka text-[10.5px] font-bold opacity-80">Hal. {halaman}</span>
							<button
								type="button"
								disabled={halaman <= 1}
								aria-label="Halaman sebelumnya"
								onclick={() => pindahHalaman(halaman - 1)}
								class="inline-flex h-8 items-center justify-center rounded-lg px-2 text-[11px] font-bold disabled:opacity-30"
								style="border: 1px solid var(--mushaf-border); color: var(--mushaf-fg);"
							>
								<svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
									<path d="m9 18 6-6-6-6" />
								</svg>
							</button>
						{/if}
					</div>
				</div>

				{#if editDraft}
					<div class="space-y-1.5">
						<div class="flex items-stretch gap-1.5">
							{#each DAFTAR_JENIS_TANDA as j (j.key)}
								<button
									type="button"
									title={j.ket}
									onclick={() => pasangTandaEdit(j.key)}
									class="flex min-h-[38px] min-w-0 flex-1 items-center justify-center gap-1 rounded-xl border-2 px-1 py-1.5 text-center text-[11px] leading-tight font-extrabold transition"
									style="border-color: {j.warna}; color: {j.warna}; background-color: {j.warna}18;"
								>
									<span
										class="h-2 w-2 shrink-0 rounded-full"
										style="background-color: {j.warna};"
										aria-hidden="true"
									></span>
									<span>{j.tombol}</span>
								</button>
							{/each}
							{#if tandaDiDraft.length > 0}
								<button
									type="button"
									onclick={hapusTandaDiDraft}
									class="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1 rounded-xl bg-rose-600 px-2.5 text-xs font-extrabold text-white"
								>
									Hapus
								</button>
							{/if}
						</div>
						<div class="flex items-center justify-center gap-2 text-[10.5px]">
							<span class="opacity-70">Geser halus posisi:</span>
							<button
								type="button"
								onclick={() => geserDraftVertikal(-0.4)}
								class="min-h-[28px] rounded-md px-2.5 font-bold"
								style="border: 1px solid var(--mushaf-border); color: var(--mushaf-fg);"
							>
								&uarr; Naik
							</button>
							<button
								type="button"
								onclick={() => geserDraftVertikal(0.4)}
								class="min-h-[28px] rounded-md px-2.5 font-bold"
								style="border: 1px solid var(--mushaf-border); color: var(--mushaf-fg);"
							>
								&darr; Turun
							</button>
						</div>
					</div>
				{:else if tandaTerpilihList.length > 0}
					<div class="space-y-1.5">
						{#each tandaTerpilihList as t (t.id)}
							<div class="flex items-center gap-1.5">
								<span
									class="w-[4.5rem] shrink-0 truncate text-[11px] font-extrabold"
									style="color: {JENIS_TANDA[t.jenis].warna};"
								>
									{JENIS_TANDA[t.jenis].tombol}
								</span>
								<div class="flex flex-1 flex-wrap items-center gap-1">
									{#each DAFTAR_JENIS_TANDA.filter((x) => x.key !== t.jenis) as j (j.key)}
										<button
											type="button"
											title="Jadikan {j.tombol}"
											onclick={() => ubahJenisTanda(t.id, j.key)}
											class="min-h-[30px] rounded-lg border px-2 text-[10.5px] font-bold"
											style="border-color: {j.warna}; color: {j.warna};"
										>
											&rarr; {j.tombol}
										</button>
									{/each}
								</div>
								<button
									type="button"
									aria-label="Hapus tanda ini"
									onclick={() => hapusTandaEdit(t.id)}
									class="inline-flex min-h-[32px] shrink-0 items-center justify-center rounded-lg bg-rose-600 px-2.5 text-[11px] font-extrabold text-white"
								>
									Hapus
								</button>
							</div>
						{/each}
					</div>
				{:else if waqafItems.length > 0}
					<div class="flex items-center justify-between gap-2 pt-0.5 text-[11px]">
						<span class="opacity-75">
							<span class="angka">{waqafItems.length}</span> tanda di hal. <span class="angka">{halaman}</span> &middot; ketuk garis untuk ganti / hapus
						</span>
						<button
							type="button"
							disabled={!editSiap}
							onclick={hapusSemuaTandaHalaman}
							class="min-h-[30px] shrink-0 rounded-lg border border-rose-500/40 px-2.5 text-[11px] font-bold text-rose-500 hover:bg-rose-500/10 disabled:opacity-30"
							style={yakinHapusSemua ? 'background-color: #be123c; color: #ffffff;' : ''}
						>
							{yakinHapusSemua ? 'Yakin Hapus?' : 'Hapus Semua'}
						</button>
					</div>
				{/if}
			</div>
		</footer>
	{/if}

	<!-- ===== BILAH BAWAH: AUDIO MINI + SLIDER HALAMAN RTL ===== -->
	{#if (kontrol || audioKey) && !editorAktif}
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
		<footer
			onclick={(e) => e.stopPropagation()}
			class="fixed inset-x-0 bottom-0 z-30 px-3 pt-2 backdrop-blur-md"
			style="padding-bottom: max(env(safe-area-inset-bottom, 0px), 0.65rem); background: var(--mushaf-bar); border-top: 1px solid var(--mushaf-border);"
		>
			<div class="mx-auto max-w-xl space-y-2">
				{#if audioKey}
					<div
						class="flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-xs"
						style="background-color: rgba(197, 143, 92, 0.18);"
					>
						<div class="flex min-w-0 items-center gap-2">
							<button
								type="button"
								aria-label={audioSedangMain ? 'Jeda audio' : 'Putar audio'}
								onclick={toggleJedaAudio}
								class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#c58f5c] text-[#171008]"
							>
								{#if audioMemuat}
									<span class="text-[10px] font-bold">…</span>
								{:else if audioSedangMain}
									<svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
										<rect x="6" y="5" width="4" height="14" rx="1" />
										<rect x="14" y="5" width="4" height="14" rx="1" />
									</svg>
								{:else}
									<svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
										<polygon points="7 5 19 12 7 19 7 5" />
									</svg>
								{/if}
							</button>
							<span class="truncate font-bold">
								QS {audioKey}
								{#if audioRepeat}
									<span class="ml-1 text-[10px] text-[#c58f5c]">(Ulang)</span>
								{/if}
							</span>
						</div>
						<div class="flex shrink-0 items-center gap-1">
							<button
								type="button"
								aria-label="Ulangi ayat"
								aria-pressed={audioRepeat}
								onclick={() => (audioRepeat = !audioRepeat)}
								class="inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-xs font-bold"
								style="background-color: {audioRepeat ? '#c58f5c' : 'transparent'}; color: {audioRepeat
									? '#171008'
									: 'var(--mushaf-fg)'};"
							>
								<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
									<path d="M17 2l4 4-4 4" />
									<path d="M3 11v-1a4 4 0 0 1 4-4h14" />
									<path d="M7 22l-4-4 4-4" />
									<path d="M21 13v1a4 4 0 0 1-4 4H3" />
								</svg>
							</button>
							<button
								type="button"
								aria-label="Hentikan audio"
								onclick={hentikanAudio}
								class="inline-flex h-9 w-9 items-center justify-center opacity-75 hover:opacity-100"
								style="color: var(--mushaf-fg);"
							>
								<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
									<path d="M18 6L6 18M6 6l12 12" />
								</svg>
							</button>
						</div>
					</div>
				{/if}

				{#if kontrol}
					<div class="flex items-center gap-2">
						<button
							type="button"
							disabled={halaman >= 604}
							aria-label="Halaman berikutnya"
							onclick={() => pindahHalaman(halaman + 1)}
							class="inline-flex h-9 shrink-0 items-center justify-center rounded-lg px-2.5 text-xs font-bold disabled:opacity-30"
							style="border: 1px solid var(--mushaf-border); color: var(--mushaf-fg);"
						>
							<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<path d="m15 18-6-6 6-6" />
							</svg>
						</button>
						<input
							type="range"
							min="1"
							max="604"
							dir="rtl"
							value={halaman}
							aria-label="Penggeser halaman mushaf"
							onchange={(e) => pindahHalaman(Number((e.currentTarget as HTMLInputElement).value))}
							class="flex-1 cursor-pointer accent-[#c58f5c]"
						/>
						<button
							type="button"
							disabled={halaman <= 1}
							aria-label="Halaman sebelumnya"
							onclick={() => pindahHalaman(halaman - 1)}
							class="inline-flex h-9 shrink-0 items-center justify-center rounded-lg px-2.5 text-xs font-bold disabled:opacity-30"
							style="border: 1px solid var(--mushaf-border); color: var(--mushaf-fg);"
						>
							<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<path d="m9 18 6-6-6-6" />
							</svg>
						</button>
					</div>
				{/if}
			</div>
		</footer>
	{/if}

	<!-- ===== MENU MENGAMBANG TEKAN LAMA AYAT (PERSIS AMMU / QURAN.COM) ===== -->
	{#if menuAyatBuka && ayatAktif}
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			role="dialog"
			aria-modal="true"
			aria-label="Menu tindakan ayat"
			tabindex="-1"
			onclick={(e) => {
				e.stopPropagation();
				menuAyatBuka = false;
			}}
			class="app-lapis z-50 flex items-center justify-center bg-black/45 p-4"
		>
			<div
				onclick={(e) => e.stopPropagation()}
				class="w-full max-w-xs overflow-hidden rounded-2xl shadow-2xl"
				style="background-color: var(--app-surface); color: var(--app-ink); border: 1px solid var(--app-line);"
			>
				<div
					class="flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-extrabold"
					style="background-color: var(--app-surface-alt); border-bottom: 1px solid var(--app-line);"
				>
					<button
						type="button"
						aria-label="Ayat berikutnya"
						onclick={() => geserAyatAktif(1)}
						class="inline-flex h-9 w-9 items-center justify-center rounded-lg"
						style="color: var(--app-ink);"
					>
						<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d="m15 18-6-6 6-6" />
						</svg>
					</button>
					<span class="truncate">
						QS. {surahByNo.get(ayatAktif.surah)?.nama || `Surah ${ayatAktif.surah}`} : <span class="angka">{ayatAktif.ayat}</span>
					</span>
					<button
						type="button"
						aria-label="Ayat sebelumnya"
						onclick={() => geserAyatAktif(-1)}
						class="inline-flex h-9 w-9 items-center justify-center rounded-lg"
						style="color: var(--app-ink);"
					>
						<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d="m9 18 6-6-6-6" />
						</svg>
					</button>
				</div>

				<div class="divide-y" style="border-color: var(--app-line);">
					<button
						type="button"
						onclick={() => ayatAktif && putarAyat(ayatAktif.surah, ayatAktif.ayat, false)}
						class="flex min-h-[46px] w-full items-center gap-3 px-4 py-3 text-left text-xs font-bold transition hover:opacity-85"
						style="border-color: var(--app-line);"
					>
						<svg class="h-4 w-4 shrink-0" style="color: var(--app-accent-teks);" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
							<polygon points="7 5 19 12 7 19 7 5" />
						</svg>
						<span>Putar Audio <span class="font-normal opacity-65">lanjut di halaman ini</span></span>
					</button>

					<button
						type="button"
						onclick={() => ayatAktif && putarAyat(ayatAktif.surah, ayatAktif.ayat, true)}
						class="flex min-h-[46px] w-full items-center gap-3 px-4 py-3 text-left text-xs font-bold transition hover:opacity-85"
						style="border-color: var(--app-line);"
					>
						<svg class="h-4 w-4 shrink-0" style="color: var(--app-accent-teks);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d="M17 2l4 4-4 4" />
							<path d="M3 11v-1a4 4 0 0 1 4-4h14" />
							<path d="M7 22l-4-4 4-4" />
							<path d="M21 13v1a4 4 0 0 1-4 4H3" />
						</svg>
						<span>Ulang Ayat <span class="font-normal opacity-65">ayat terpilih</span></span>
					</button>

					<button
						type="button"
						onclick={() => bukaTerjemahTafsir('terjemah')}
						class="flex min-h-[46px] w-full items-center gap-3 px-4 py-3 text-left text-xs font-bold transition hover:opacity-85"
						style="border-color: var(--app-line);"
					>
						<svg class="h-4 w-4 shrink-0" style="color: var(--app-accent-teks);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H10a2 2 0 0 1 2 2v16a1.5 1.5 0 0 0-1.5-1.5H4.5A2.5 2.5 0 0 1 2 17V5.5Z" />
							<path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H14a2 2 0 0 0-2 2v16a1.5 1.5 0 0 1 1.5-1.5h6A2.5 2.5 0 0 0 22 17V5.5Z" />
						</svg>
						<span>Terjemah &amp; Tafsir</span>
					</button>

					<button
						type="button"
						onclick={aksiBookmark}
						class="flex min-h-[46px] w-full items-center gap-3 px-4 py-3 text-left text-xs font-bold transition hover:opacity-85"
						style="border-color: var(--app-line);"
					>
						<svg
							class="h-4 w-4 shrink-0"
							style="color: {bookmarkSet.has(ayatAktif.key) ? '#f59e0b' : 'var(--app-accent-teks)'};"
							viewBox="0 0 24 24"
							fill={bookmarkSet.has(ayatAktif.key) ? 'currentColor' : 'none'}
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true"
						>
							<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
						</svg>
						<span>{bookmarkSet.has(ayatAktif.key) ? 'Hapus Penanda (Bookmark)' : 'Tandai Ayat (Bookmark)'}</span>
					</button>

					<button
						type="button"
						onclick={salinAyat}
						class="flex min-h-[46px] w-full items-center gap-3 px-4 py-3 text-left text-xs font-bold transition hover:opacity-85"
						style="border-color: var(--app-line);"
					>
						<svg class="h-4 w-4 shrink-0" style="color: var(--app-accent-teks);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<rect x="9" y="9" width="13" height="13" rx="2" />
							<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
						</svg>
						<span>Salin Ayat &amp; Terjemah</span>
					</button>

					<button
						type="button"
						onclick={bagikanAyat}
						class="flex min-h-[46px] w-full items-center gap-3 px-4 py-3 text-left text-xs font-bold transition hover:opacity-85"
						style="border-color: var(--app-line);"
					>
						<svg class="h-4 w-4 shrink-0" style="color: var(--app-accent-teks);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<circle cx="18" cy="5" r="3" />
							<circle cx="6" cy="12" r="3" />
							<circle cx="18" cy="19" r="3" />
							<line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
							<line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
						</svg>
						<span>Bagikan…</span>
					</button>
				</div>
			</div>
		</div>
	{/if}

	<!-- ===== SHEET DAFTAR AYAT HALAMAN INI (PERSIS AMMU) ===== -->
	{#if daftarAyatBuka}
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			role="dialog"
			aria-modal="true"
			aria-label="Daftar ayat halaman ini"
			tabindex="-1"
			onclick={(e) => {
				e.stopPropagation();
				daftarAyatBuka = false;
			}}
			class="app-lapis app-lapis-tengah z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
		>
			<div
				onclick={(e) => e.stopPropagation()}
				class="flex max-h-[80dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl shadow-2xl sm:rounded-3xl"
				style="background-color: var(--app-surface); color: var(--app-ink); border: 1px solid var(--app-line); padding-bottom: var(--aman-lembar);"
			>
				<div
					class="flex items-center justify-between px-4 py-3"
					style="border-bottom: 1px solid var(--app-line);"
				>
					<h3 class="m-0 text-sm font-bold">Ayat di Halaman <span class="angka">{halaman}</span></h3>
					<button
						type="button"
						aria-label="Tutup daftar ayat"
						onclick={() => (daftarAyatBuka = false)}
						class="inline-flex h-9 w-9 items-center justify-center rounded-lg"
						style="color: var(--app-muted);"
					>
						<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true">
							<path d="M18 6L6 18M6 6l12 12" />
						</svg>
					</button>
				</div>

				<div class="flex-1 overflow-y-auto divide-y" style="border-color: var(--app-line);">
					{#if daftarAyatHalaman.length === 0}
						<p class="px-4 py-8 text-center text-xs" style="color: var(--app-muted);">
							Daftar ayat halaman ini membutuhkan data teks mushaf.
						</p>
					{:else}
						{#each daftarAyatHalaman as a (a.key)}
							<div class="space-y-1.5 px-4 py-3" style="border-color: var(--app-line);">
								<div class="flex items-center justify-between gap-2">
									<span class="text-xs font-extrabold" style="color: var(--app-accent-teks);">
										QS. {surahByNo.get(a.surah)?.nama || `Surah ${a.surah}`} : <span class="angka">{a.ayat}</span>
									</span>
									<div class="flex items-center gap-1.5">
										<button
											type="button"
											onclick={() => putarDariDaftar(a)}
											class="min-h-[30px] rounded-lg px-2.5 text-[11px] font-bold"
											style="background-color: var(--app-accent-soft); color: var(--app-accent-teks);"
										>
											▶ Audio
										</button>
										<button
											type="button"
											onclick={() => bukaTafsirDariDaftar(a)}
											class="min-h-[30px] rounded-lg px-2.5 text-[11px] font-bold"
											style="background-color: var(--app-surface-alt); color: var(--app-ink);"
										>
											Tafsir
										</button>
									</div>
								</div>
								<p class="m-0 text-xs leading-relaxed select-text" style="color: var(--app-muted);">
									{pageData?.tr?.[a.key] || ''}
								</p>
							</div>
						{/each}
					{/if}
				</div>
			</div>
		</div>
	{/if}

	<!-- ===== LEMBAR LOMPAT HALAMAN / JUZ / SURAH ===== -->
	{#if lompatBuka}
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			role="dialog"
			aria-modal="true"
			aria-label="Pindah halaman mushaf"
			tabindex="-1"
			onclick={(e) => {
				e.stopPropagation();
				lompatBuka = false;
			}}
			class="app-lapis app-lapis-tengah z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
		>
			<div
				onclick={(e) => e.stopPropagation()}
				class="flex max-h-[82dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl shadow-2xl sm:rounded-3xl"
				style="background-color: var(--app-surface); color: var(--app-ink); border: 1px solid var(--app-line); padding-bottom: var(--aman-lembar);"
			>
				<div
					class="flex items-center justify-between px-4 py-3"
					style="border-bottom: 1px solid var(--app-line);"
				>
					<h3 class="m-0 text-sm font-bold">Pindah Halaman Mushaf</h3>
					<button
						type="button"
						aria-label="Tutup jendela pindah halaman"
						onclick={() => (lompatBuka = false)}
						class="inline-flex h-9 w-9 items-center justify-center rounded-lg"
						style="color: var(--app-muted);"
					>
						<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true">
							<path d="M18 6L6 18M6 6l12 12" />
						</svg>
					</button>
				</div>

				<div class="grid grid-cols-3 gap-1.5 px-4 py-2.5" style="border-bottom: 1px solid var(--app-line);">
					{#each [
						{ id: 'halaman', label: 'Halaman' },
						{ id: 'juz', label: 'Juz' },
						{ id: 'surah', label: 'Surah' }
					] as t (t.id)}
						<button
							type="button"
							onclick={() => (tabLompat = t.id as 'halaman' | 'juz' | 'surah')}
							class="min-h-[36px] rounded-xl text-xs font-bold"
							style="background-color: {tabLompat === t.id
								? 'var(--app-accent)'
								: 'var(--app-surface-alt)'}; color: {tabLompat === t.id
								? 'var(--app-accent-btn-ink)'
								: 'var(--app-muted)'};"
						>
							{t.label}
						</button>
					{/each}
				</div>

				<div class="flex-1 overflow-y-auto p-4">
					{#if tabLompat === 'halaman'}
						<form onsubmit={jalankanLompatHalaman} class="space-y-3">
							<label for="input-lompat-halaman" class="block text-xs font-bold" style="color: var(--app-muted);">
								Nomor halaman (1 sampai 604)
							</label>
							<input
								id="input-lompat-halaman"
								type="number"
								min="1"
								max="604"
								bind:value={inputLompatHal}
								class="angka min-h-[44px] w-full rounded-xl px-4 text-base font-bold outline-none"
								style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line-strong); color: var(--app-ink);"
							/>
							<button
								type="submit"
								class="min-h-[44px] w-full rounded-xl text-sm font-bold"
								style="background-color: var(--app-accent); color: var(--app-accent-btn-ink);"
							>
								Buka Halaman
							</button>
						</form>
					{:else if tabLompat === 'juz'}
						<div class="grid grid-cols-3 gap-2">
							{#each meta.juz as j (j.juz)}
								<button
									type="button"
									onclick={() => pindahHalaman(j.hal)}
									class="min-h-[48px] rounded-xl px-2 text-xs font-bold"
									style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line); color: var(--app-ink);"
								>
									<span class="angka block">Juz {j.juz}</span>
									<span class="angka text-[10px] font-normal" style="color: var(--app-muted);">Hal. {j.hal}</span>
								</button>
							{/each}
						</div>
					{:else}
						<div class="overflow-hidden rounded-2xl divide-y" style="background-color: var(--app-surface-alt); border: 1px solid var(--app-line);">
							{#each meta.surah as s (s.no)}
								<button
									type="button"
									onclick={() => pindahHalaman(s.hal)}
									class="flex min-h-[46px] w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-xs"
									style="border-color: var(--app-line); color: var(--app-ink);"
								>
									<span class="truncate font-semibold">{s.no}. {s.nama}</span>
									<span class="angka shrink-0" style="color: var(--app-muted);">Hal. {s.hal}</span>
								</button>
							{/each}
						</div>
					{/if}
				</div>
			</div>
		</div>
	{/if}

	<!-- Umpan balik singkat -->
	{#if infoToast}
		<div
			role="status"
			class="pointer-events-none fixed bottom-[calc(var(--app-dok)+5.5rem)] left-1/2 z-[80] w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl bg-[#1a2332] px-4 py-2 text-center text-xs font-semibold text-[#f7f2ea] shadow-xl sm:max-w-md"
		>
			{infoToast}
		</div>
	{/if}

	<!-- Sheet Terjemah & Tafsir -->
	<LembarAyat
		terbuka={sheetTerjemahBuka}
		tabAwal={sheetTabAwal}
		ayat={ayatAktif}
		surahNama={ayatAktif ? surahByNo.get(ayatAktif.surah)?.nama || `Surah ${ayatAktif.surah}` : ''}
		teksArab={ayatAktif ? teksArabAyat(ayatAktif.surah, ayatAktif.ayat) : ''}
		terjemah={ayatAktif ? pageData?.tr?.[ayatAktif.key] || '' : ''}
		onTutup={() => (sheetTerjemahBuka = false)}
		onInfo={tampilInfo}
	/>

	<!-- Modal Pengaturan Baca -->
	<LembarPengaturanBaca
		terbuka={pengaturanBuka}
		{prefs}
		{daftarQari}
		onTutup={() => (pengaturanBuka = false)}
		onUbahPrefs={ubahPrefs}
		onUnduhSemua={simpanSemuaOffline}
	/>
</div>

<style>
	.font-arab-meta {
		font-family: var(--font-arab);
	}

	/* Tema kertas lembut vs gelap Obsidian nyaman (persis QuranBacaView Ammu) */
	.mushaf-kertas {
		--mushaf-bg: #fbf8f1;
		--mushaf-fg: #1b1916;
		--mushaf-muted: #6b655c;
		--mushaf-bar: rgba(251, 248, 241, 0.94);
		--mushaf-border: rgba(27, 25, 22, 0.2);
		background: var(--mushaf-bg);
		color: var(--mushaf-fg);
	}
	.mushaf-gelap {
		--mushaf-bg: #0c0e12;
		--mushaf-fg: #f0ece2;
		--mushaf-muted: #9e988d;
		--mushaf-bar: rgba(12, 14, 18, 0.96);
		--mushaf-border: rgba(240, 236, 226, 0.16);
		background: var(--mushaf-bg);
		color: var(--mushaf-fg);
	}
	.mushaf-meta-bar {
		color: var(--mushaf-muted);
	}

	.mushaf-frame {
		max-width: 100%;
		max-height: 100%;
	}
	.mushaf-img {
		max-height: calc(100dvh - 148px);
		aspect-ratio: 720 / 1355;
	}

	/* Saat mode edit (portrait), sisakan ruang header & bar editor agar baris 1..15 tak tertutup */
	.mushaf-main-edit {
		padding-top: calc(env(safe-area-inset-top, 0px) + 3.7rem) !important;
		padding-bottom: calc(env(safe-area-inset-bottom, 0px) + 5.8rem) !important;
	}
	.mushaf-main-edit .mushaf-img {
		max-height: calc(100dvh - 255px);
	}

	/* Overlay kotak klik kata presisi (1-to-1 Ammu) */
	.q-word-hit {
		position: absolute;
		min-height: 0 !important;
		border: 1px solid transparent;
		border-radius: 4px;
		background: transparent;
		padding: 0;
		cursor: pointer;
		transition:
			background-color 0.12s ease,
			border-color 0.12s ease;
	}
	.q-word-hit:hover {
		background: rgba(245, 158, 11, 0.12);
		border-color: rgba(245, 158, 11, 0.35);
	}
	.q-word-hit-on {
		background: rgba(245, 158, 11, 0.28) !important;
		border-color: rgba(217, 119, 6, 0.75) !important;
	}

	.q-sorot {
		position: absolute;
		background: rgba(251, 191, 36, 0.38);
		border-radius: 3px;
	}
	.mushaf-gelap .q-sorot {
		background: rgba(217, 119, 6, 0.4);
	}

	/* PWA iOS: 100dvh menyusut 34–44px saat baru dibuka, jadi pakai tinggi layar penuh (seperti Ammu) */
	@media (display-mode: standalone) {
		.mushaf-shell {
			height: 100lvh;
		}
	}

	/* Tablet tegak: lebarkan bingkai sampai setinggi layar */
	@media (orientation: portrait) and (min-width: 600px) {
		.mushaf-main {
			max-width: min(100%, calc((100dvh - 148px) * 0.5314 + 6rem));
		}
	}

	/* Mode Landscape (HP & tablet mendatar): halaman selebar layar, sisanya digulir ke bawah */
	@media (orientation: landscape) and (max-height: 600px),
		(orientation: landscape) and (pointer: coarse) {
		.mushaf-shell {
			overflow-y: auto;
			overflow-x: hidden;
			-webkit-overflow-scrolling: touch;
		}
		.mushaf-main {
			max-width: 100%;
			flex: none;
			height: auto;
			padding-left: max(0.75rem, env(safe-area-inset-left, 0px)) !important;
			padding-right: max(0.75rem, env(safe-area-inset-right, 0px)) !important;
			padding-top: max(0.75rem, env(safe-area-inset-top, 0px)) !important;
			padding-bottom: max(1.5rem, env(safe-area-inset-bottom, 0px)) !important;
		}
		.mushaf-main-edit {
			padding-top: 4rem !important;
			padding-bottom: 7.5rem !important;
		}
		.mushaf-stage {
			flex: none;
			padding: 0.5rem 0 1rem;
		}
		.mushaf-frame {
			width: 100%;
			max-height: none;
		}
		.mushaf-img,
		.mushaf-main-edit .mushaf-img {
			width: 100%;
			height: auto;
			max-height: none;
		}
		.mushaf-header {
			padding-top: max(0.45rem, env(safe-area-inset-top, 0px)) !important;
			padding-left: max(1.25rem, env(safe-area-inset-left, 0px)) !important;
			padding-right: max(1.25rem, env(safe-area-inset-right, 0px)) !important;
		}
	}
</style>
