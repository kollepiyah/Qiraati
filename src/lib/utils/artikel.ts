// Utilitas pure untuk penyuntingan & penayangan artikel kaya (selaras almanshur.id).
// Memakai htmlparser2 tanpa ketergantungan DOM sehingga aman di Cloudflare Workers SSR,
// peramban, maupun uji Vitest.

import { Parser } from 'htmlparser2';
import type { ArtikelItem, ReferensiArtikel } from '#lib/data/konten';
import { urlAman } from '#lib/utils/keamanan';

const ALLOWED_TAGS = new Set([
	'p',
	'br',
	'h2',
	'h3',
	'h4',
	'strong',
	'b',
	'em',
	'i',
	'u',
	's',
	'ul',
	'ol',
	'li',
	'blockquote',
	'a',
	'img',
	'hr',
	'span',
	'div',
	'figure',
	'figcaption'
]);

const VOID_TAGS = new Set(['br', 'hr', 'img']);

const DROP_CONTENT_TAGS = new Set([
	'script',
	'style',
	'iframe',
	'object',
	'embed',
	'noscript',
	'template',
	'svg',
	'math',
	'form',
	'textarea',
	'title',
	'xmp'
]);

const ALLOWED_CLASSES = new Set([
	'arab',
	'gaya-arab',
	'text-center',
	'text-right',
	'text-left',
	'text-justify'
]);

const SAFE_ALIGN = /^text-align\s*:\s*(left|center|right|justify)$/i;

function escapeText(val: string): string {
	return val.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeAttr(val: string): string {
	return val
		.replace(/&/g, '&amp;')
		.replace(/"/g, '&quot;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;');
}

function bersihkanAtribut(
	tag: string,
	attribs: Record<string, string>
): { valid: boolean; attrStr: string } {
	const attrs: string[] = [];
	let hasTargetBlank = false;
	let hasRel = false;
	let hasValidImgSrc = false;

	for (const [rawName, rawVal] of Object.entries(attribs)) {
		const name = rawName.toLowerCase();
		const val = String(rawVal ?? '').trim();

		if (name.startsWith('on')) continue;

		if (name === 'dir' && /^(rtl|ltr|auto)$/i.test(val)) {
			attrs.push(`dir="${val.toLowerCase()}"`);
		} else if (name === 'class') {
			const sah = val.split(/\s+/).filter((c) => ALLOWED_CLASSES.has(c));
			if (sah.length) attrs.push(`class="${sah.join(' ')}"`);
		} else if (name === 'style') {
			const alignMatch = val
				.split(';')
				.map((s) => s.trim())
				.map((s) => s.match(SAFE_ALIGN))
				.find((m): m is RegExpMatchArray => Boolean(m));
			if (alignMatch?.[1]) {
				attrs.push(`style="text-align: ${alignMatch[1].toLowerCase()};"`);
			}
		} else if (tag === 'a' && name === 'href') {
			const aman = urlAman(val, { izinkanRelatif: true, izinkanKontak: true });
			if (aman) attrs.push(`href="${escapeAttr(aman)}"`);
		} else if (tag === 'a' && name === 'target' && val === '_blank') {
			hasTargetBlank = true;
			attrs.push('target="_blank"');
		} else if (tag === 'a' && name === 'rel') {
			hasRel = true;
		} else if (tag === 'img' && name === 'src') {
			const aman = urlAman(val, {
				izinkanRelatif: true,
				izinkanKontak: false,
				izinkanDataGambar: true
			});
			if (aman) {
				hasValidImgSrc = true;
				attrs.push(`src="${escapeAttr(aman)}"`);
			}
		} else if (tag === 'img' && name === 'alt') {
			attrs.push(`alt="${escapeAttr(val)}"`);
		}
	}

	if (tag === 'img' && !hasValidImgSrc) {
		return { valid: false, attrStr: '' };
	}

	if (tag === 'a' && (hasTargetBlank || hasRel)) {
		attrs.push('rel="noopener noreferrer"');
	}
	if (tag === 'img') {
		attrs.push('loading="lazy"', 'decoding="async"');
	}

	return {
		valid: true,
		attrStr: attrs.length ? ' ' + attrs.join(' ') : ''
	};
}

/** Saring HTML kaya menjadi HTML aman bebas XSS untuk SSR maupun peramban. */
export function sanitizeHtml(input: string | null | undefined): string {
	if (!input) return '';

	const out: string[] = [];
	const openTags: string[] = [];
	const dropStack: string[] = [];

	const parser = new Parser(
		{
			onopentag(name, attribs) {
				if (DROP_CONTENT_TAGS.has(name)) {
					dropStack.push(name);
					return;
				}
				if (dropStack.length > 0) return;
				if (!ALLOWED_TAGS.has(name)) return;

				const { valid, attrStr } = bersihkanAtribut(name, attribs);
				if (!valid) return;

				if (VOID_TAGS.has(name)) {
					out.push(`<${name}${attrStr} />`);
				} else {
					out.push(`<${name}${attrStr}>`);
					openTags.push(name);
				}
			},
			ontext(text) {
				if (dropStack.length > 0) return;
				out.push(escapeText(text));
			},
			onclosetag(name) {
				if (dropStack.length > 0) {
					const idx = dropStack.lastIndexOf(name);
					if (idx !== -1) dropStack.length = idx;
					return;
				}
				if (!ALLOWED_TAGS.has(name) || VOID_TAGS.has(name)) return;
				const idx = openTags.lastIndexOf(name);
				if (idx === -1) return;
				while (openTags.length > idx) {
					const tagTutup = openTags.pop();
					if (tagTutup) out.push(`</${tagTutup}>`);
				}
			},
			onend() {
				while (openTags.length > 0) {
					const tagTutup = openTags.pop();
					if (tagTutup) out.push(`</${tagTutup}>`);
				}
			}
		},
		{
			decodeEntities: true,
			lowerCaseTags: true,
			lowerCaseAttributeNames: true
		}
	);

	parser.write(String(input));
	parser.end();

	return out.join('').trim();
}

const PETA_ARAB_LATIN: Record<string, string> = {
	'\u0621': '',
	'\u0622': 'a',
	'\u0623': 'a',
	'\u0624': 'u',
	'\u0625': 'i',
	'\u0626': 'i',
	'\u0627': 'a',
	'\u0628': 'b',
	'\u0629': 'h',
	'\u062A': 't',
	'\u062B': 'ts',
	'\u062C': 'j',
	'\u062D': 'h',
	'\u062E': 'kh',
	'\u062F': 'd',
	'\u0630': 'dz',
	'\u0631': 'r',
	'\u0632': 'z',
	'\u0633': 's',
	'\u0634': 'sy',
	'\u0635': 'sh',
	'\u0636': 'dh',
	'\u0637': 'th',
	'\u0638': 'zh',
	'\u0639': 'a',
	'\u063A': 'gh',
	'\u0641': 'f',
	'\u0642': 'q',
	'\u0643': 'k',
	'\u0644': 'l',
	'\u0645': 'm',
	'\u0646': 'n',
	'\u0647': 'h',
	'\u0648': 'w',
	'\u0649': 'a',
	'\u064A': 'y'
};

function transliterasiArab(teks: string): string {
	return teks
		.replace(/[\u064B-\u065F\u0670\u0640]/g, '')
		.replace(/[\u0621-\u064A]/g, (ch) => PETA_ARAB_LATIN[ch] ?? '');
}

/** Ubah judul menjadi slug URL bersih (mendukung transliterasi Arab, maksimal 90 karakter). */
export function buatSlug(teks: string): string {
	const penuh = transliterasiArab(String(teks || ''))
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9\s-]/g, '')
		.trim()
		.replace(/\s+/g, '-')
		.replace(/-+/g, '-')
		.replace(/^-+|-+$/g, '');

	if (penuh.length <= 90) return penuh;
	if (penuh[90] === '-') return penuh.slice(0, 90);

	const potongan = penuh.slice(0, 90);
	const batasKata = potongan.lastIndexOf('-');
	const rapi = batasKata >= 40 ? potongan.slice(0, batasKata) : potongan;
	return rapi.replace(/^-+|-+$/g, '');
}

/** Slug yang belum dipakai: "mmq-waru", lalu "mmq-waru-2". Slug kembar menimpa isi yang lama. */
export function slugUnik(teks: string, terpakai: string[], awalan: string): string {
	const dasar = buatSlug(teks) || `${awalan}-${Date.now()}`;
	let slug = dasar;
	for (let n = 2; terpakai.includes(slug); n += 1) slug = `${dasar}-${n}`;
	return slug;
}

/** Estimasi waktu baca artikel dalam menit (rata-rata 200 kata/menit). */
export function estimasiBacaMenit(html: string): number {
	const polos = String(html || '')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
	if (!polos) return 1;
	const kata = polos.split(' ').length;
	return Math.max(1, Math.ceil(kata / 200));
}

/** Saring dan bersihkan daftar Sumber & Referensi artikel agar aman dari XSS/URL tak sah. */
export function normalisasiReferensi(mentah: unknown): ReferensiArtikel[] {
	if (!Array.isArray(mentah)) return [];
	const hasil: ReferensiArtikel[] = [];
	for (const item of mentah) {
		if (!item || typeof item !== 'object') continue;
		const rec = item as Record<string, unknown>;
		const judul = String(rec.judul || '').trim().slice(0, 320);
		if (!judul) continue;
		const url = urlAman(rec.url as string).slice(0, 500);
		hasil.push({ judul, url });
	}
	return hasil;
}

/** Konversi ArtikelItem menjadi HTML siap edit/render (mendukung artikel lama berbentuk array paragraf). */
export function artikelKeHtml(art: Pick<ArtikelItem, 'isi' | 'isiHtml'>): string {
	if (art.isiHtml && art.isiHtml.trim()) return art.isiHtml;
	const paragraf = Array.isArray(art.isi) ? art.isi : [];
	return paragraf
		.map((p) => String(p || '').trim())
		.filter(Boolean)
		.map((p) => `<p>${escapeText(p)}</p>`)
		.join('');
}

/** Ekstrak cuplikan teks polos untuk ringkasan otomatis bila kolom ringkasan dikosongkan. */
export function ekstrakRingkasanTeks(html: string, maks = 180): string {
	const polos = String(html || '')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
	if (polos.length <= maks) return polos;
	const potong = polos.slice(0, maks);
	const spasi = potong.lastIndexOf(' ');
	return `${(spasi > 60 ? potong.slice(0, spasi) : potong).trim()}...`;
}
