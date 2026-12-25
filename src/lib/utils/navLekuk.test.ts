import { describe, expect, it } from 'vitest';
import { NAV_PENUH, NAV_RINGKAS, pusatTab, siluetNav } from './navLekuk';

/** Ambil titik-titik tepi atas dari path (bagian sebelum busur kanan bawah). */
function titikAtas(path: string): [number, number][] {
	return path
		.slice(1, path.indexOf('A'))
		.split('L')
		.map((t) => t.split(' ').map(Number) as [number, number]);
}

describe('pusatTab', () => {
	it('menaruh tab ketiga dari lima tepat di tengah navbar', () => {
		expect(pusatTab(2, 5, 366, 14)).toBeCloseTo(183);
		expect(pusatTab(2, 5, 440, 14)).toBeCloseTo(220);
	});

	it('simetris kiri dan kanan', () => {
		expect(pusatTab(0, 5, 366, 14) + pusatTab(4, 5, 366, 14)).toBeCloseTo(366);
	});
});

describe('siluetNav', () => {
	it('puncak lekuk berada tepat di tab aktif setinggi yang diminta', () => {
		for (const ukuran of [NAV_PENUH, NAV_RINGKAS]) {
			for (const lebar of [296, 336, 366, 440]) {
				for (let tab = 0; tab < 5; tab++) {
					const pusat = pusatTab(tab, 5, lebar, ukuran.tepi);
					const atas = titikAtas(siluetNav(pusat, lebar, ukuran));
					const puncak = atas.reduce((a, b) => (b[1] < a[1] ? b : a));
					expect(Math.abs(puncak[0] - pusat)).toBeLessThan(2.5);
					expect(puncak[1]).toBeLessThan(-ukuran.naik + 1);
					expect(puncak[1]).toBeGreaterThanOrEqual(-ukuran.naik - 0.01);
				}
			}
		}
	});

	it('tidak keluar dari lebar navbar dan selalu bergerak ke kanan (tidak melipat)', () => {
		for (let pusat = -20; pusat <= 400; pusat += 7) {
			const atas = titikAtas(siluetNav(pusat, 366, NAV_PENUH));
			for (let i = 0; i < atas.length; i++) {
				expect(Number.isFinite(atas[i]![0]) && Number.isFinite(atas[i]![1])).toBe(true);
				expect(atas[i]![0]).toBeGreaterThanOrEqual(0);
				expect(atas[i]![0]).toBeLessThanOrEqual(366);
				if (i > 0) expect(atas[i]![0]).toBeGreaterThanOrEqual(atas[i - 1]![0]);
			}
		}
	});

	it('kaki lekuk rata dengan pil di luar jangkauannya', () => {
		const atas = titikAtas(siluetNav(183, 366, NAV_PENUH));
		const jauh = atas.filter(([x]) => x > 40 && x < 183 - NAV_PENUH.setengah + 0.01);
		expect(jauh.length).toBeGreaterThan(0);
		for (const [, y] of jauh) expect(Math.abs(y)).toBeLessThan(0.05);
	});
});
