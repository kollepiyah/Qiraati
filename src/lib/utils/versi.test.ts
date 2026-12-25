import { describe, expect, it } from 'vitest';
import pkg from '../../../package.json';
import catatan from '../../../CHANGELOG.md?raw';
import setelanVite from '../../../vite.config.ts?raw';
import { tulisVersi } from './versi';

describe('Nomor versi aplikasi (gaya Ammu)', () => {
	it('ditulis dengan awalan "v."', () => {
		expect(tulisVersi('1.0.0')).toBe('v.1.0.0');
	});

	it('kosong bila nomornya tidak ada, bukan "v." yang menggantung', () => {
		expect(tulisVersi('')).toBe('');
		expect(tulisVersi(undefined)).toBe('');
	});

	it('disuntik dari package.json; tanpa ini nomornya hilang dari layar tanpa galat', () => {
		expect(setelanVite).toContain('__APP_VERSION__: JSON.stringify(pkg.version)');
	});

	it('angka terakhir berhenti di 9, sesudah itu angka tengah yang naik', () => {
		expect(pkg.version).toMatch(/^\d+\.\d+\.\d$/);
	});

	it('punya catatan perubahan dengan nomor yang sama', () => {
		expect(catatan).toContain(`## [${tulisVersi(pkg.version)}]`);
	});
});
