import { describe, expect, it } from 'vitest';
import {
	artikelKeHtml,
	buatSlug,
	ekstrakRingkasanTeks,
	estimasiBacaMenit,
	normalisasiReferensi,
	sanitizeHtml
} from './artikel';

describe('Utilitas artikel ala almanshur.id', () => {
	it('menyaring XSS namun mempertahankan tag aman, teks Arab RTL, perataan, dan gambar aman', () => {
		const kotor =
			'<h2 style="text-align: center">Judul</h2>' +
			'<p dir="rtl" class="arab" onclick="alert(1)">بِسْمِ اللّٰهِ</p>' +
			'<script>alert("xss")</script>' +
			'<a href="javascript:alert(1)">jahat</a>' +
			'<a href="https://qiraatisidoarjo.com" target="_blank">resmi</a>' +
			'<img src="data:image/jpeg;base64,/9j/4AAQ" alt="foto" onerror="x()" />' +
			'<img src="data:image/svg+xml;base64,PHN2Zz4=" alt="svg" />';

		const bersih = sanitizeHtml(kotor);
		expect(bersih).toContain('<h2 style="text-align: center;">Judul</h2>');
		expect(bersih).toContain('<p dir="rtl" class="arab">بِسْمِ اللّٰهِ</p>');
		expect(bersih).not.toContain('<script');
		expect(bersih).not.toContain('onclick');
		expect(bersih).not.toContain('onerror');
		expect(bersih).not.toContain('javascript:');
		expect(bersih).toContain('href="https://qiraatisidoarjo.com/"');
		expect(bersih).toContain('rel="noopener noreferrer"');
		expect(bersih).toContain('data:image/jpeg;base64,/9j/4AAQ');
		expect(bersih).not.toContain('svg+xml');
	});

	it('membentuk slug URL bersih untuk judul Latin, Arab berharakat, dan batas 90 karakter', () => {
		expect(buatSlug("Hafal Al-Qur'an Tanpa Menghafal!")).toBe('hafal-al-quran-tanpa-menghafal');
		expect(buatSlug('قِرَاءَتِي سِيدُوَارْجُو')).toBe('qraty-sydwarjw');

		const panjang =
			'panduan lengkap pelaksanaan imtihan akhir santri dan pembinaan lima pilar program qiraati cabang sidoarjo tahun pelajaran baru';
		const slugPanjang = buatSlug(panjang);
		expect(slugPanjang.length).toBeLessThanOrEqual(90);
		expect(slugPanjang.endsWith('-')).toBe(false);
	});

	it('menghitung estimasi menit baca, menormalisasi referensi, dan mengonversi artikel lama ke HTML', () => {
		const teks400Kata = `<p>${Array(400).fill('qiraati').join(' ')}</p>`;
		expect(estimasiBacaMenit(teks400Kata)).toBe(2);
		expect(estimasiBacaMenit('')).toBe(1);

		const refs = normalisasiReferensi([
			{ judul: 'Imam an-Nawawi, At-Tibyan', url: 'https://example.com/kitab' },
			{ judul: 'Tautan tidak sah', url: 'javascript:alert(1)' },
			{ judul: '   ', url: 'https://example.com' }
		]);
		expect(refs).toEqual([
			{ judul: 'Imam an-Nawawi, At-Tibyan', url: 'https://example.com/kitab' },
			{ judul: 'Tautan tidak sah', url: '' }
		]);

		expect(artikelKeHtml({ isi: ['Paragraf 1 <aman>', 'Paragraf 2'] })).toBe(
			'<p>Paragraf 1 &lt;aman&gt;</p><p>Paragraf 2</p>'
		);
		expect(artikelKeHtml({ isi: ['Lama'], isiHtml: '<h2>Baru</h2>' })).toBe('<h2>Baru</h2>');
		expect(ekstrakRingkasanTeks('<p>Satu dua tiga</p>', 50)).toBe('Satu dua tiga');
	});
});
