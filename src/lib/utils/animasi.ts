// Pembantu animasi ringan GPU berbasis Motion & GSAP ScrollTrigger.
// Otomatis nonaktif bila pengguna mengaktifkan prefers-reduced-motion.

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { animate } from 'motion';

let pluginTerdaftar = false;

export function kurangiGerak(): boolean {
	if (typeof window === 'undefined') return true;
	return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

export function pastikanGsap(): typeof gsap {
	if (typeof window !== 'undefined' && !pluginTerdaftar) {
		gsap.registerPlugin(ScrollTrigger);
		pluginTerdaftar = true;
	}
	return gsap;
}

/** Animasi mikro cepat untuk transisi dialog, tab, atau perubahan bulan memakai Motion. */
export function gerakCepat(
	el: Element | null | undefined,
	keyframes: Record<string, unknown>,
	durasi = 0.22
): void {
	if (!el || kurangiGerak()) return;
	try {
		animate(el, keyframes as never, { duration: durasi, ease: [0.22, 1, 0.36, 1] });
	} catch {
		// Abaikan bila peramban tidak mendukung WAAPI penuh
	}
}

/** Pasang efek spotlight kursor & 3D tilt halus khusus desktop (pointer: fine) agar HP tetap ringan. */
export function pasangInteraksiDesktop(akar: HTMLElement): () => void {
	if (typeof window === 'undefined' || kurangiGerak()) return () => {};
	if (!window.matchMedia?.('(pointer: fine)').matches) return () => {};

	const bersih: Array<() => void> = [];

	akar.querySelectorAll<HTMLElement>('[data-spotlight]').forEach((card) => {
		let sibuk = false;
		const onMove = (e: PointerEvent) => {
			if (sibuk) return;
			sibuk = true;
			requestAnimationFrame(() => {
				sibuk = false;
				const r = card.getBoundingClientRect();
				card.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(0)}px`);
				card.style.setProperty('--my', `${(e.clientY - r.top).toFixed(0)}px`);
			});
		};
		card.addEventListener('pointermove', onMove, { passive: true });
		bersih.push(() => card.removeEventListener('pointermove', onMove));
	});

	akar.querySelectorAll<HTMLElement>('[data-tilt]').forEach((el) => {
		const maks = Number(el.dataset.tilt || '3');
		const onMove = (e: PointerEvent) => {
			const r = el.getBoundingClientRect();
			const px = (e.clientX - r.left) / r.width - 0.5;
			const py = (e.clientY - r.top) / r.height - 0.5;
			el.style.transform = `perspective(950px) rotateX(${(-py * maks * 2).toFixed(1)}deg) rotateY(${(px * maks * 2).toFixed(1)}deg)`;
		};
		const onLeave = () => {
			el.style.transform = '';
		};
		el.addEventListener('pointermove', onMove, { passive: true });
		el.addEventListener('pointerleave', onLeave);
		bersih.push(() => {
			el.removeEventListener('pointermove', onMove);
			el.removeEventListener('pointerleave', onLeave);
		});
	});

	return () => bersih.forEach((fn) => fn());
}

/**
 * Menjalankan animasi masuk berbasis GSAP ScrollTrigger yang ramah semua layar:
 * tidak pernah mengunci konten ke opacity 0 sebelum digulir (mencegah bagian kosong),
 * melainkan memicu gerakan naik halus saat elemen benar-benar masuk area pandang.
 */
export function pasangRevealHalaman(akar: HTMLElement): () => void {
	if (typeof window === 'undefined' || kurangiGerak()) return () => {};
	const g = pastikanGsap();
	const ctx = g.context(() => {
		const heroGaris = akar.querySelector('#hero-garis-wilayah');
		const heroKlip = akar.querySelectorAll('#judul-beranda .isi-klip');
		const heroFade = akar.querySelectorAll('[data-hero-fade]');
		const heroKanan = akar.querySelector('#hero-kolom-kanan');

		if (heroKlip.length || heroFade.length) {
			const tl = g.timeline({ defaults: { ease: 'power3.out', clearProps: 'transform,opacity' } });
			if (heroGaris) {
				tl.fromTo(heroGaris, { scaleX: 0.2, transformOrigin: 'left center' }, { scaleX: 1, duration: 0.34 });
			}
			if (heroKlip.length) {
				tl.fromTo(heroKlip, { y: 14, opacity: 0.85 }, { y: 0, opacity: 1, duration: 0.42, stagger: 0.07 }, '-=0.2');
			}
			if (heroFade.length) {
				tl.fromTo(heroFade, { y: 12, opacity: 0.85 }, { y: 0, opacity: 1, duration: 0.36, stagger: 0.05 }, '-=0.25');
			}
			if (heroKanan) {
				tl.fromTo(heroKanan, { y: 16, opacity: 0.88 }, { y: 0, opacity: 1, duration: 0.44 }, '-=0.3');
			}
		}

		akar.querySelectorAll<HTMLElement>('[data-reveal="up"]').forEach((el) => {
			ScrollTrigger.create({
				trigger: el,
				start: 'top 92%',
				once: true,
				onEnter: () => {
					g.fromTo(
						el,
						{ y: 18, opacity: 0.72 },
						{ y: 0, opacity: 1, duration: 0.44, ease: 'power2.out', clearProps: 'transform,opacity' }
					);
				}
			});
		});

		akar.querySelectorAll<HTMLElement>('[data-anim-rentang="1"]').forEach((el) => {
			ScrollTrigger.create({
				trigger: el,
				start: 'top 94%',
				once: true,
				onEnter: () => {
					g.fromTo(
						el,
						{ scaleX: 0.15, transformOrigin: 'left center' },
						{ scaleX: 1, duration: 0.48, ease: 'power3.out', clearProps: 'transform' }
					);
				}
			});
		});
	}, akar);

	return () => {
		ctx.revert();
	};
}
