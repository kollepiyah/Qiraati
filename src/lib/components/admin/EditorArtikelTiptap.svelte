<script lang="ts">
	// Editor teks kaya Tiptap v3 (selaras almanshur.id) dalam palet Qahwa.
	// Mendukung B/I/U, H2-H4, daftar, kutipan, perataan, sisip teks Arab RTL, tautan, foto inline, dan undo/redo.
	import { onMount, untrack } from 'svelte';
	import { browser } from '$app/env';
	import { Editor } from '@tiptap/core';
	import StarterKit from '@tiptap/starter-kit';
	import TextAlign from '@tiptap/extension-text-align';
	import Image from '@tiptap/extension-image';
	import { urlAman } from '#lib/utils/keamanan';

	interface Props {
		value: string;
		onchange: (html: string) => void;
	}

	let { value, onchange }: Props = $props();

	let hostEl = $state<HTMLDivElement | null>(null);
	// Pakai $state.raw agar instance ProseMirror/Tiptap tidak terbungkus Proxy reaktif dalam Svelte 5
	let editor = $state.raw<Editor | null>(null);
	let versiToolbar = $state(0);
	let sedangSinkron = false;

	let panelArabTerbuka = $state(false);
	let teksArabDraft = $state('');

	let panelTautanTerbuka = $state(false);
	let tautanDraft = $state('');

	let sedangUnggah = $state(false);
	let galatUnggah = $state('');

	function normalisasiKosong(html: string): string {
		const t = String(html || '').trim();
		return t === '<p></p>' ? '' : t;
	}

	onMount(() => {
		if (!browser || !hostEl) return;
		const awal = untrack(() => normalisasiKosong(value));
		const ed = new Editor({
			element: hostEl,
			content: awal,
			extensions: [
				// Tiptap v3 StarterKit sudah menyertakan Link & Underline; nonaktifkan code/codeBlock yang dibuang sanitizer
				StarterKit.configure({
					heading: { levels: [2, 3, 4] },
					code: false,
					codeBlock: false,
					link: {
						openOnClick: false,
						HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer' }
					}
				}),
				TextAlign.configure({ types: ['heading', 'paragraph'] }),
				Image.configure({
					HTMLAttributes: { loading: 'lazy' }
				})
			],
			onUpdate({ editor: aktifEd }) {
				if (sedangSinkron) return;
				versiToolbar += 1;
				onchange(normalisasiKosong(aktifEd.getHTML()));
			},
			onSelectionUpdate() {
				if (sedangSinkron) return;
				versiToolbar += 1;
			},
			onTransaction() {
				if (sedangSinkron) return;
				versiToolbar += 1;
			}
		});
		editor = ed;
		return () => {
			ed.destroy();
			editor = null;
		};
	});

	$effect(() => {
		const isiBaru = normalisasiKosong(value);
		const ed = editor;
		if (!ed) return;
		untrack(() => {
			if (normalisasiKosong(ed.getHTML()) === isiBaru) return;
			sedangSinkron = true;
			try {
				ed.commands.setContent(isiBaru, { emitUpdate: false });
			} finally {
				sedangSinkron = false;
			}
		});
	});

	function aktif(nama: string | Record<string, unknown>, atribut?: Record<string, unknown>): boolean {
		// Baca versiToolbar agar Svelte 5 melacak perubahan status aktif setiap klik/pindah kursor
		void versiToolbar;
		if (!editor) return false;
		if (typeof nama === 'string') return editor.isActive(nama, atribut);
		return editor.isActive(nama);
	}

	function kelasTombol(menyala: boolean): string {
		return menyala
			? 'px-2.5 py-1.5 min-h-[34px] rounded-lg font-bold bg-[#1a2332] text-[#f7f2ea] cursor-pointer transition'
			: 'px-2.5 py-1.5 min-h-[34px] rounded-lg font-semibold text-[#1a2332] hover:bg-[#efe6d8] cursor-pointer transition';
	}

	function tutupPanelArab() {
		panelArabTerbuka = false;
		teksArabDraft = '';
	}

	function sisipkanArab() {
		if (!editor) return;
		const teks = teksArabDraft.trim();
		if (!teks) return;
		const aman = teks.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
		editor.chain().focus().insertContent(`<p dir="rtl" class="arab">${aman}</p><p></p>`).run();
		tutupPanelArab();
	}

	function bukaPanelTautan() {
		if (!editor) return;
		panelArabTerbuka = false;
		tautanDraft = String(editor.getAttributes('link').href || '');
		panelTautanTerbuka = !panelTautanTerbuka;
	}

	function terapkanTautan() {
		if (!editor) return;
		const bersih = tautanDraft.trim();
		if (!bersih) {
			editor.chain().focus().extendMarkRange('link').unsetLink().run();
			panelTautanTerbuka = false;
			return;
		}
		const aman = urlAman(bersih, { izinkanRelatif: true, izinkanKontak: true });
		if (!aman) {
			galatUnggah = 'Alamat tautan tidak sah. Gunakan diawali https:// atau /.';
			return;
		}
		galatUnggah = '';
		editor.chain().focus().extendMarkRange('link').setLink({ href: aman }).run();
		panelTautanTerbuka = false;
	}

	function hapusTautan() {
		if (!editor) return;
		editor.chain().focus().extendMarkRange('link').unsetLink().run();
		tautanDraft = '';
		panelTautanTerbuka = false;
	}

	function unggahFotoInline(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file || !editor) return;
		galatUnggah = '';
		if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
			galatUnggah = 'Pilih berkas gambar PNG, JPG, atau WebP.';
			return;
		}
		if (file.size > 3 * 1024 * 1024) {
			galatUnggah = 'Ukuran gambar melebihi 3 MB. Perkecil gambar terlebih dahulu.';
			return;
		}
		sedangUnggah = true;
		const altBersih = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'Foto artikel';
		const reader = new FileReader();
		reader.onload = () => {
			sedangUnggah = false;
			if (typeof reader.result === 'string' && editor) {
				editor.chain().focus().setImage({ src: reader.result, alt: altBersih }).run();
			}
		};
		reader.onerror = () => {
			sedangUnggah = false;
			galatUnggah = 'Gagal membaca berkas gambar.';
		};
		reader.readAsDataURL(file);
	}
</script>

<div class="tiptap-editor overflow-hidden rounded-2xl border border-[#b9ae9c] bg-white transition focus-within:border-[#7d4e21]">
	<!-- Toolbar -->
	<div class="flex flex-wrap items-center gap-1 border-b border-[#e4dbc9] bg-[#fdfcfa] p-2 text-xs">
		<button
			type="button"
			title="Tebal"
			class={kelasTombol(aktif('bold'))}
			onclick={() => editor?.chain().focus().toggleBold().run()}
		>
			<strong>B</strong>
		</button>
		<button
			type="button"
			title="Miring"
			class={kelasTombol(aktif('italic'))}
			onclick={() => editor?.chain().focus().toggleItalic().run()}
		>
			<em>I</em>
		</button>
		<button
			type="button"
			title="Garis bawah"
			class={kelasTombol(aktif('underline'))}
			onclick={() => editor?.chain().focus().toggleUnderline().run()}
		>
			<u>U</u>
		</button>

		<span class="mx-1 h-5 w-px bg-[#e4dbc9]" aria-hidden="true"></span>

		<button
			type="button"
			title="Subjudul H2"
			class={kelasTombol(aktif('heading', { level: 2 }))}
			onclick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
		>
			H2
		</button>
		<button
			type="button"
			title="Subjudul H3"
			class={kelasTombol(aktif('heading', { level: 3 }))}
			onclick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
		>
			H3
		</button>
		<button
			type="button"
			title="Subjudul H4"
			class={kelasTombol(aktif('heading', { level: 4 }))}
			onclick={() => editor?.chain().focus().toggleHeading({ level: 4 }).run()}
		>
			H4
		</button>
		<button
			type="button"
			title="Daftar poin"
			class={kelasTombol(aktif('bulletList'))}
			onclick={() => editor?.chain().focus().toggleBulletList().run()}
		>
			• List
		</button>
		<button
			type="button"
			title="Daftar nomor"
			class={kelasTombol(aktif('orderedList'))}
			onclick={() => editor?.chain().focus().toggleOrderedList().run()}
		>
			1. List
		</button>
		<button
			type="button"
			title="Kutipan"
			class={kelasTombol(aktif('blockquote'))}
			onclick={() => editor?.chain().focus().toggleBlockquote().run()}
		>
			“ ”
		</button>

		<span class="mx-1 h-5 w-px bg-[#e4dbc9]" aria-hidden="true"></span>

		<button
			type="button"
			title="Rata kiri"
			class={kelasTombol(aktif({ textAlign: 'left' }))}
			onclick={() => editor?.chain().focus().setTextAlign('left').run()}
		>
			Kiri
		</button>
		<button
			type="button"
			title="Rata tengah"
			class={kelasTombol(aktif({ textAlign: 'center' }))}
			onclick={() => editor?.chain().focus().setTextAlign('center').run()}
		>
			Tengah
		</button>
		<button
			type="button"
			title="Rata kanan"
			class={kelasTombol(aktif({ textAlign: 'right' }))}
			onclick={() => editor?.chain().focus().setTextAlign('right').run()}
		>
			Kanan
		</button>

		<span class="mx-1 h-5 w-px bg-[#e4dbc9]" aria-hidden="true"></span>

		<button
			type="button"
			title="Sisipkan baris teks Arab (RTL)"
			aria-expanded={panelArabTerbuka}
			class="min-h-[34px] cursor-pointer rounded-lg border border-[#c58f5c]/45 bg-[#f7f2ea] px-2.5 py-1.5 font-bold text-[#7d4e21] transition hover:bg-[#efe6d8]"
			onclick={() => {
				panelTautanTerbuka = false;
				panelArabTerbuka = !panelArabTerbuka;
			}}
		>
			ع Arab
		</button>
		<button
			type="button"
			title="Tambah tautan"
			aria-expanded={panelTautanTerbuka}
			class={kelasTombol(aktif('link') || panelTautanTerbuka)}
			onclick={bukaPanelTautan}
		>
			Tautan
		</button>
		<label
			title="Unggah gambar ke dalam tulisan"
			class="inline-flex min-h-[34px] cursor-pointer items-center rounded-lg border border-[#c58f5c]/45 bg-[#f7f2ea] px-2.5 py-1.5 font-bold text-[#7d4e21] transition hover:bg-[#efe6d8]"
		>
			<span>{sedangUnggah ? 'Mengunggah...' : '+ Foto'}</span>
			<input
				type="file"
				accept="image/png,image/jpeg,image/webp,image/gif"
				class="hidden"
				disabled={sedangUnggah}
				onchange={unggahFotoInline}
			/>
		</label>

		<span class="mx-1 h-5 w-px bg-[#e4dbc9]" aria-hidden="true"></span>

		<button
			type="button"
			title="Urungkan"
			aria-label="Urungkan"
			class="min-h-[34px] cursor-pointer rounded-lg px-2.5 py-1.5 text-[#4f5b6d] hover:bg-[#efe6d8]"
			onclick={() => editor?.chain().focus().undo().run()}
		>
			↶
		</button>
		<button
			type="button"
			title="Ulangi"
			aria-label="Ulangi"
			class="min-h-[34px] cursor-pointer rounded-lg px-2.5 py-1.5 text-[#4f5b6d] hover:bg-[#efe6d8]"
			onclick={() => editor?.chain().focus().redo().run()}
		>
			↷
		</button>
	</div>

	<!-- Panel sisipkan teks Arab inline (mendukung harakat penuh) -->
	{#if panelArabTerbuka}
		<div class="space-y-2.5 border-b border-[#e4dbc9] bg-[#f7f2ea] p-3.5">
			<div class="flex items-center justify-between gap-2">
				<label for="textareaSisipArab" class="text-xs font-bold text-[#7d4e21]">
					Sisipkan Ayat / Teks Arab (RTL)
				</label>
				<button
					type="button"
					class="cursor-pointer text-xs font-bold text-[#4f5b6d] hover:text-[#1a2332]"
					onclick={tutupPanelArab}
				>
					Tutup ✕
				</button>
			</div>
			<textarea
				id="textareaSisipArab"
				bind:value={teksArabDraft}
				dir="rtl"
				rows="2"
				placeholder="Tempel teks hadits, doa, atau matan kitab berharakat di sini..."
				class="w-full rounded-xl border border-[#b9ae9c] bg-white px-3.5 py-2.5 text-xl text-[#1a2332] focus:border-[#7d4e21] focus:outline-none"
				style="font-family: var(--font-arab); line-height: 2;"
			></textarea>
			<div class="flex items-center justify-end gap-2">
				<button
					type="button"
					class="btn btn-sm btn-garis btn-kotak !min-h-[34px] !text-xs"
					onclick={tutupPanelArab}
				>
					Batal
				</button>
				<button
					type="button"
					disabled={!teksArabDraft.trim()}
					class="btn btn-sm btn-gelap btn-kotak !min-h-[34px] !text-xs disabled:opacity-50"
					onclick={sisipkanArab}
				>
					Sisipkan ke Tulisan
				</button>
			</div>
		</div>
	{/if}

	<!-- Panel atur tautan inline -->
	{#if panelTautanTerbuka}
		<div class="flex flex-wrap items-center gap-2 border-b border-[#e4dbc9] bg-[#f7f2ea] p-3 text-xs">
			<input
				type="url"
				bind:value={tautanDraft}
				placeholder="https://qiraatisidoarjo.com/... atau /profil"
				class="min-h-[36px] min-w-[220px] flex-1 rounded-xl border border-[#b9ae9c] bg-white px-3 text-xs text-[#1a2332]"
			/>
			<button
				type="button"
				class="btn btn-sm btn-gelap btn-kotak !min-h-[36px] !text-xs"
				onclick={terapkanTautan}
			>
				Terapkan
			</button>
			<button
				type="button"
				class="btn btn-sm btn-garis btn-kotak !min-h-[36px] !text-xs !text-[#b42318]"
				onclick={hapusTautan}
			>
				Hapus Tautan
			</button>
		</div>
	{/if}

	{#if galatUnggah}
		<p class="bg-[#fef2f2] px-3 py-1.5 text-xs font-semibold text-[#b42318]">
			{galatUnggah}
		</p>
	{/if}

	<div bind:this={hostEl} class="konten-artikel text-sm"></div>
</div>
